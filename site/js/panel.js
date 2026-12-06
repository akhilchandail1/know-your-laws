import { h, fmt } from './dom.js';

const link = (l, text) => h('a', { href: l.u, target: '_blank', rel: 'noopener' }, text ?? l.t);
const SMALL = new Set(['of', 'and', 'the', 'in', 'for', 'to', 'on', 'by', 'a', 'an']);
const caps = (t) => (t.replace(/[^A-Za-z]/g, '').replace(/[a-z]/g, '').length > 0.7 * t.replace(/[^A-Za-z]/g, '').length
  ? t.toLowerCase().replace(/\b[a-z]/g, (m, i) => m.toUpperCase()).replace(/\b(Of|And|The|In|For|To|On|By|A|An)\b(?!^)/g, (m, _w, off) => (off ? m.toLowerCase() : m)) : t);
const clean = (t) => caps(t).replace(/\s*\((?:[A-Za-z .]+ )?Act (?:No\.?|Number)[^)]*\)/i, '').replace(/\s+as adapted.*$/i, '').replace(/^the\s+/i, (m) => m.toUpperCase().slice(0, 1) + m.slice(1));

export function centralBlock(stats) {
  return h('section', { class: 'pblock' }, h('h3', {}, '🇮🇳 Popular laws that apply everywhere'),
    h('ul', { class: 'mini' }, stats.centralPopular.map((l) => h('li', {}, link(l, clean(l.t))))),
    h('p', { class: 'src' }, h('a', { href: '#/state/central' }, 'Browse all central laws →')));
}

export function defaultPanel(stats, mode, ranks, select) {
  return h('div', { class: 'panel-in' },
    h('h2', {}, '👆 Tap a state'), h('p', { class: 'lede small' }, 'Pick any state or union territory to see its popular laws, fun facts and how it compares.'),
    h('section', { class: 'pblock' }, h('h3', {}, `${mode.icon} Leaders: ${mode.label}`),
      h('ol', { class: 'rank' }, ranks.slice(0, 6).map((r) => h('li', {}, h('button', { class: 'linkish', onclick: () => select(r.slug) }, r.name), h('b', {}, mode.fmt(r.v)))))),
    centralBlock(stats));
}

export function statePanel(stats, slug, mode, ranks, year, select) {
  const s = stats.states[slug];
  const rank = ranks.findIndex((r) => r.slug === slug) + 1;
  const age = (y) => 2026 - y;
  const tile = (icon, k, v, sub) => h('div', { class: 'tile' }, h('span', { class: 'ti' }, icon), h('div', {}, h('small', {}, k), h('b', {}, v), sub ? h('em', {}, sub) : null));
  const topicList = mode.topic ? s.topTitles[mode.topic] : null;
  const pop = s.popular;
  const more = pop.length > 8;
  const popUl = h('ul', { class: 'pop' }, pop.map((p, i) => h('li', { class: i >= 8 ? 'extra' : '', hidden: i >= 8 }, h('span', { class: 'ic', 'aria-hidden': 'true' }, p.icon), h('div', {}, h('small', {}, p.label), link(p, clean(p.t)), h('em', {}, p.y ?? '')))));
  const btn = more ? h('button', { class: 'ghost', onclick: (e) => { popUl.querySelectorAll('.extra').forEach((x) => { x.hidden = false; }); e.target.remove(); } }, `Show ${pop.length - 8} more`) : null;
  return h('div', { class: 'panel-in' },
    h('p', { class: 'crumb' }, s.type === 'ut' ? 'Union territory' : s.type === 'central' ? 'Union' : 'State'),
    h('h2', {}, s.name),
    h('p', { class: 'bignum' }, h('b', {}, fmt(s.count)), ' laws on record', rank ? h('span', { class: 'badge' }, `${mode.icon} #${rank} for “${mode.label}”`) : null),
    h('div', { class: 'tiles' },
      s.oldest ? tile('🏺', 'Oldest on record', `${s.oldest.y}`, `${age(s.oldest.y)} years old`) : null,
      s.newest ? tile('🆕', 'Newest on record', `${s.newest.y}`, null) : null,
      s.peak.n ? tile('📈', 'Busiest year', `${s.peak.y}`, `${s.peak.n} Acts`) : null,
      s.perMillion ? tile('👥', 'Per million people', fmt(s.perMillion), 'laws (Census 2011)') : null),
    s.oldest ? h('p', { class: 'fun' }, '💡 Oldest law here: ', link(s.oldest, clean(s.oldest.t)), ` (${s.oldest.y}).`) : null,
    topicList?.length ? h('section', { class: 'pblock' }, h('h3', {}, `${mode.icon} ${mode.label} laws here`), h('ul', { class: 'mini' }, topicList.map((l) => h('li', {}, link(l, clean(l.t)), l.y ? h('small', {}, ` ${l.y}`) : null)))) : null,
    pop.length ? h('section', { class: 'pblock' }, h('h3', {}, '⭐ Popular acts here'), popUl, btn, h('p', { class: 'src' }, 'Picked by keywords in Act titles. Each opens the official text on India Code.')) : null,
    h('div', { class: 'actions' }, h('a', { class: 'btn', href: `#/state/${slug}` }, `See all ${fmt(s.count)} laws →`), h('a', { class: 'btn ghost', href: '#/help' }, 'Everyday situations')),
    slug === 'central' ? null : centralBlock(stats));
}
