// Normalise crawled India Code metadata into data/processed/laws.json + jurisdictions.json
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const DIR = 'data/raw/indiacode';
const clean = (s) => s.replace(/\s+/g, ' ').replace(/[\s.]+$/, '').trim();
const toIso = (d) => { const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(d); if (!m) return null; const [_, dd, mm, yy] = m; const y = +yy; if (y < 1700 || y > 2030 || +mm < 1 || +mm > 12 || +dd < 1 || +dd > 31) return null; return `${yy}-${mm}-${dd}`; };

// Year an Act was enacted, read from its title: ignore amendment/adaptation tails and "No. N of YYYY" references,
// prefer a year that directly follows Act/Regulation/Ordinance/Code..., and take the last such candidate ("... Act, 1899 ... Amendment Act, 2010" -> 2010).
const YR = '(?:1[6-9]\\d\\d|20[0-3]\\d)';
// Undo OCR/typing noise in the source titles: "I989", "201 7", "194.4", "2OO5", "19891" (footnote digit glued on).
const tidy = (t) => t
  .replace(/\b[Il](\d{3})\b/g, '1$1')
  .replace(/\b([12])([0O])([0O])(\d)\b/g, (m, a, b, c, d) => `${a}${b === 'O' ? 0 : b}${c === 'O' ? 0 : c}${d}`)
  .replace(/\b(1[6-9]\d|20[0-3])[\s.](\d)\b/g, '$1$2')
  .replace(/\b(1[6-9]\d\d|20[0-3]\d)\d\b(?!\s*(?:of|\)))/g, (m, y) => (m.length === 5 ? y : m));
function enactmentYear(raw) {
  const title = tidy(raw);
  // J&K titles carry the Samvat year first and the Gregorian one in brackets: "ACT, 2011 (1954 A.D.)" -> 1954
  const ad = new RegExp(`\\((?:[^)]*?)\\b(${YR})\\s*A\\s*\\.?\\s*D\\s*\\.?\\s*\\)`, 'i').exec(title);
  if (ad) return +ad[1];
  const fasli = /\b(1[2-4]\d\d)\s*Fasli\b/i.exec(title);   // Hyderabad-era Telangana Acts: Fasli year + 590 ~ Gregorian year it began
  if (fasli) return +fasli[1] + 590;
  let t = title.replace(/\bas\s+(?:amended|adapted|modified|applicable)\b.*$/i, '');
  t = t.replace(new RegExp(`\\b(?:of|in|since|from)\\s+(${YR})\\b`, 'gi'), ' ');
  const kw = [...t.matchAll(new RegExp(`\\b(?:Act|Acts|Regulation|Regulations|Ordinance|Code|Sanhita|Adhiniyam|Rules?|Order|Law|Bill)\\W{0,3}(${YR})\\b`, 'gi'))];
  if (kw.length) return +kw[kw.length - 1][1];
  const any = [...t.matchAll(new RegExp(`\\b(${YR})\\b`, 'g'))];
  if (any.length) return +any[any.length - 1][1];
  const refs = [...title.replace(/\bas\s+(?:amended|adapted|modified|applicable)\b.*$/i, '').matchAll(new RegExp(`\\bof\\s+(${YR})\\b`, 'gi'))];
  return refs.length ? +refs[refs.length - 1][1] : null;
}
// Titles whose year is a known typo in the source (checked by hand); their year is treated as approximate and kept out of "oldest/newest" facts.
const SUSPECT = [/Public Property Malversation Act, 1837/i];
// Hand-reviewed years (title-matched, verified against the Act itself) for titles that carry no year. { "<title regex>": year }
const OVERRIDES = Object.entries(JSON.parse(readFileSync('data/content/year-overrides.json', 'utf8')).byTitle).map(([re, y]) => [new RegExp(re, 'i'), y]);
const laws = [], juris = [], issues = [];
for (const f of readdirSync(DIR).filter((x) => x.endsWith('.json'))) {
  const j = JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8'));
  for (const a of j.acts) {
    const id = a.url.split('/').pop();
    const ov = OVERRIDES.find(([re]) => re.test(a.title));
    const titleYear = ov ? ov[1] : enactmentYear(a.title);
    const date = toIso(a.date);
    const year = titleYear ?? (date ? +date.slice(0, 4) : null);
    // The listing date is often an upload/adaptation date, so it is normally LATER than the enactment year. Only flag what cannot be right.
    // sev: error = needs a human (no usable year); approx = no year in the title, so the listing date stands in (flagged ya:1, kept out of oldest/newest stats);
    // note = the title year is trusted and the listing date is just earlier (usually the parent Act's date or a mis-keyed upload). Only 'error' fails CI.
    if (!titleYear && !year) issues.push({ j: j.slug, id, title: a.title, date: a.date, why: 'no-year', sev: 'error' });
    else if (!titleYear) issues.push({ j: j.slug, id, title: a.title, date: a.date, why: 'year-from-listing-date', sev: 'approx' });
    else if (date && +date.slice(0, 4) < titleYear - 1) issues.push({ j: j.slug, id, title: a.title, date: a.date, why: 'listing-date-before-enactment', sev: 'note' });
    laws.push({ id, j: j.slug, n: a.number || null, t: clean(a.title), y: year, ...(titleYear && !SUSPECT.some((r) => r.test(a.title)) && !(j.slug === 'telangana' && titleYear < 1880) ? {} : { ya: 1 }), d: date, u: a.url });   // ya = year is approximate (taken from the listing date)
  }
  juris.push({ slug: j.slug, name: j.name, type: j.type, count: j.acts.length, fetched: j.fetched, source: j.source });
}
laws.sort((a, b) => a.j.localeCompare(b.j) || (b.y ?? 0) - (a.y ?? 0));
writeFileSync('data/processed/laws.json', JSON.stringify(laws));
writeFileSync('data/processed/jurisdictions.json', JSON.stringify(juris, null, 1));
writeFileSync('data/processed/laws-issues.json', JSON.stringify(issues, null, 1));
console.log(`laws=${laws.length} jurisdictions=${juris.length} issues=${issues.length}`);
const by = {}; for (const i of issues) by[i.sev] = (by[i.sev] || 0) + 1; console.log(by);
if (by.error) { console.error('build-laws: unresolved year errors:', issues.filter((i) => i.sev === 'error').map((i) => i.title)); process.exitCode = 1; }
