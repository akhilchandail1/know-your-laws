import { h, mount, load } from './dom.js';

const link = (c) => `https://indiankanoon.org/search/?formInput=${encodeURIComponent(`${c.name} ${c.citation}`)}`;

export async function renderCases(root, id) {
  const cases = await load('cases');
  const c = id && cases.find((x) => x.id === id);
  if (id && !c) return mount(root, h('div', { class: 'wrap' }, h('h1', {}, 'Not found'), h('a', { href: '#/cases' }, '← All cases')));
  if (c) {
    const [cons, sits] = await Promise.all([load('constitution'), load('situations')]);
    const art = Object.fromEntries(cons.articles.map((a) => [a.article, a]));
    document.title = `${c.name} — Know Your Laws`;
    return mount(root, h('div', { class: 'wrap narrow' }, h('a', { class: 'back', href: '#/cases' }, '← All cases'),
      h('p', { class: 'crumb' }, `${c.topic} · Supreme Court of India · ${c.year}`), h('h1', {}, c.name),
      h('p', { class: 'cite' }, c.citation),
      h('section', {}, h('h2', {}, 'What happened'), h('p', {}, c.story)),
      h('section', {}, h('h2', {}, 'What the Court decided'), h('p', {}, c.holding)),
      h('section', {}, h('h2', {}, 'Why it matters'), h('p', {}, c.why)),
      h('section', {}, h('h2', {}, 'Constitution articles'), h('ul', { class: 'pills' }, c.articles.map((n) => h('li', {}, h('a', { href: `#/constitution/${n}` }, `Article ${n}${art[n] ? ` · ${art[n].title.replace(/\.$/, '')}` : ''}`))))),
      sits.some((s) => s.cases.includes(c.id)) ? h('section', {}, h('h2', {}, 'Related situations'), h('ul', { class: 'pills' }, sits.filter((s) => s.cases.includes(c.id)).map((s) => h('li', {}, h('a', { href: `#/help/${s.id}` }, s.title))))) : null,
      h('p', { class: 'src' }, 'Summary is AI-drafted. To read the full judgment, ', h('a', { href: link(c), target: '_blank', rel: 'noopener' }, 'search for it on Indian Kanoon ↗'), ' or the Supreme Court’s website. Citations should be checked against the official report.')));
  }
  const topics = [...new Set(cases.map((x) => x.topic))].sort();
  const sel = h('select', { 'aria-label': 'Filter by topic' }, h('option', { value: '' }, 'All topics'), topics.map((t) => h('option', { value: t }, t)));
  const out = h('div', { class: 'cards' });
  const draw = () => out.replaceChildren(...cases.filter((x) => !sel.value || x.topic === sel.value).sort((a, b) => b.year - a.year)
    .map((x) => h('a', { class: 'card', href: `#/cases/${x.id}` }, h('b', {}, x.name), h('span', {}, `${x.year} · ${x.topic}`), h('span', {}, x.holding.split('. ')[0] + '.'))));
  sel.addEventListener('input', draw); draw();
  mount(root, h('div', { class: 'wrap' }, h('h1', {}, 'Landmark Supreme Court cases'),
    h('p', { class: 'lede' }, 'Judgments that shaped the rights you have today, explained in plain language.'), h('div', { class: 'filters' }, sel), out));
}
