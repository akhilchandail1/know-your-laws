import { h } from './dom.js';
// Adds a "Share" button after the page heading: native share sheet on phones, WhatsApp / copy-link elsewhere.
export function addShare(app, text) {
  app.querySelector('.sharebar')?.remove();
  const h1 = app.querySelector('h1'); if (!h1) return;
  const url = () => location.href;
  const msg = () => `${text} — Know Your Laws\n${url()}`;
  const copied = h('span', { class: 'copied', hidden: true }, 'Link copied');
  const native = navigator.share ? h('button', { class: 'ghost', onclick: () => navigator.share({ title: text, text, url: url() }).catch(() => {}) }, '📤 Share') : null;
  const wa = h('button', { class: 'ghost', onclick: () => window.open(`https://wa.me/?text=${encodeURIComponent(msg())}`, '_blank', 'noopener') }, '💬 WhatsApp');
  const cp = h('button', { class: 'ghost', onclick: async () => { try { await navigator.clipboard.writeText(url()); copied.hidden = false; setTimeout(() => { copied.hidden = true; }, 1800); } catch { /* clipboard unavailable */ } } }, '🔗 Copy link');
  h1.after(h('div', { class: 'sharebar' }, native, wa, cp, copied));
}
