import { h, mount, load } from './dom.js';
import { SOURCES } from './config.js';
import { preamble, schedule, scheduleNames } from './schedules.js';

const isOmitted = (a) => /^(omitted|repealed)/i.test(a.text);
const label = (a) => `Article ${a.article}`;

export async function renderConstitution(root, current, sub) {
  const [data, sums, cases, scheds] = await Promise.all([load('constitution'), load('summaries'), load('cases'), scheduleNames()]);
  const arts = data.articles;
  const parts = [];
  for (const a of arts) {
    let p = parts[parts.length - 1];
    if (!p || p.id !== a.part) parts.push((p = { id: a.part, name: a.partName, items: [] }));
    p.items.push(a);
  }
  const q = h('input', { type: 'search', placeholder: 'Search articles…', 'aria-label': 'Search the Constitution' });
  const nav = h('nav', { class: 'toc', 'aria-label': 'Articles by part' });
  const special = (href, text, on) => h('a', { href, class: `special${on ? ' on' : ''}` }, text);
  const drawNav = () => {
    const t = q.value.trim().toLowerCase();
    const showSched = !t || 'schedule seventh union state concurrent list'.includes(t);
    nav.replaceChildren(!t ? special('#/constitution/preamble', 'Preamble', current === 'preamble') : null, ...parts.map((p) => {
      const items = p.items.filter((a) => !t || `${a.article} ${a.title} ${a.text}`.toLowerCase().includes(t));
      if (!items.length) return null;
      return h('details', { open: !!t || p.items.some((a) => a.article === current) || (!current && p.id === 'III') },
        h('summary', {}, `Part ${p.id} · ${p.name}`),
        h('ul', {}, items.slice(0, 80).map((a) => h('li', {}, h('a', { href: `#/constitution/${a.article}`, class: a.article === current ? 'on' : '', 'aria-current': a.article === current ? 'page' : null }, h('b', {}, a.article), ' ', a.title)))));
    }), showSched ? h('details', { open: current === 'schedule' }, h('summary', {}, 'The 12 Schedules'),
      h('ul', {}, scheds.map((x) => h('li', {}, h('a', { href: `#/constitution/schedule/${x.n}`, class: current === 'schedule' && +sub === x.n ? 'on' : '' }, h('b', {}, x.n), ' ', x.name))))) : null);
  };
  q.addEventListener('input', drawNav);
  drawNav();

  const idx = arts.findIndex((a) => a.article === current);
  const a = idx >= 0 ? arts[idx] : null;
  let main;
  if (current === 'preamble') { document.title = 'Preamble — Constitution of India'; main = await preamble(); }
  else if (current === 'schedule') { document.title = `Schedule ${sub} — Constitution of India`; main = await schedule(sub); }
  else if (a) {
    document.title = `${label(a)} — Constitution of India`;
    const prev = arts[idx - 1], next = arts[idx + 1];
    main = h('article', { class: 'article' },
      h('p', { class: 'crumb' }, `Part ${a.part} · ${a.partName}`),
      h('h1', {}, h('span', { class: 'num' }, label(a)), ' ', a.title.replace(/\.$/, '')),
      isOmitted(a) ? h('p', { class: 'tag' }, 'This article has been omitted or repealed.') : null,
      sums[a.article] ? h('section', { class: 'summary' }, h('h2', {}, 'In plain English'), h('p', { class: 'big' }, sums[a.article].summary), h('ul', { class: 'plain' }, sums[a.article].points.map((t) => h('li', {}, t))), h('p', { class: 'src' }, 'AI-drafted summary. The official text below is what counts.')) : null,
      h('h2', {}, 'Official text'),
      h('div', { class: 'text' }, a.text.split(/(?<=[.;:—])\s+(?=\(\d+[A-Za-z]?\)\s)/).map((para) => h('p', {}, para))),
      cases.some((c) => c.articles.includes(a.article)) ? h('section', {}, h('h2', {}, 'Landmark cases'), h('ul', { class: 'plain' }, cases.filter((c) => c.articles.includes(a.article)).map((c) => h('li', {}, h('a', { href: `#/cases/${c.id}` }, `${c.name} (${c.year})`))))) : (sums[a.article] ? null : h('p', { class: 'soon' }, 'A plain-English summary for this article has not been written yet.')),
      h('div', { class: 'pager' }, prev ? h('a', { href: `#/constitution/${prev.article}` }, `← ${label(prev)}`) : h('span'), next ? h('a', { href: `#/constitution/${next.article}` }, `${label(next)} →`) : h('span')),
      h('p', { class: 'src' }, 'Text from the official edition (as on 1 May 2026). ', h('a', { href: SOURCES.constitution, target: '_blank', rel: 'noopener' }, 'Read the official PDF ↗')));
  } else {
    const fr = arts.filter((x) => x.part === 'III' && !isOmitted(x));
    main = h('div', { class: 'article' },
      h('h1', {}, 'The Constitution of India'),
      h('p', { class: 'lede' }, `${arts.filter((x) => !isOmitted(x)).length} articles in force, grouped into parts. Start with the rights every person in India has.`),
      current ? h('p', { class: 'tag' }, `Article ${current} was not found.`) : null,
      h('div', { class: 'cards' }, h('a', { class: 'card', href: '#/constitution/preamble' }, h('b', {}, 'The Preamble'), h('span', {}, 'What India promises its people')), h('a', { class: 'card', href: '#/constitution/schedule/7' }, h('b', {}, 'Who makes the law?'), h('span', {}, 'Union, State and Concurrent Lists')), h('a', { class: 'card', href: '#/constitution/schedule/8' }, h('b', {}, '22 languages'), h('span', {}, 'The Eighth Schedule'))),
      h('h2', {}, 'Fundamental Rights (Part III)'),
      h('ul', { class: 'chips' }, fr.map((x) => h('li', {}, h('a', { href: `#/constitution/${x.article}` }, h('b', {}, x.article), ' ', x.title.replace(/\.$/, ''))))));
  }
  mount(root, h('div', { class: 'wrap split' }, h('aside', {}, q, nav), main));
}
