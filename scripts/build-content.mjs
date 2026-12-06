// Validate hand-written content and resolve its references, then write it to site/data/.
// Fails loudly if an Act cannot be found on India Code, or an article/case id does not exist.
import { readFileSync, writeFileSync } from 'node:fs';
const J = (p) => JSON.parse(readFileSync(p, 'utf8'));
const laws = J('data/processed/laws.json').filter((l) => l.j === 'central');
const arts = new Set(J('data/processed/constitution.json').articles.map((a) => a.article));
const sits = J('data/content/situations.json'), cases = J('data/content/cases.json'), sums = J('data/content/summaries.json');
const caseIds = new Set(cases.map((c) => c.id));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const errs = [];
const find = (t) => { const m = laws.filter((l) => norm(l.t) === norm(t)); if (!m.length) errs.push(`Act not found: ${t}`); return m[0]; };
const dup = (ids, what) => { const s = new Set(); for (const i of ids) { if (s.has(i)) errs.push(`duplicate ${what}: ${i}`); s.add(i); } };
dup(sits.map((s) => s.id), 'situation'); dup(cases.map((c) => c.id), 'case');
for (const s of sits) {
  for (const a of s.articles) if (!arts.has(a)) errs.push(`${s.id}: unknown article ${a}`);
  for (const c of s.cases) if (!caseIds.has(c)) errs.push(`${s.id}: unknown case ${c}`);
  s.acts = s.acts.map((x) => { const l = find(x.act); return { title: l?.t ?? x.act, url: l?.u, note: x.note }; });
}
for (const c of cases) for (const a of c.articles) if (!arts.has(a)) errs.push(`case ${c.id}: unknown article ${a}`);
for (const a of Object.keys(sums)) if (!arts.has(a)) errs.push(`summary for unknown article ${a}`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
writeFileSync('site/data/situations.json', JSON.stringify(sits));
writeFileSync('site/data/cases.json', JSON.stringify(cases));
writeFileSync('site/data/summaries.json', JSON.stringify(sums));
console.log(`situations=${sits.length} cases=${cases.length} summaries=${Object.keys(sums).length} — all references resolved`);
