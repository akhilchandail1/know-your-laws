// Gives the service worker a cache name derived from the site's content, so every deploy that changes a file also invalidates
// returning visitors' offline cache (the old cache is deleted when the new worker activates).
// Usage: node scripts/stamp-sw.mjs [siteDir]   (CI runs it on the deploy copy; the committed sw.js keeps the 'kyl-dev' placeholder)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.argv[2] || 'site';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(root).map((p) => relative(root, p)).filter((f) => f !== 'sw.js' && !f.startsWith('share/')).sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(root, f)));
const id = hash.digest('hex').slice(0, 10);
const sw = join(root, 'sw.js'), src = readFileSync(sw, 'utf8');
if (!/const CACHE = '[^']*';/.test(src)) throw new Error('sw.js has no CACHE constant');
writeFileSync(sw, src.replace(/const CACHE = '[^']*';/, `const CACHE = 'kyl-${id}';`));
console.log(`sw cache = kyl-${id} (${files.length} files)`);
