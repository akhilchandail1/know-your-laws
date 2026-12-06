import { h } from './dom.js';

// Share bar under the page heading. Where a card exists (share/index.json) we share the card's page, whose Open Graph tags make
// WhatsApp, Telegram and X show the image card as the link preview; otherwise we share the page's own address.
let index = null;
const loadIndex = () => (index ??= fetch('share/index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})));

function cardFor(idx) {
  const [seg0, seg1] = location.hash.replace(/^#\/?/, '').split('?')[0].split('/').map(decodeURIComponent);
  const type = { help: 'help', cases: 'cases', constitution: 'constitution', state: 'state' }[seg0];
  return type && seg1 && (idx[type] || []).includes(seg1) ? { type, id: seg1 } : null;
}

export async function addShare(app, text) {
  app.querySelector('.sharebar')?.remove();
  const h1 = app.querySelector('h1'); if (!h1) return;
  const idx = await loadIndex();
  const card = cardFor(idx);
  const base = new URL('.', location.href).href;
  const url = () => (card ? `${base}share/${card.type}/${card.id}/` : location.href);
  const img = card ? `share/img/${card.type}-${card.id}.jpg` : null;
  const msg = () => `${text} — Know Your Laws\n${url()}`;
  const copied = h('span', { class: 'copied', hidden: true }, 'Link copied');
  const native = navigator.share ? h('button', { class: 'ghost', onclick: () => navigator.share({ title: text, text, url: url() }).catch(() => {}) }, '📤 Share') : null;
  const wa = h('button', { class: 'ghost', onclick: () => window.open(`https://wa.me/?text=${encodeURIComponent(msg())}`, '_blank', 'noopener') }, '💬 WhatsApp');
  const cp = h('button', { class: 'ghost', onclick: async () => { try { await navigator.clipboard.writeText(url()); copied.hidden = false; setTimeout(() => { copied.hidden = true; }, 1800); } catch { /* clipboard unavailable */ } } }, '🔗 Copy link');
  const save = img ? h('a', { class: 'btn ghost', href: img, download: `${card.type}-${card.id}.jpg` }, '🖼️ Save image card') : null;
  app.querySelector('.sharebar')?.remove();   // a second render may have raced us
  h1.after(h('div', { class: 'sharebar' }, native, wa, cp, save, copied));
}
