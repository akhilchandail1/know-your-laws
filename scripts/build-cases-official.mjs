// Pin each case to its official Supreme Court record (AWS Open Data metadata) -> data/content/cases-official.json
import { writeFileSync } from 'node:fs';
import { year } from './sc-lookup.mjs';
// id: [year of decision, regex on official title, decision date dd-mm-yyyy]  (dates chosen from the candidate lists, not guessed)
const PIN = {
  'kesavananda': [1973, /KESAVANANDA/, '24-04-1973'], 'maneka-gandhi': [1978, /^MANEKA GANDHI versus/i, '25-01-1978'],
  'puttaswamy': [2017, /PUTTASWAMY/, '24-08-2017'], 'vishaka': [1997, /VISHAKA/, '13-08-1997'],
  'shreya-singhal': [2015, /SHREYA SINGHAL/, '24-03-2015'], 'navtej-johar': [2018, /NAVTEJ SINGH JOHAR/, '06-09-2018'],
  'nalsa': [2014, /NATIONAL LEGAL SERVICES AUTH/, '15-04-2014'], 'dk-basu': [1996, /D\.K\. BASU/, '18-12-1996'],
  'arnesh-kumar': [2014, /ARNESH/, '02-07-2014'], 'lalita-kumari': [2013, /LALITA KUMARI/, '12-11-2013'],
  'olga-tellis': [1985, /OLGA TELLIS/, '10-07-1985'], 'unni-krishnan': [1993, /UNNI KRISHNAN/, '04-02-1993'],
  'bandhua-mukti-morcha': [1983, /BANDHUA/, '16-12-1983'], 'parmanand-katara': [1989, /PARMANAND KATARA/, '28-08-1989'],
  'indra-sawhney': [1992, /INDRA SAWHNEY/, '16-11-1992'], 'minerva-mills': [1980, /MINERVA/, '31-07-1980'],
  'sr-bommai': [1994, /BOMMAI/, '11-03-1994'], 'shayara-bano': [2017, /SHAYARA/, '22-08-2017'],
  'joseph-shine': [2018, /JOSEPH SHINE/, '27-09-2018'], 'anuradha-bhasin': [2020, /ANURADHA BHASIN/, '10-01-2020'],
  'pucl-2003': [2003, /PEOPLE'S UNION FOR CIVIL LIBERTIES \(PUCL\)/, '13-03-2003'], 'electoral-bonds': [2024, /ASSOCIATION FOR DEMOCRATIC REFORMS & ANR/, '15-02-2024'],
  'aor-njac': [2015, /ADVOCATES-ON-RECORD/, '16-10-2015'], 'common-cause': [2018, /COMMON CAUSE \(A REGD\. SOCIETY\) versus UNION OF INDIA & ANOTHER/, '09-03-2018'], 'vineeta-sharma': [2020, /VINEETA/, '11-08-2020'],
};
const out = {}; const cache = {};
for (const [id, [y, re, date]] of Object.entries(PIN)) {
  const rows = (cache[y] ||= await year(y));
  const hit = rows.filter((r) => re.test(r.title ?? '') && r.decision_date === date);
  if (hit.length !== 1) { console.error(`PROBLEM ${id}: ${hit.length} matches`); continue; }
  const r = hit[0], [d, m, yy] = r.decision_date.split('-');
  out[id] = { officialTitle: r.title, decided: `${yy}-${m}-${d}`, neutral: r.case_id || null, scr: r.citation || null, bench: (r.judge || '').split(/,\s*/).length, judges: r.judge, path: r.path };
}
writeFileSync('data/content/cases-official.json', JSON.stringify(out, null, 1));
console.log(Object.keys(out).length, 'of', Object.keys(PIN).length, 'pinned');
console.log(out['kesavananda'], out['anuradha-bhasin'].judges);
