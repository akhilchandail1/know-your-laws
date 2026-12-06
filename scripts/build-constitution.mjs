// Build data/processed/constitution.json from the OFFICIAL Legislative Department PDF (diglot, as on 1 May 2026).
// English-only; drops amendment footnotes (smaller font) and bracket markers.
import { readFileSync, writeFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const doc = await getDocument({ data: new Uint8Array(readFileSync('data/raw/official/constitution-official.pdf')), useSystemFonts: true }).promise;
const lines = [];
for (let p = 1; p <= doc.numPages; p++) {
  const c = await (await doc.getPage(p)).getTextContent();
  const rows = new Map();
  for (const it of c.items) {
    if (!it.str.trim() || /[ऀ-ॿ]/.test(it.str)) continue;
    const size = Math.hypot(it.transform[2], it.transform[3]);
    if (size < 8.8) continue; // footnotes & superscript markers
    const y = Math.round(it.transform[5] / 2) * 2;
    (rows.get(y) || rows.set(y, []).get(y)).push(it);
  }
  [...rows.entries()].sort((a, b) => b[0] - a[0]).forEach(([, its]) => {
    its.sort((a, b) => a.transform[4] - b.transform[4]);
    lines.push(its.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim());
  });
}
let text = lines.filter((l) => !/^\d{1,3}$/.test(l)).join('\n')   // drop bare page-number lines
  .replace(/\[\s*Repealed\.?\s*\]/gi, 'Repealed.').replace(/[\[\]]/g, '');
writeFileSync('data/raw/official/constitution-en-clean.txt', text);

// body starts at first "PART I" heading after the contents (second occurrence of the Union heading)
const bodyStart = text.indexOf('THE UNION AND ITS TERRITORY', text.indexOf('THE UNION AND ITS TERRITORY') + 10);
const afterStart = text.slice(bodyStart);
const schedIdx = afterStart.search(/\n\s*FIRST SCHEDULE\b/);
const body = schedIdx > 0 ? afterStart.slice(0, schedIdx) : afterStart;
const re = /(?:^|\n)[\s*]*(\d{1,3}(?:\s?-?\s?[A-Z]){0,3})\s*\.\s+([A-Z][^—⎯–]{2,260}?)(?:\s*\.\s*[—⎯–\-]+|\s*[—⎯–]+)/g;   // heading ends with '.' + a dash (em, en, double en, or hyphen) or a bare dash
const heads = [];
let m, last = 0;
const num = (s) => parseInt(s, 10);
while ((m = re.exec(body))) {
  m[1] = m[1].replace(/[\s-]+/g, '');
  const n = num(m[1]);
  if (n < last || n > last + 6) continue; // enforce monotonic article order (rejects stray matches)
  last = n; heads.push({ label: m[1], title: m[2].replace(/\s+/g, ' ').trim(), start: m.index, textStart: m.index + m[0].length });
}
// Parts of the Constitution: [part, name, first article label]. Part VII (238) was repealed.
const PARTS = [['I','The Union and its Territory','1'],['II','Citizenship','5'],['III','Fundamental Rights','12'],['IV','Directive Principles of State Policy','36'],['IVA','Fundamental Duties','51A'],['V','The Union','52'],['VI','The States','152'],['VIII','The Union Territories','239'],['IX','The Panchayats','243'],['IXA','The Municipalities','243P'],['IXB','The Co-operative Societies','243ZH'],['X','The Scheduled and Tribal Areas','244'],['XI','Relations between the Union and the States','245'],['XII','Finance, Property, Contracts and Suits','264'],['XIII','Trade, Commerce and Intercourse within the Territory of India','301'],['XIV','Services under the Union and the States','308'],['XIVA','Tribunals','323A'],['XV','Elections','324'],['XVI','Special Provisions Relating to Certain Classes','330'],['XVII','Official Language','343'],['XVIII','Emergency Provisions','352'],['XIX','Miscellaneous','361'],['XX','Amendment of the Constitution','368'],['XXI','Temporary, Transitional and Special Provisions','369'],['XXII','Short Title, Commencement, Authoritative Text in Hindi and Repeals','393']];
let pi = -1;
const articles = heads.map((h, i) => {
  if (pi + 1 < PARTS.length && PARTS[pi + 1][2] === h.label) pi++;
  const end = i + 1 < heads.length ? heads[i + 1].start : body.length;
  let t = body.slice(h.textStart, end).replace(/\nPART [IVX]+[A-Z]?[\s\S]*$/, '').replace(/\nTHE [A-Z ]+SCHEDULE[\s\S]*$/, '');
  t = t.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
  return { article: h.label, title: h.title, part: pi >= 0 ? PARTS[pi][0] : null, partName: pi >= 0 ? PARTS[pi][1] : null, text: t };
});
// Article 238 (Part VII) was repealed by the Constitution (Seventh Amendment) Act, 1956; its body line is footnote-sized in the official PDF, so add the placeholder.
if (!articles.some((a) => a.article === '238')) {
  const at = articles.findIndex((a) => a.article === '239');
  if (at > 0) articles.splice(at, 0, { article: '238', title: 'Omitted', part: 'VII', partName: 'The States in Part B of the First Schedule (repealed)', text: 'Repealed.' });
}
writeFileSync('data/processed/constitution.json', JSON.stringify({ source: 'Legislative Department, Ministry of Law and Justice, Govt. of India', url: 'https://www.legislative.gov.in/static/uploads/2025/07/c9fe9c9b6840524844316f74bb1c556c.pdf', asOn: '2026-05-01', articles }, null, 1));
console.log(`lines=${lines.length} articles=${articles.length} parts=${PARTS.length}`);
for (const a of articles.filter((x) => ['21', '21A', '45', '81', '31'].includes(x.article))) console.log(a.article, '|', a.title, '|', a.part, '|', a.text.slice(0, 160));
