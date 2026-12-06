import { h, svg, mount, fmt, load } from './dom.js';
import { situationCards } from './situations.js';

const SHADES = ['#f3e6c8', '#ecd08f', '#e3b25a', '#d18a3a', '#b4622a', '#8a3f1f'];
const bucket = (n, max) => Math.min(SHADES.length - 1, Math.floor(Math.sqrt(n / max) * (SHADES.length - 0.01)));

export async function renderHome(root) {
  const [map, juris, sit] = await Promise.all([load('map-states'), load('jurisdictions'), situationCards()]);
  const info = Object.fromEntries(juris.map((j) => [j.slug, j]));
  const max = Math.max(...juris.filter((j) => j.slug !== 'central').map((j) => j.count));
  const tip = h('div', { class: 'tip', hidden: true });
  const [, , w, hgt] = map.viewBox;
  const s = svg('svg', { viewBox: map.viewBox.join(' '), class: 'map', role: 'group', 'aria-label': 'Map of India. Select a state or union territory.' });
  for (const st of map.states) {
    const j = info[st.slug];
    const p = svg('path', { d: st.d, class: 'st', fill: SHADES[bucket(j.count, max)], tabindex: 0, role: 'link', 'aria-label': `${j.name}: ${j.count} laws` });
    const go = () => { location.hash = `#/state/${st.slug}`; };
    p.addEventListener('click', go);
    p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    const show = (e) => { tip.hidden = false; tip.replaceChildren(h('strong', {}, j.name), h('span', {}, `${fmt(j.count)} state laws on record`));
      const r = root.getBoundingClientRect(); tip.style.left = `${e.clientX - r.left + 14}px`; tip.style.top = `${e.clientY - r.top + 14}px`; };
    p.addEventListener('mousemove', show); p.addEventListener('mouseleave', () => { tip.hidden = true; });
    p.addEventListener('focus', () => { const b = p.getBoundingClientRect(), r = root.getBoundingClientRect(); show({ clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 }); });
    p.addEventListener('blur', () => { tip.hidden = true; });
    s.append(p);
  }
  const list = juris.filter((j) => j.slug !== 'central').sort((a, b) => a.name.localeCompare(b.name));
  const legend = h('div', { class: 'legend', 'aria-hidden': 'true' }, h('span', {}, 'Fewer laws'), ...SHADES.map((c) => h('i', { style: `background:${c}` })), h('span', {}, 'More'));
  mount(root, h('div', { class: 'wrap home' },
    h('section', { class: 'hero' },
      h('h1', {}, 'The laws that apply to you, state by state.'),
      h('p', { class: 'lede' }, 'Pick a state on the map to browse its laws, or start with the laws that apply across India and the Constitution.'),
      h('form', { class: 'searchbar', role: 'search', onsubmit: (e) => { e.preventDefault(); const q = e.target.q.value.trim(); location.hash = `#/search?q=${encodeURIComponent(q)}`; } },
        h('input', { name: 'q', type: 'search', placeholder: 'Search laws, e.g. “consumer”, “land”, “tenancy”', 'aria-label': 'Search laws' }), h('button', {}, 'Search')),
      h('div', { class: 'cards' },
        h('a', { class: 'card', href: '#/state/central' }, h('b', {}, 'Central laws'), h('span', {}, `${fmt(info.central.count)} Acts that apply across India`)),
        h('a', { class: 'card', href: '#/constitution' }, h('b', {}, 'The Constitution'), h('span', {}, 'Every article, part by part')),
        h('a', { class: 'card', href: '#/cases' }, h('b', {}, 'Landmark cases'), h('span', {}, 'Judgments that shaped your rights'))),
      legend,
      h('details', { class: 'uts' }, h('summary', {}, 'All states and union territories (list view)'),
        h('ul', {}, list.map((j) => h('li', {}, h('a', { href: `#/state/${j.slug}` }, j.name), h('small', {}, ` ${fmt(j.count)}`)))))),
    h('div', { class: 'mapbox' }, s, tip)),
    h('div', { class: 'wrap' }, sit));
}
