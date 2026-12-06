import { h, mount, fmt, load } from './dom.js';

const PAGE = 100;
export async function renderJurisdiction(root, slug, params) {
  const [juris, laws] = await Promise.all([load('jurisdictions'), load('laws')]);
  const j = juris.find((x) => x.slug === slug);
  if (!j) { mount(root, h('div', { class: 'wrap' }, h('h1', {}, 'Not found'), h('a', { href: '#/' }, '← Back to the map'))); return; }
  const all = laws.filter((l) => l.j === slug);
  const years = all.map((l) => l.y).filter(Boolean);
  const decades = [...new Set(years.map((y) => Math.floor(y / 10) * 10))].sort((a, b) => b - a);
  let shown = PAGE;
  const list = h('ol', { class: 'laws' });
  const count = h('p', { class: 'count', 'aria-live': 'polite' });
  const more = h('button', { class: 'more', onclick: () => { shown += PAGE; draw(); } }, 'Show more');
  const q = h('input', { type: 'search', placeholder: 'Filter by title…', 'aria-label': 'Filter laws by title', value: params.get('q') || '' });
  const dec = h('select', { 'aria-label': 'Filter by decade' }, h('option', { value: '' }, 'All years'), decades.map((d) => h('option', { value: d }, `${d}s`)));
  const sort = h('select', { 'aria-label': 'Sort' }, h('option', { value: 'new' }, 'Newest first'), h('option', { value: 'old' }, 'Oldest first'), h('option', { value: 'az' }, 'A–Z'));
  function draw() {
    const t = q.value.trim().toLowerCase(), d = dec.value;
    let rows = all.filter((l) => (!t || l.t.toLowerCase().includes(t)) && (!d || (l.y && Math.floor(l.y / 10) * 10 === +d)));
    if (sort.value === 'old') rows = [...rows].sort((a, b) => (a.y ?? 9999) - (b.y ?? 9999));
    else if (sort.value === 'az') rows = [...rows].sort((a, b) => a.t.localeCompare(b.t));
    else rows = [...rows].sort((a, b) => (b.d || '').localeCompare(a.d || '') || (b.y ?? 0) - (a.y ?? 0));
    count.textContent = `${fmt(rows.length)} of ${fmt(all.length)} laws`;
    list.replaceChildren(...rows.slice(0, shown).map((l) => h('li', {}, h('a', { href: l.u, target: '_blank', rel: 'noopener' }, l.t), h('small', {}, [l.y, l.n ? `Act No. ${l.n}` : null].filter(Boolean).join(' · ')))));
    more.hidden = rows.length <= shown;
  }
  [q, dec, sort].forEach((el) => el.addEventListener('input', () => { shown = PAGE; draw(); }));
  draw();
  const title = slug === 'central' ? 'Central laws' : `${j.name} laws`;
  document.title = `${title} — Know Your Laws`;
  mount(root, h('div', { class: 'wrap' },
    h('a', { class: 'back', href: '#/' }, '← Back to the map'),
    h('h1', {}, title),
    h('p', { class: 'lede' }, slug === 'central' ? 'Acts of Parliament. These apply across India, including in every state.' : `Acts passed by the ${j.type === 'ut' ? 'administration' : 'legislature'} of ${j.name}. Central laws also apply here.`),
    h('p', { class: 'src' }, 'Listed from India Code. Titles open the official text on indiacode.gov.in. Dates are as recorded by the source.'),
    h('div', { class: 'filters' }, q, dec, sort), count, list, more));
}
