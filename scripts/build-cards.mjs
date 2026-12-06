// Shareable cards: one 1200x630 image per situation, landmark case, summarised article and state/UT, plus a tiny static share page
// (Open Graph tags + redirect into the app) so WhatsApp/Telegram/X show a rich preview. Output: site/share/
// Usage: node scripts/build-cards.mjs [--only situation|case|article|state] [--limit N]
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';

const BASE = 'https://akhilchandail1.github.io/know-your-laws/';
const OUT = 'site/share';
const CHROME = `${homedir()}/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell`;
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const limit = args.includes('--limit') ? +args[args.indexOf('--limit') + 1] : Infinity;
const J = (n) => JSON.parse(readFileSync(`site/data/${n}.json`, 'utf8'));
const sits = J('situations'), cases = J('cases'), sums = J('summaries'), cons = J('constitution'), stats = J('stats'), map = J('map-states');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cut = (s, n) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, '')}…`);
const ensure = (s) => s.replace(/\.$/, '');
const fs = (len, [a, b, c]) => (len > 95 ? c : len > 60 ? b : a);

const CSS = `*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#fbf7ef;font-family:-apple-system,"Helvetica Neue",Arial,sans-serif;color:#1d2433;position:relative;overflow:hidden}
.bar{position:absolute;left:0;right:0;top:0;height:14px;background:linear-gradient(90deg,#e8892b 33.3%,#fff 33.3% 66.6%,#1f8a4c 66.6%);border-bottom:1px solid #e4dccb}
.wrap{position:absolute;left:64px;right:64px;top:54px;bottom:96px;display:flex;flex-direction:column}
.eyebrow{font-size:24px;letter-spacing:.14em;text-transform:uppercase;color:#b96a14;font-weight:700}
h1{font-family:Georgia,"Times New Roman",serif;font-weight:700;line-height:1.12;margin:16px 0 18px;color:#1d3557;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
p.body{font-size:31px;line-height:1.38;color:#2c3446;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden}
.pills{display:flex;gap:12px;margin-top:auto;flex-wrap:wrap}.pill{background:#fff;border:2px solid #e4dccb;border-radius:999px;padding:8px 20px;font-size:23px;color:#1d3557;font-weight:600}
.foot{position:absolute;left:0;right:0;bottom:0;height:78px;background:#1d3557;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 64px}
.brand{font-size:30px;font-weight:700;display:flex;align-items:center;gap:14px}.dot{width:30px;height:30px;border-radius:50%;background:conic-gradient(#e8892b 0 33%,#fff 0 66%,#1f8a4c 0)}
.note{font-size:21px;opacity:.85}.num{font-family:Georgia,serif;font-size:118px;font-weight:700;color:#d9812b;line-height:1;margin:6px 0 0}
.split{display:flex;gap:30px;flex:1}.left{flex:1;display:flex;flex-direction:column}.right{width:430px;display:flex;align-items:center;justify-content:center}
.facts{display:flex;gap:22px;margin-top:auto}.fact{background:#fff;border:2px solid #e4dccb;border-radius:16px;padding:12px 20px}.fact b{display:block;font-size:40px;color:#d9812b;font-family:Georgia,serif}.fact span{font-size:19px;color:#5c6475;text-transform:uppercase;letter-spacing:.06em}`;
const shell = (inner) => `<!doctype html><meta charset="utf-8"><style>${CSS}</style><body><div class="bar"></div>${inner}<div class="foot"><div class="brand"><span class="dot"></span>Know Your Laws</div><div class="note">Free · plain language · AI-drafted, not legal advice</div></div></body>`;

const cards = [];
if (!only || only === 'situation') for (const s of sits) cards.push({ type: 'help', id: s.id, title: s.title, desc: s.summary, html: shell(`<div class="wrap"><div class="eyebrow">Everyday situation · ${esc(s.group)}</div><h1 style="font-size:${fs(s.title.length, [66, 56, 46])}px">${esc(s.title)}</h1><p class="body">${esc(cut(s.summary, 210))}</p><div class="pills"><span class="pill">${s.rights.length} rights</span><span class="pill">${s.steps.length} steps</span>${s.acts[0] ? `<span class="pill">${esc(cut(s.acts[0].title.replace(/^The /, ''), 40))}</span>` : ''}</div></div>`) });
if (!only || only === 'case') for (const c of cases) cards.push({ type: 'cases', id: c.id, title: `${c.name} (${c.year})`, desc: c.holding, html: shell(`<div class="wrap"><div class="eyebrow">Landmark case · Supreme Court of India · ${c.year}</div><h1 style="font-size:${fs(c.name.length, [60, 52, 44])}px">${esc(c.name)}</h1><p class="body">${esc(cut(c.holding, 230))}</p><div class="pills"><span class="pill">${esc(c.topic)}</span>${c.articles.slice(0, 3).map((a) => `<span class="pill">Article ${esc(a)}</span>`).join('')}</div></div>`) });
const art = Object.fromEntries(cons.articles.map((a) => [a.article, a]));
if (!only || only === 'article') for (const [n, s] of Object.entries(sums)) { const a = art[n]; if (!a) continue; const t = ensure(a.title); cards.push({ type: 'constitution', id: n, title: `Article ${n}: ${t}`, desc: s.summary, html: shell(`<div class="wrap"><div class="eyebrow">Constitution of India · Part ${esc(a.part ?? '')}</div><div class="num">Article ${esc(n)}</div><h1 style="font-size:${fs(t.length, [54, 46, 40])}px;margin-top:8px">${esc(t)}</h1><p class="body">${esc(cut(s.summary, 200))}</p></div>`) }); }
if (!only || only === 'state') for (const st of map.states) {
  const x = stats.states[st.slug]; if (!x) continue;
  const svg = `<svg viewBox="${map.viewBox.join(' ')}" width="410" height="470">${map.states.map((o) => `<path d="${o.d}" fill="${o.slug === st.slug ? '#d9812b' : '#e9dfc9'}" stroke="#fbf7ef" stroke-width="5"/>`).join('')}</svg>`;
  cards.push({ type: 'state', id: st.slug, title: `${x.name}: ${x.count} laws on record`, desc: `Explore the laws of ${x.name}, from the Constitution to everyday situations.`, html: shell(`<div class="wrap"><div class="split"><div class="left"><div class="eyebrow">${x.type === 'ut' ? 'Union territory' : 'State'} laws</div><h1 style="font-size:${fs(x.name.length * 1.6, [84, 70, 60])}px">${esc(x.name)}</h1><p class="body" style="-webkit-line-clamp:2">Browse and search every law on India Code.</p><div class="facts"><div class="fact"><b>${x.count}</b><span>laws</span></div>${x.oldest ? `<div class="fact"><b>${x.oldest.y}</b><span>oldest</span></div>` : ''}${x.perMillion ? `<div class="fact"><b>${x.perMillion}</b><span>per million</span></div>` : ''}</div></div><div class="right">${svg}</div></div></div>`) });
}
const todo = cards.slice(0, limit);

const stub = (c) => {
  const img = `${BASE}share/img/${c.type}-${c.id}.jpg`;
  const route = c.type === 'state' ? `state/${c.id}` : c.type === 'help' ? `help/${c.id}` : c.type === 'cases' ? `cases/${c.id}` : `constitution/${c.id}`;
  const dest = `${BASE}#/${route}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(c.title)} — Know Your Laws</title>
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="${esc(cut(c.desc, 200))}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Know Your Laws"><meta property="og:title" content="${esc(c.title)}"><meta property="og:description" content="${esc(cut(c.desc, 200))}">
<meta property="og:url" content="${BASE}share/${c.type}/${c.id}/"><meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${img}">
<meta http-equiv="refresh" content="0; url=${dest}"><link rel="canonical" href="${dest}"></head>
<body><p>Opening <a href="${dest}">${esc(c.title)}</a> on Know Your Laws…</p><script>location.replace(${JSON.stringify(dest)})</script></body></html>`;
};

if (!only) rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/img`, { recursive: true });
const browser = await chromium.launch({ executablePath: existsSync(CHROME) ? CHROME : undefined });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const index = existsSync(`${OUT}/index.json`) ? JSON.parse(readFileSync(`${OUT}/index.json`, 'utf8')) : {};
let n = 0;
for (const c of todo) {
  await page.setContent(c.html, { waitUntil: 'load' });
  await page.screenshot({ path: `${OUT}/img/${c.type}-${c.id}.jpg`, type: 'jpeg', quality: 80 });
  mkdirSync(`${OUT}/${c.type}/${c.id}`, { recursive: true });
  writeFileSync(`${OUT}/${c.type}/${c.id}/index.html`, stub(c));
  (index[c.type] ||= []); if (!index[c.type].includes(c.id)) index[c.type].push(c.id);
  n++;
}
writeFileSync(`${OUT}/index.json`, JSON.stringify(index));
await browser.close();
console.log(`cards=${n}`, Object.fromEntries(Object.entries(index).map(([k, v]) => [k, v.length])));
