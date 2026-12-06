import { h, mount, load } from './dom.js';
import { finderBox } from './finder.js';

const GROUPS = ['Police & courts', 'Your government', 'Money & property', 'Work', 'Family & safety', 'Health & environment', 'Digital life', 'Education'];

export async function renderSituations(root, id) {
  const sits = await load('situations');
  const s = id && sits.find((x) => x.id === id);
  if (!id) return list(root, sits);
  if (!s) return mount(root, h('div', { class: 'wrap' }, h('h1', {}, 'Not found'), h('a', { href: '#/help' }, '← All situations')));
  const [cases, cons] = await Promise.all([load('cases'), load('constitution')]);
  const art = Object.fromEntries(cons.articles.map((a) => [a.article, a]));
  document.title = `${s.title} — Know Your Laws`;
  const ul = (items) => h('ul', { class: 'plain' }, items.map((t) => h('li', {}, t)));
  mount(root, h('div', { class: 'wrap narrow' },
    h('a', { class: 'back', href: '#/help' }, '← All situations'),
    h('p', { class: 'crumb' }, s.group), h('h1', {}, s.title), h('p', { class: 'lede' }, s.summary),
    h('section', {}, h('h2', {}, 'Your rights'), ul(s.rights)),
    h('section', {}, h('h2', {}, 'What you can do'), h('ol', { class: 'steps' }, s.steps.map((t) => h('li', {}, t)))),
    s.help.length || s.statePage ? h('section', { class: 'box' }, h('h2', {}, 'Where to get help'), ul(s.help), s.statePage ? h('p', {}, h('a', { href: '#/' }, 'Find your State’s laws on the map →')) : null) : null,
    h('section', {}, h('h2', {}, 'The law behind this'),
      h('ul', { class: 'plain' }, s.acts.map((a) => h('li', {}, h('a', { href: a.url, target: '_blank', rel: 'noopener' }, `${a.title} ↗`), h('br'), h('small', {}, a.note))),
        s.articles.map((n) => h('li', {}, h('a', { href: `#/constitution/${n}` }, `Article ${n}`), art[n] ? ` — ${art[n].title.replace(/\.$/, '')}` : '')))),
    s.cases.length ? h('section', {}, h('h2', {}, 'Landmark cases'), h('ul', { class: 'plain' }, s.cases.map((c) => { const k = cases.find((x) => x.id === c); return h('li', {}, h('a', { href: `#/cases/${c}` }, `${k.name} (${k.year})`)); }))) : null,
    h('p', { class: 'src' }, 'This is general information, not advice on your specific case. For help with your own situation, speak to a lawyer or your District Legal Services Authority (helpline 15100).')));
}

function list(root, sits) {
  mount(root, h('div', { class: 'wrap' }, h('h1', {}, 'Everyday situations'),
    h('p', { class: 'lede' }, 'Pick what is happening to you. Each page explains your rights, the steps you can take, and the law behind it.'),
    finderBox(sits),
    GROUPS.map((g) => h('section', {}, h('h2', {}, g), h('div', { class: 'cards' }, sits.filter((s) => s.group === g).map((s) =>
      h('a', { class: 'card', href: `#/help/${s.id}` }, h('b', {}, s.title), h('span', {}, s.summary))))))));
}

export async function situationCards() {
  const sits = await load('situations');
  return h('section', { class: 'situations' }, h('h2', {}, 'What’s happening to you?'),
    h('ul', { class: 'pills' }, sits.slice(0, 8).map((s) => h('li', {}, h('a', { href: `#/help/${s.id}` }, s.title))),
      h('li', {}, h('a', { class: 'all', href: '#/help' }, `All ${sits.length} situations →`))));
}
