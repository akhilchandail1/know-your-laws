// Normalise crawled India Code metadata into data/processed/laws.json + jurisdictions.json
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const DIR = 'data/raw/indiacode';
const clean = (s) => s.replace(/\s+/g, ' ').replace(/[\s.]+$/, '').trim();
const toIso = (d) => { const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(d); if (!m) return null; const [_, dd, mm, yy] = m; const y = +yy; if (y < 1700 || y > 2030 || +mm < 1 || +mm > 12 || +dd < 1 || +dd > 31) return null; return `${yy}-${mm}-${dd}`; };
const laws = [], juris = [], issues = [];
for (const f of readdirSync(DIR).filter((x) => x.endsWith('.json'))) {
  const j = JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8'));
  for (const a of j.acts) {
    const id = a.url.split('/').pop();
    const titleYear = (/\b(1[89]\d\d|20[0-3]\d)\b(?!.*\b(1[89]\d\d|20[0-3]\d)\b)/.exec(a.title) || [])[1];
    const date = toIso(a.date);
    const year = titleYear ? +titleYear : date ? +date.slice(0, 4) : null;
    if (!date) issues.push({ j: j.slug, id, title: a.title, date: a.date, why: 'bad-date' });
    else if (titleYear && Math.abs(+date.slice(0, 4) - +titleYear) > 1) issues.push({ j: j.slug, id, title: a.title, date: a.date, why: 'year-mismatch' });
    laws.push({ id, j: j.slug, n: a.number || null, t: clean(a.title), y: year, d: date, u: a.url });
  }
  juris.push({ slug: j.slug, name: j.name, type: j.type, count: j.acts.length, fetched: j.fetched, source: j.source });
}
laws.sort((a, b) => a.j.localeCompare(b.j) || (b.y ?? 0) - (a.y ?? 0));
writeFileSync('data/processed/laws.json', JSON.stringify(laws));
writeFileSync('data/processed/jurisdictions.json', JSON.stringify(juris, null, 1));
writeFileSync('data/processed/laws-issues.json', JSON.stringify(issues, null, 1));
console.log(`laws=${laws.length} jurisdictions=${juris.length} issues=${issues.length}`);
const by = {}; for (const i of issues) by[i.why] = (by[i.why] || 0) + 1; console.log(by);
