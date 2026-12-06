// Polite crawler for the public India Code listing pages (indiacode.gov.in).
// Collects Act metadata only (number, title, link, enactment date) per jurisdiction.
// Usage: node scripts/crawl-indiacode.mjs [slug ...]   (no args = all jurisdictions)
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';

const OUT = 'data/raw/indiacode';
const DELAY_MS = 2500;
const UA = 'india-laws-open-project (non-commercial civic project; metadata only)';
const CHROME = `${homedir()}/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell`;

const all = JSON.parse(readFileSync('scripts/jurisdictions.json', 'utf8'));
const want = process.argv.slice(2);
const todo = want.length ? all.filter((j) => want.includes(j.slug)) : all;
mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ executablePath: existsSync(CHROME) ? CHROME : undefined });
const ctx = await browser.newContext({ userAgent: UA });
const page = await ctx.newPage();

async function readPage(url) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('table tbody tr, :text("0 results")', { timeout: 90000 }).catch(() => {});
  return page.evaluate(() => {
    const heading = document.querySelector('h1, .collection-name, ds-comcol-page-header')?.textContent?.trim() ?? '';
    const text = document.body.innerText;
    const total = Number((text.match(/(\d[\d,]*)\s+results/) || [])[1]?.replace(/,/g, '') ?? NaN);
    const rows = [...document.querySelectorAll('table tbody tr')].map((tr) => {
      const tds = [...tr.querySelectorAll('td')];
      const a = tr.querySelector('a[href*="/act/"], a[href*="/items/"]');
      return a && tds.length >= 3
        ? { number: tds[0].innerText.trim(), title: a.innerText.trim(), url: a.href, date: tds[tds.length - 1].innerText.trim() }
        : null;
    }).filter(Boolean);
    return { heading, total, rows };
  });
}

for (const j of todo) {
  const acts = [];
  let total = null;
  for (let p = 1; p < 200; p++) {
    const url = `https://indiacode.gov.in/collections/${j.uuid}?spc.sf=dc.date.issued&spc.sd=DESC&spc.rpp=100&spc.page=${p}`;
    let res;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try { res = await readPage(url); } catch (e) { console.error(`${j.slug} p${p} attempt ${attempt} failed: ${e.message}`); res = null; }
      if (res && res.rows.length && Number.isFinite(res.total)) break;
      res = null;
      await sleep(DELAY_MS * attempt * 2);
    }
    if (!res) break;
    if (total === null) total = res.total;
    acts.push(...res.rows);
    console.log(`${j.slug} p${p}: +${res.rows.length} (${acts.length}/${total})`);
    if (acts.length >= total) break;
    await sleep(DELAY_MS);
  }
  const ok = total === acts.length;
  const file = `${OUT}/${j.slug}.json`;
  if (!ok && existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).complete) { console.log(`== ${j.slug}: incomplete run, keeping existing complete file`); continue; }
  writeFileSync(`${OUT}/${j.slug}.json`, JSON.stringify({ ...j, source: 'https://indiacode.gov.in', fetched: new Date().toISOString(), expected: total, complete: ok, acts }, null, 1));
  console.log(`== ${j.slug}: ${acts.length}/${total} ${ok ? 'OK' : 'INCOMPLETE'}`);
  await sleep(DELAY_MS);
}
await browser.close();
