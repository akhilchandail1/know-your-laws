// Reads the section list from the official India Code Act pages and checks the section numbers cited in the content.
// Usage: node scripts/verify-sections.mjs  -> data/processed/sections-verification.json
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
const CHROME = `${homedir()}/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell`;
const laws = JSON.parse(readFileSync('data/processed/laws.json', 'utf8')).filter((l) => l.j === 'central');
// [Act title, [[section, what we claim it is]]]
const CLAIMS = [
  ['The Bharatiya Nagarik Suraksha Sanhita, 2023', [[35, 'arrest without warrant / notice of appearance'], [47, 'grounds of arrest'], [58, 'person arrested not to be detained more than 24 hours'], [163, 'order for prohibition / unlawful assembly (earlier s.144)'], [173, 'information in cognizable cases / FIR']]],
  ['The Right to Information Act, 2005', [[6, 'request for information'], [7, 'disposal of request (30 days / 48 hours)'], [8, 'exemptions'], [19, 'appeals']]],
];
const browser = await chromium.launch({ executablePath: existsSync(CHROME) ? CHROME : undefined });
const page = await (await browser.newContext({ userAgent: 'know-your-laws-verifier/1.0 (civic open-data project)' })).newPage();
const out = [];
for (const [title, claims] of CLAIMS) {
  const law = laws.find((l) => l.t === title);
  await page.goto(law.u, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(3000);
  const base = await page.evaluate(() => [...document.querySelectorAll('a')].find((a) => a.innerText.trim() === 'Sections')?.href);
  const map = new Map();
  for (let pg = 1; pg < 30; pg++) {
    await page.goto(`${base}&spc.rpp=100&spc.page=${pg}`, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const text = await page.evaluate(() => document.body.innerText);
    const before = map.size;
    for (const m of text.matchAll(/^Section (\d+[A-Z]?) (.+)$/gm)) if (!map.has(m[1])) map.set(m[1], m[2].trim());
    const total = Number((/of (\d+) results/.exec(text) || [])[1] ?? 0);
    if (map.size === before || map.size >= total) break;
    await page.waitForTimeout(2000);
  }
  for (const [n, claim] of claims) out.push({ act: title, section: n, we_claim: claim, india_code_title: map.get(String(n)) ?? null, sectionsSeen: map.size });
}
await browser.close();
writeFileSync('data/processed/sections-verification.json', JSON.stringify(out, null, 1));
for (const r of out) console.log(`${r.act.slice(0, 28)} s.${r.section}\n   we say : ${r.we_claim}\n   official: ${r.india_code_title}  (${r.sectionsSeen} sections read)`);
