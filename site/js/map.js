import { h, svg, mount, load, fmt } from './dom.js';
import { situationCards } from './situations.js';
import { finderBox } from './finder.js';
import { buildModes, ramp, tOf, ranking, valueOf } from './lenses.js';
import { defaultPanel, statePanel } from './panel.js';

export async function renderHome(root) {
  const [map, stats, sit, sits] = await Promise.all([load('map-states'), load('stats'), situationCards(), load('situations')]);
  const modes = buildModes(stats);
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  let mode = modes.find((m) => m.id === q.get('l')) || modes[0];
  let sel = stats.states[q.get('s')] ? q.get('s') : null;
  const [Y0, Y1] = stats.years;
  let year = Y1, timer = null;

  // ---- map ----
  const tip = h('div', { class: 'tip', hidden: true });
  const stage = h('div', { class: 'mapbox' });
  const s = svg('svg', { viewBox: map.viewBox.join(' '), class: 'map', role: 'group', 'aria-label': 'Map of India. Select a state or union territory.' });
  const paths = {};
  const marks = svg('g', { class: 'marks', 'pointer-events': 'none' });
  for (const st of map.states) {
    const p = svg('path', { d: st.d, class: 'st', tabindex: 0, role: 'button' });
    p.addEventListener('click', () => select(st.slug));
    p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(st.slug); } });
    const show = (e) => {
      const r = stage.getBoundingClientRect(), v = valueOf(stats, mode, st.slug, year);
      tip.hidden = false; tip.replaceChildren(h('strong', {}, stats.states[st.slug].name), h('span', {}, v == null ? 'no data' : mode.fmt(v)));
      tip.style.left = `${Math.min(e.clientX - r.left + 14, r.width - 190)}px`; tip.style.top = `${e.clientY - r.top + 14}px`;
    };
    p.addEventListener('mousemove', show); p.addEventListener('mouseleave', () => { tip.hidden = true; });
    p.addEventListener('focus', () => { const b = p.getBoundingClientRect(); show({ clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 }); });
    p.addEventListener('blur', () => { tip.hidden = true; });
    paths[st.slug] = p; s.append(p);
  }
  s.append(marks); stage.append(s, tip);

  // ---- controls ----
  const panel = h('aside', { class: 'panel', 'aria-live': 'polite' });
  const title = h('h2', {}), desc = h('p', { class: 'lede small' });
  const legend = h('div', { class: 'legend' });
  const yearLabel = h('output', { class: 'yearnow' });
  const slider = h('input', { type: 'range', min: Y0 + 10, max: Y1, value: Y1, step: 1, 'aria-label': 'Year' });
  const play = h('button', { class: 'play', onclick: () => togglePlay() }, '▶ Play');
  const timebar = h('div', { class: 'timebar', hidden: true }, play, slider, yearLabel);
  const lensBtns = {};
  const groups = [...new Set(modes.map((m) => m.group))];
  const lenses = h('nav', { class: 'lenses', 'aria-label': 'Map lenses' }, groups.map((g) => h('div', { class: 'lgroup' }, h('h3', {}, g === 'Overview' ? 'Explore' : 'Laws about…'),
    h('div', { class: 'lchips' }, modes.filter((m) => m.group === g).map((m) => (lensBtns[m.id] = h('button', { class: 'lens', 'aria-pressed': 'false', onclick: () => setMode(m) }, h('span', { 'aria-hidden': 'true' }, m.icon), ` ${m.label}`)))))));
  const jump = h('select', { 'aria-label': 'Jump to a state or union territory', onchange: (e) => e.target.value && select(e.target.value) },
    h('option', { value: '' }, 'Jump to a state or UT…'), h('option', { value: 'central' }, '🇮🇳 Central laws (all India)'),
    Object.entries(stats.states).filter(([k]) => k !== 'central').sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, v]) => h('option', { value: k }, v.name)));

  function sync() {
    const p = new URLSearchParams(); if (mode.id !== 'count') p.set('l', mode.id); if (sel) p.set('s', sel);
    history.replaceState(null, '', `#/${p.size ? `?${p}` : ''}`);
  }
  function paint() {
    const ranks = ranking(stats, mode, year), top = new Map(ranks.slice(0, 6).map((r, i) => [r.slug, i]));
    for (const st of map.states) {
      const v = valueOf(stats, mode, st.slug, year), t = tOf(mode, v);
      const p = paths[st.slug];
      p.style.fill = t == null ? '#eee' : ramp(mode.hue, t);
      p.classList.toggle('sel', st.slug === sel);
      p.setAttribute('aria-label', `${stats.states[st.slug].name}: ${v == null ? 'no data' : mode.fmt(v)}`);
      p.setAttribute('aria-pressed', st.slug === sel ? 'true' : 'false');
    }
    if (sel && paths[sel]) s.insertBefore(paths[sel], marks);
    marks.replaceChildren();
    if (!mode.time) for (const st of map.states) {
      if (!top.has(st.slug)) continue;
      const i = top.get(st.slug), size = 300 - i * 22;
      const g = svg('g', { class: 'mk', style: `animation-delay:${i * 60}ms` });
      const e = svg('text', { x: st.cx, y: st.cy, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'central' }); e.textContent = mode.icon; g.append(e);
      if (i === 0) { const c = svg('text', { x: st.cx + size * 0.45, y: st.cy - size * 0.55, 'font-size': size * 0.6, 'text-anchor': 'middle' }); c.textContent = '👑'; g.append(c); }
      marks.append(g);
    }
    title.textContent = `${mode.icon} ${mode.label}`; desc.textContent = mode.desc;
    const hi = mode.scale === 'recent' ? Y1 : fmt(Math.round(mode.max * 10) / 10), lo = mode.scale === 'recent' ? 1950 : 0;
    legend.replaceChildren(h('span', {}, lo), h('i', { style: `background:linear-gradient(90deg,${ramp(mode.hue, 0)},${ramp(mode.hue, 0.5)},${ramp(mode.hue, 1)})` }), h('span', {}, hi), mode.time ? null : h('span', { class: 'ct' }, '👑 = leader'));
    Object.entries(lensBtns).forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === mode.id)));
    timebar.hidden = !mode.time;
    if (mode.time) { const tot = Object.entries(stats.states).filter(([k]) => k !== 'central').reduce((a, [k]) => a + valueOf(stats, mode, k, year), 0); yearLabel.textContent = `${year} · ${fmt(tot)} laws so far`; slider.value = year; }
    panel.replaceChildren(sel ? statePanel(stats, sel, mode, ranks, year, select) : defaultPanel(stats, mode, ranks, select));
    jump.value = sel || '';
  }
  function select(slug) { sel = slug; paint(); sync(); if (matchMedia('(max-width:900px)').matches) panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function setMode(m) { stopPlay(); mode = m; if (m.time && year === Y1) year = Y0 + 10; paint(); sync(); if (m.time) togglePlay(); }
  function stopPlay() { clearInterval(timer); timer = null; play.textContent = '▶ Play'; }
  function togglePlay() {
    if (timer) return stopPlay();
    if (year >= Y1) year = Y0 + 10;
    play.textContent = '⏸ Pause';
    timer = setInterval(() => { year = Math.min(Y1, year + 2); if (year >= Y1) stopPlay(); paint(); }, 110);
  }
  slider.addEventListener('input', () => { stopPlay(); year = +slider.value; paint(); });
  addEventListener('hashchange', stopPlay, { once: true });

  mount(root,
    h('div', { class: 'wrap home' },
      h('section', { class: 'hero' }, h('h1', {}, 'The laws that apply to you, state by state.'),
        h('p', { class: 'lede' }, 'Switch the lens, tap a state, and see what its laws are about.'),
        h('form', { class: 'searchbar', role: 'search', onsubmit: (e) => { e.preventDefault(); location.hash = `#/search?q=${encodeURIComponent(e.target.q.value.trim())}`; } },
          h('input', { name: 'q', type: 'search', placeholder: 'Search laws, e.g. “consumer”, “land”, “tenancy”', 'aria-label': 'Search laws' }), h('button', {}, 'Search'))),
      finderBox(sits),
      h('div', { class: 'explorer' },
        h('div', { class: 'lenscol' }, jump, lenses),
        h('div', { class: 'stage' }, h('div', { class: 'lensbar' }, title, desc, legend), timebar, stage),
        panel),
      h('div', { class: 'cards' },
        h('a', { class: 'card', href: '#/help' }, h('b', {}, '🧭 Everyday situations'), h('span', {}, 'Police, work, rent, money: what to do and what the law says')),
        h('a', { class: 'card', href: '#/constitution' }, h('b', {}, '📖 The Constitution'), h('span', {}, 'Preamble, every article and the 12 Schedules')),
        h('a', { class: 'card', href: '#/cases' }, h('b', {}, '⚖️ Landmark cases'), h('span', {}, 'Judgments that shaped your rights'))),
      sit));
  paint();
}
