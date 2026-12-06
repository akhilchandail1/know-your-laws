// Per-jurisdiction statistics for the map lenses -> site/data/stats.json
// Topic and "popular act" matching is by keywords in Act titles (a transparent heuristic, labelled as such in the UI).
import { readFileSync, writeFileSync } from 'node:fs';
const J = (p) => JSON.parse(readFileSync(p, 'utf8'));
const laws = J('data/processed/laws.json'), juris = J('data/processed/jurisdictions.json');
const { topics, kinds, central } = J('data/content/topics.json');
const { population: pop, source: popSource } = J('data/content/population.json');
const Y0 = 1790, Y1 = 2026;
const topicRe = topics.map((t) => new RegExp(t.re, 'i'));
const kindRe = kinds.map((k) => new RegExp(k.re, 'i'));
const NOISE = /amend|validat|repeal|ordinance|appropriation|supplementary|\((second|third|fourth)|extension|adaptation|removal of difficult|re-?enact|continuance|abolition of|savings?\b/i;
const slim = (l) => ({ t: l.t, y: l.y, u: l.u });
const byJ = Object.groupBy(laws, (l) => l.j);
const states = {};
for (const j of juris) {
  const ls = byJ[j.slug] ?? [];
  const dated = ls.filter((l) => l.y && l.y >= Y0 && l.y <= Y1);
  const sorted = [...dated].sort((a, b) => a.y - b.y || (a.d ?? '').localeCompare(b.d ?? ''));
  const perYear = new Array(Y1 - Y0 + 1).fill(0);
  for (const l of dated) perYear[l.y - Y0]++;
  let run = 0; const cum = perYear.map((n) => (run += n));
  const peak = perYear.reduce((m, n, i) => (n > m.n ? { y: Y0 + i, n } : m), { y: 0, n: 0 });
  const byTopic = {}, topTitles = {};
  topics.forEach((t, i) => {
    const hit = ls.filter((l) => topicRe[i].test(l.t));
    byTopic[t.id] = hit.length;
    topTitles[t.id] = hit.filter((l) => !NOISE.test(l.t)).sort((a, b) => (b.y ?? 0) - (a.y ?? 0)).slice(0, 5).map(slim);
  });
  const popular = [];
  kinds.forEach((k, i) => {
    const hit = ls.filter((l) => kindRe[i].test(l.t));
    if (!hit.length) return;
    const clean = hit.filter((l) => !NOISE.test(l.t));
    const pick = (clean.length ? clean : hit).sort((a, b) => a.t.length - b.t.length || (b.y ?? 0) - (a.y ?? 0))[0];
    popular.push({ kind: k.id, icon: k.icon, label: k.label, ...slim(pick), matches: hit.length });
  });
  states[j.slug] = {
    name: j.name, type: j.type, count: ls.length, pop: pop[j.slug] ?? null,
    perMillion: pop[j.slug] ? Math.round((ls.length / pop[j.slug]) * 1e6 * 10) / 10 : null,
    oldest: sorted[0] ? slim(sorted[0]) : null, newest: sorted.length ? slim(sorted[sorted.length - 1]) : null,
    peak, byTopic, topTitles, popular, cum,
  };
}
const centralPopular = central.map((t) => { const l = byJ.central.find((x) => x.t === t); if (!l) throw new Error(`central Act not found: ${t}`); return slim(l); });
writeFileSync('site/data/stats.json', JSON.stringify({ years: [Y0, Y1], topics: topics.map(({ id, icon, label, hue, desc }) => ({ id, icon, label, hue, desc })), populationSource: popSource, centralPopular, states }));
const s = states;
console.log('jurisdictions', Object.keys(s).length, '| size KB', Math.round(readFileSync('site/data/stats.json').length / 1024));
for (const t of topics) { const top = Object.entries(s).filter(([k]) => k !== 'central').sort((a, b) => b[1].byTopic[t.id] - a[1].byTopic[t.id]).slice(0, 3).map(([k, v]) => `${k}:${v.byTopic[t.id]}`); console.log(t.icon, t.label.padEnd(24), top.join('  ')); }
console.log('popular acts for kerala:', s.kerala.popular.map((p) => p.label).join(', '));
console.log('perMillion top:', Object.entries(s).filter(([k]) => k !== 'central').sort((a, b) => b[1].perMillion - a[1].perMillion).slice(0, 4).map(([k, v]) => `${k}:${v.perMillion}`).join(' '));
