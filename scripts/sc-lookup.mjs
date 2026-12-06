// Look up cases in the official Supreme Court metadata (AWS Open Data, CC BY 4.0). Polite, cached downloads.
// Usage: node scripts/sc-lookup.mjs "<TITLE REGEX>" year [year...]
import { parquetReadObjects, asyncBufferFromFile } from 'hyparquet';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
const DIR = 'data/raw/sc-metadata'; mkdirSync(DIR, { recursive: true });
export async function year(y) {
  const f = `${DIR}/${y}.parquet`;
  if (!existsSync(f)) {
    const r = await fetch(`https://indian-supreme-court-judgments.s3.amazonaws.com/metadata/parquet/year=${y}/metadata.parquet`, { headers: { 'User-Agent': 'know-your-laws-verifier/1.0' } });
    if (!r.ok) throw new Error(`year ${y}: HTTP ${r.status}`);
    writeFileSync(f, Buffer.from(await r.arrayBuffer())); await new Promise((s) => setTimeout(s, 1500));
  }
  return parquetReadObjects({ file: await asyncBufferFromFile(f), columns: ['title', 'petitioner', 'respondent', 'judge', 'citation', 'case_id', 'decision_date', 'path', 'disposal_nature'] });
}
if (process.argv[1]?.endsWith('sc-lookup.mjs')) {
  const re = new RegExp(process.argv[2], 'i');
  for (const y of process.argv.slice(3)) for (const r of (await year(y)).filter((r) => re.test(r.title ?? ''))) console.log(y, '|', r.decision_date, '|', r.case_id, '|', r.citation, '|', (r.title ?? '').slice(0, 70), '| judges:', (r.judge ?? '').split(',').length);
}
