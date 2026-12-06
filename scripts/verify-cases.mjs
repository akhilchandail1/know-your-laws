// Cross-check data/content/cases.json against Wikipedia infobox data (a secondary source that cites the official reports).
// Writes data/processed/cases-verification.json. A case is "confirmed" only if our SCC citation AND year appear in the infobox.
import { readFileSync, writeFileSync } from 'node:fs';
const UA = { 'User-Agent': 'know-your-laws-verifier/1.0 (civic open-data project)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Polite client: ~1.5 s between calls, and backs off when Wikipedia asks us to slow down.
async function api(q) {
  for (let i = 0; i < 5; i++) {
    await sleep(1500);
    const r = await fetch(`https://en.wikipedia.org/w/api.php?format=json&origin=*&${q}`, { headers: UA });
    const t = await r.text();
    try { return JSON.parse(t); } catch { await sleep(20000 * (i + 1)); }
  }
  throw new Error('rate-limited');
}
const cases = JSON.parse(readFileSync('data/content/cases.json', 'utf8'));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
import { existsSync } from 'node:fs';
const prev = existsSync('data/processed/cases-verification.json') ? JSON.parse(readFileSync('data/processed/cases-verification.json', 'utf8')) : [];
const out = prev.filter((r) => !r.status.startsWith('error'));
for (const c of cases) {
  if (out.some((r) => r.id === c.id)) continue;
  const rec = { id: c.id, name: c.name, ourCitation: c.citation, ourYear: c.year, status: 'not-found' };
  try {
    const s = await api(`action=query&list=search&srlimit=3&srsearch=${encodeURIComponent(`${c.name.replace(/\(.*\)/, '')} Supreme Court of India case`)}`);
    for (const hit of s.query.search) {
      const w = await api(`action=query&prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(hit.title)}`);
      const page = Object.values(w.query.pages)[0];
      const text = page.revisions?.[0]?.slots?.main?.['*'] ?? '';
      const box = text.slice(0, 6000);
      if (!/Supreme Court of India/i.test(box)) continue;
      const cit = (/\|\s*citations?\s*=([^\n]*(?:\n(?!\|)[^\n]*)*)/i.exec(box) || [])[1] || '';
      const dec = (/\|\s*decided\s*=([^\n]*)/i.exec(box) || [])[1] || '';
      const yearOk = new RegExp(String(c.year)).test(dec) || new RegExp(String(c.year)).test(cit);
      const citOk = c.citation.startsWith('Judgment') ? null : norm(cit).includes(norm(c.citation.replace(/^\(?(\d{4})\)?/, '$1 ').replace(/\s+/g, ' ')).replace(/^(\d{4})/, '$1')) || norm(cit).includes(norm(c.citation));
      rec.wikipedia = `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, '_'))}`;
      rec.infoboxCitations = cit.replace(/\[\[|\]\]|<[^>]+>|\{\{[^}]*\}\}/g, '').replace(/\s+/g, ' ').trim().slice(0, 300);
      rec.infoboxDecided = dec.replace(/\[\[|\]\]|\{\{[^}]*\}\}/g, '').trim();
      rec.official = (/https?:\/\/(?:digiscr|api\.sci|www\.sci)\.gov\.in[^\s|\]]*/i.exec(cit) || [])[0] || null;
      rec.status = citOk === null ? (yearOk ? 'year-ok' : 'mismatch') : citOk && yearOk ? 'confirmed' : citOk ? 'year-mismatch' : 'citation-mismatch';
      break;
    }
  } catch (e) { rec.status = 'error: ' + e.message; }
  out.push(rec); console.log(rec.status.padEnd(18), c.id);
}
writeFileSync('data/processed/cases-verification.json', JSON.stringify(out, null, 1));
