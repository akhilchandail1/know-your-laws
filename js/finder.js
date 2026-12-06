import { h } from './dom.js';

// Plain-language problem finder: scores situations against what the user types. No server, no AI; transparent keyword matching.
const STOP = new Set('a an the i my me we our is are was were be been am do does did to of in on at for with and or but not no it its this that they them he she his her has have had can could would should will how what when where why who which if so as by from about into than then there their please help need want get got'.split(' '));
const stem = (w) => w.replace(/(ing|ed|es|s)$/, (m) => (w.length - m.length >= 3 ? '' : m));
const SYN = {
  'police-wont-file-fir': 'fir complaint refuse refused registering report crime theft stolen robbery cheated police station zero fir',
  'stopped-or-arrested': 'arrest arrested detained detention custody lockup remand bail picked up questioned handcuff',
  'legal-aid': 'lawyer advocate afford free legal aid cannot pay court fees poor',
  'file-rti': 'rti right to information application government records documents reply pio',
  'consumer-complaint': 'refund product defective faulty warranty shop seller overcharged cheated consumer forum e-commerce amazon flipkart delivery',
  'online-fraud': 'upi scam fraud otp phishing bank money stolen online cyber hacked link kyc call',
  'domestic-violence': 'husband beats beating abuse hitting violence in-laws wife marital home shelter protection',
  'workplace-harassment': 'boss harass harassment office colleague sexual posh icc internal committee molest',
  'unpaid-wages': 'salary not paid wages pending employer owed dues payment delayed minimum wage',
  'rented-home': 'landlord tenant rent deposit eviction evict lease flat house owner vacate security deposit',
  'buying-property': 'buy house plot flat registry registration sale deed stamp duty agreement',
  'daughters-property': 'daughter inheritance ancestral property share father died succession coparcener',
  'free-speech-protest': 'protest rally demonstration speech post social media sedition criticism slogan assembly',
  'register-to-vote': 'vote voter id election epic name missing electoral roll form 6',
  'school-admission': 'school admission rte seat quota ews fees child denied',
  'emergency-medical-care': 'hospital emergency accident refuse treatment bleeding ambulance advance payment',
  'cheque-bounced': 'cheque bounce bounced dishonour dishonoured returned insufficient funds 138',
  'traffic-challan': 'challan fine traffic police license driving vehicle speeding helmet e-challan rc',
  'child-marriage': 'child marriage minor girl underage wedding married off',
  'child-abuse': 'child sexual abuse pocso molested minor touching',
  'senior-parents': 'old parents elderly senior citizen maintenance children abandon abandoned neglect pension',
  'disability-rights': 'disabled disability handicapped blind deaf wheelchair udid reservation accessible',
  'caste-atrocity': 'caste dalit sc st scheduled untouchability discrimination atrocity casteist abuse',
  'private-photos-online': 'photo video leaked morphed intimate revenge porn blackmail sextortion deepfake',
  'stalking-harassment': 'stalk following girl eve teasing catcalling harass obscene messages women safety',
  'dowry-demand': 'dowry demand husband in-laws cruelty 498a bride harassment',
  'bribe-demanded': 'bribe corruption official money asking clerk officer tout lokayukta vigilance',
  'make-a-will': 'will testament bequeath nominee inheritance executor property after death',
  'builder-delay': 'builder delay possession flat rera apartment project refund promoter',
  'land-acquisition': 'land acquire acquisition compensation farmer displaced highway project eminent domain',
  'food-safety': 'food adulterated expired fssai restaurant poisoning unsafe packaged',
  'pollution-complaint': 'pollution noise smoke factory dust garbage burning river water air loud speaker dj ngt',
  'medical-negligence': 'doctor negligence hospital wrong treatment surgery overcharged bill death patient',
  'mental-health': 'mental depression anxiety suicide psychiatrist therapy counselling stress',
  'maternity-leave': 'maternity pregnant pregnancy leave creche newborn baby job fired pregnant',
  'passport-travel': 'passport visa travel abroad impounded passport seva police verification',
  'data-privacy': 'data privacy personal information consent aadhaar leaked misuse app tracking',
  'marriage-registration': 'marriage certificate register marriage court marriage inter-faith interfaith love marriage special marriage',
  'animal-cruelty': 'dog cat cow animal cruelty stray beaten abuse cattle bird',
};
const tok = (s) => s.toLowerCase().replace(/[^a-z0-9ऀ-ॿ ]+/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).map(stem);

export function rank(sits, q, limit = 5) {
  const qs = [...new Set(tok(q))]; if (!qs.length) return [];
  const scored = sits.map((s) => {
    const T = new Set(tok(s.title)), M = new Set(tok(s.summary)), Y = new Set(tok(SYN[s.id] || '')), B = new Set(tok([...s.rights, ...s.steps, ...s.acts.map((a) => a.note)].join(' ')));
    let sc = 0; for (const w of qs) sc += (T.has(w) ? 4 : 0) + (Y.has(w) ? 4 : 0) + (M.has(w) ? 2 : 0) + (B.has(w) ? 1 : 0);
    return { s, sc };
  }).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc);
  return scored.slice(0, limit).map((x) => x.s);
}

export function finderBox(sits, { autofocus = false } = {}) {
  const out = h('div', { class: 'finder-out', 'aria-live': 'polite' });
  const input = h('input', { type: 'search', placeholder: 'Describe your problem, e.g. “landlord won’t return my deposit”', 'aria-label': 'Describe your problem' });
  const hints = ['police refuse my complaint', 'salary not paid', 'cheque bounced', 'UPI fraud', 'landlord deposit'];
  const go = () => {
    const q = input.value.trim();
    if (!q) return out.replaceChildren();
    const r = rank(sits, q);
    out.replaceChildren(...(r.length
      ? [h('p', { class: 'count' }, 'These look closest:'), h('div', { class: 'cards' }, r.map((s) => h('a', { class: 'card', href: `#/help/${s.id}` }, h('b', {}, s.title), h('span', {}, s.summary))))]
      : [h('p', { class: 'count' }, 'No match yet. Try different words, browse all situations, or search the laws.'), h('p', {}, h('a', { href: '#/help' }, 'All situations →'), ' · ', h('a', { href: `#/search?q=${encodeURIComponent(q)}` }, 'Search the laws →'))]));
  };
  input.addEventListener('input', go);
  const box = h('section', { class: 'finder' }, h('h2', {}, '🧭 What’s happening to you?'), input,
    h('p', { class: 'hints' }, 'Try: ', hints.map((t) => h('button', { class: 'linkish', type: 'button', onclick: () => { input.value = t; go(); } }, t))), out);
  if (autofocus) setTimeout(() => input.focus(), 0);
  return box;
}
