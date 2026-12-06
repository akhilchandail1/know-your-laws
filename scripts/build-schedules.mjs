// Preamble + the twelve Schedules from the cleaned official text -> data/processed/schedules.json
import { readFileSync, writeFileSync } from 'node:fs';
const lines = readFileSync('data/raw/official/constitution-en-clean.txt', 'utf8').split('\n').map((l) => l.replace(/\s+/g, ' ').trim());
const find = (re, from = 0) => { for (let i = from; i < lines.length; i++) if (re.test(lines[i])) return i; return -1; };

// Preamble: second occurrence of "WE, THE PEOPLE" (first is in the printed edition's contents/preface) up to PART I of the body
const pStart = find(/^WE, THE PEOPLE OF INDIA/);
const pEnd = find(/^PART I$/, pStart);
const preamble = lines.slice(pStart, pEnd).join(' ').replace(/\s+/g, ' ');

const NAMES = ['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'EIGHTH', 'NINTH', 'TENTH', 'ELEVENTH', 'TWELFTH'];
const first = find(/^FIRST SCHEDULE$/, 8000);
const start = [first];
start[1] = find(/^Articles 59\(3\)/, first);          // the Second Schedule's own heading is missing from the PDF text layer
for (let i = 2; i < 12; i++) start[i] = find(new RegExp(`^${NAMES[i]} SCHEDULE$`), start[1]);
const appendix = find(/^APPENDIX I$/, start[11]);
const META = [
  ['The States and Union territories', 'Lists every State and Union territory and the territory each one covers.'],
  ['Salaries and allowances', 'Pay and allowances of the President, Governors, Speakers, Judges and the Comptroller and Auditor-General.'],
  ['Forms of oaths and affirmations', 'The exact words of the oath taken by Ministers, MPs, MLAs, Judges and others.'],
  ['Seats in the Rajya Sabha', 'How many seats in the Council of States each State and Union territory gets.'],
  ['Scheduled Areas and Scheduled Tribes', 'How certain tribal areas and the welfare of Scheduled Tribes are administered.'],
  ['Tribal areas of Assam, Meghalaya, Tripura and Mizoram', 'Autonomous District and Regional Councils that govern these tribal areas.'],
  ['Who makes the law: Union, State and Concurrent Lists', 'Splits lawmaking power. Parliament makes laws on the Union List, State legislatures on the State List, and both on the Concurrent List.'],
  ['Languages', 'The languages recognised in the Constitution.'],
  ['Validation of certain Acts and Regulations', 'Laws placed here are shielded from challenge on the ground that they violate Fundamental Rights, mostly land reform laws.'],
  ['Anti-defection law', 'When a Member of Parliament or a State legislature can be disqualified for defecting from their party.'],
  ['Powers of Panchayats', 'The subjects village councils can handle, such as agriculture, drinking water and rural roads.'],
  ['Powers of Municipalities', 'The subjects city and town councils can handle, such as urban planning, water supply and sanitation.'],
];
const ITEM = /^(\d+[A-Z]?)\.\s/;
function toBlocks(ls, numbered) {
  const blocks = [{ heading: null, items: [] }];
  for (const l of ls) {
    if (!l) continue;
    const list = /^List (I{1,3})\s*[—-]\s*(.+)$/.exec(l);
    if (list) { blocks.push({ heading: `List ${list[1]} — ${list[2]}`, items: [] }); continue; }
    const items = blocks[blocks.length - 1].items;
    const startsNew = numbered ? ITEM.test(l) : /^(\d+[A-Z]?\.|\(\w{1,3}\)|PART |[IVX]+\. |\*|[A-Z][A-Z ]{6,}$)/.test(l) || /[.:;—]$/.test(items[items.length - 1] ?? '.');
    if (!items.length || startsNew) items.push(l); else items[items.length - 1] += ' ' + l;
  }
  return blocks.filter((b) => b.items.length);
}
const schedules = start.map((s, i) => {
  const e = i < 11 ? start[i + 1] : appendix;
  let body = lines.slice(s + (i === 1 ? 0 : 1), e);
  let refs = null;
  if (body[0] && /^\[?(Articles?|Article) /i.test(body[0].replace(/^\[/, ''))) refs = body.shift().replace(/[\[\]]/g, '');
  const blocks = toBlocks(body, [6, 7, 10, 11].includes(i)); // Eighth, Eleventh, Twelfth, Seventh are numbered lists
  return { n: i + 1, name: META[i][0], summary: META[i][1], refs, blocks, entries: blocks.reduce((a, b) => a + b.items.length, 0) };
});
writeFileSync('data/processed/schedules.json', JSON.stringify({ source: 'Legislative Department official edition, as on 1 May 2026', preamble, schedules }));
console.log('preamble:', preamble.slice(0, 80), '...', preamble.slice(-45));
for (const s of schedules) console.log(String(s.n).padStart(2), s.name.padEnd(55), 'refs:', (s.refs ?? '-').slice(0, 30).padEnd(30), 'entries:', s.entries, s.blocks.map((b) => `${b.heading?.slice(0, 11) ?? '·'}=${b.items.length}`).join(' '));
