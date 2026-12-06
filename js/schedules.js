import { h, load } from './dom.js';

const LIST_TAG = { 'List I': ['Union', 'Parliament makes the law'], 'List II': ['State', 'State legislature makes the law'], 'List III': ['Concurrent', 'Both can make the law'] };
const VALUES = [['Justice', 'Social, economic and political'], ['Liberty', 'Of thought, expression, belief, faith and worship'], ['Equality', 'Of status and of opportunity'], ['Fraternity', 'Assuring the dignity of the individual and the unity and integrity of the Nation']];

export async function preamble() {
  const data = await load('schedules');
  return h('article', { class: 'article' },
    h('p', { class: 'crumb' }, 'Constitution of India'), h('h1', {}, 'The Preamble'),
    h('blockquote', { class: 'preamble' }, data.preamble),
    h('h2', {}, 'The four promises'),
    h('ul', { class: 'values' }, VALUES.map(([k, v]) => h('li', {}, h('b', {}, k), h('span', {}, v)))),
    h('section', { class: 'summary' }, h('h2', {}, 'In plain English'),
      h('p', { class: 'big' }, 'The Preamble says who made the Constitution, what kind of country India is, and what it promises its people.'),
      h('ul', { class: 'plain' },
        h('li', {}, '“We, the people of India” means the authority comes from the people.'),
        h('li', {}, 'India is a Sovereign, Socialist, Secular, Democratic Republic. “Socialist” and “Secular” (and the word “Integrity”) were added by the 42nd Amendment in 1976.'),
        h('li', {}, 'The Constitution was adopted on 26 November 1949 and came into force on 26 January 1950.'),
        h('li', {}, 'Courts use the Preamble as a guide to what the Constitution means, but it is not itself enforceable.')),
      h('p', { class: 'src' }, 'AI-drafted summary. The official text above is what counts.')),
    h('p', { class: 'src' }, 'Text from the official edition (as on 1 May 2026).'));
}

export async function schedule(n) {
  const data = await load('schedules');
  const s = data.schedules.find((x) => x.n === +n);
  if (!s) return h('div', { class: 'article' }, h('h1', {}, 'Schedule not found'));
  const q = h('input', { type: 'search', placeholder: s.n === 7 ? 'Who makes the law on…? e.g. police, forests, education' : 'Filter this schedule…', 'aria-label': 'Filter entries' });
  const body = h('div', { 'aria-live': 'polite' });
  const draw = () => {
    const t = q.value.trim().toLowerCase();
    let shown = 0;
    body.replaceChildren(...s.blocks.map((b) => {
      const tag = b.heading && LIST_TAG[b.heading.split(' — ')[0]];
      const items = b.items.filter((i) => !t || i.toLowerCase().includes(t));
      shown += items.length;
      if (!items.length) return null;
      return h('section', { class: 'sched' }, b.heading ? h('h2', {}, b.heading, tag ? h('small', { class: `tag-${tag[0].toLowerCase()}` }, ` ${tag[1]}`) : null) : null,
        h('ol', { class: 'entries' }, items.map((i) => h('li', {}, i))));
    }));
    if (t && !shown) body.append(h('p', { class: 'count' }, 'Nothing matches that.'));
  };
  q.addEventListener('input', draw); draw();
  return h('article', { class: 'article' },
    h('p', { class: 'crumb' }, `Schedule ${s.n} of 12`), h('h1', {}, `${ord(s.n)} Schedule`, h('span', { class: 'sub' }, s.name)),
    s.refs ? h('p', { class: 'refs' }, s.refs) : null,
    h('section', { class: 'summary' }, h('h2', {}, 'What this schedule does'), h('p', { class: 'big' }, s.summary),
      h('p', { class: 'src' }, 'AI-drafted description. Where the original is a table (such as States and territories), the columns are shown as running text.')),
    h('div', { class: 'filters' }, q), body);
}
const ord = (n) => ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'][n - 1];
export async function scheduleNames() { return (await load('schedules')).schedules.map((s) => ({ n: s.n, name: s.name })); }
