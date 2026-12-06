// Offline sanity checks run by CI (no network, no raw crawl needed). Exits non-zero on the first class of failure it finds.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';

const errors = [];
const fail = (m) => errors.push(m);
const read = (p) => readFileSync(p, 'utf8');

// 1. every shipped JSON file parses
const jsons = (d) => readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => join(d, f));
const parsed = {};
for (const f of [...jsons('site/data'), ...jsons('data/content'), ...jsons('data/processed')]) {
  try { parsed[f] = JSON.parse(read(f)); } catch (e) { fail(`${f}: invalid JSON (${e.message})`); }
}

// 2. law data: unique ids, plausible years, and no unresolved year errors
const laws = parsed['data/processed/laws.json'] || [];
const ids = new Set();
for (const l of laws) {
  if (ids.has(l.id)) fail(`laws.json: duplicate id ${l.id}`);
  ids.add(l.id);
  if (l.y != null && (l.y < 1600 || l.y > new Date().getFullYear() + 1)) fail(`laws.json: implausible year ${l.y} for "${l.t}"`);
}
const issues = parsed['data/processed/laws-issues.json'] || [];
const open = issues.filter((i) => i.sev === 'error');
if (open.length) fail(`laws-issues.json: ${open.length} unresolved year error(s), e.g. "${open[0].title}"`);

// 3. site/data must be the copy of data/processed that build:site-data produces
for (const n of ['laws', 'jurisdictions', 'map-states', 'constitution', 'schedules']) {
  if (existsSync(`data/processed/${n}.json`) && read(`data/processed/${n}.json`) !== read(`site/data/${n}.json`)) fail(`site/data/${n}.json is out of date: run npm run build:site-data`);
}

// 4. every relative ES-module import and every service-worker shell file exists
for (const f of readdirSync('site/js').filter((x) => x.endsWith('.js'))) {
  for (const m of read(join('site/js', f)).matchAll(/from\s+'(\.[^']+)'/g)) if (!existsSync(join('site/js', dirname(m[1]), m[1].split('/').pop()))) fail(`site/js/${f}: missing import ${m[1]}`);
}
const shell = /const SHELL = \[([^\]]*)\]/.exec(read('site/sw.js'));
for (const s of (shell ? shell[1].match(/'[^']+'/g) : []).map((x) => x.slice(1, -1))) if (s !== './' && !existsSync(join('site', s))) fail(`sw.js: shell file missing: ${s}`);
if (!/const CACHE = '[^']+';/.test(read('site/sw.js'))) fail('sw.js: CACHE constant not found');

// 5. basic accessibility and mobile hygiene of the page shell
const html = read('site/index.html');
for (const [re, msg] of [[/<html[^>]*\slang=/, 'html lang'], [/name="viewport"/, 'viewport meta'], [/class="skip"/, 'skip link'], [/<main[^>]*id="app"/, 'main landmark'], [/<nav[^>]*aria-label/, 'labelled nav']]) if (!re.test(html)) fail(`index.html: missing ${msg}`);

if (errors.length) { console.error(`check failed (${errors.length}):\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log(`check ok: ${Object.keys(parsed).length} JSON files, ${laws.length} laws, ${issues.length} year notes (0 errors)`);
