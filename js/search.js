import { h, mount, fmt, load } from './dom.js';

export async function renderSearch(root, query) {
  const [juris, laws] = await Promise.all([load('jurisdictions'), load('laws')]);
  const name = Object.fromEntries(juris.map((j) => [j.slug, j.slug === 'central' ? 'Central' : j.name]));
  const input = h('input', { name: 'q', type: 'search', value: query, placeholder: 'Search the titles of all laws', 'aria-label': 'Search laws', autofocus: true });
  const out = h('div', { 'aria-live': 'polite' });
  const run = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) { out.replaceChildren(h('p', { class: 'count' }, `Searching ${fmt(laws.length)} laws across ${juris.length} jurisdictions.`)); return; }
    const hits = laws.filter((l) => { const t = l.t.toLowerCase(); return words.every((w) => t.includes(w)); });
    out.replaceChildren(h('p', { class: 'count' }, `${fmt(hits.length)} matches${hits.length > 200 ? ' — showing the first 200, refine your search' : ''}`),
      h('ol', { class: 'laws' }, hits.slice(0, 200).map((l) => h('li', {}, h('a', { href: l.u, target: '_blank', rel: 'noopener' }, l.t), h('small', {}, [name[l.j], l.y].filter(Boolean).join(' · '))))));
  };
  input.addEventListener('input', run);
  run();
  mount(root, h('div', { class: 'wrap' }, h('h1', {}, 'Search laws'),
    h('form', { class: 'searchbar', onsubmit: (e) => e.preventDefault() }, input), out));
}
