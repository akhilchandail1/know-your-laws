// Loads Google Tag Manager (GTM_ID) and/or Google Analytics 4 directly (GA_ID); each is skipped when its ID is empty.
// Use one of them, not both, or page views are counted twice. The site is a hash-routed SPA, so each route change is
// reported as a page view: GTM gets a 'virtual_page_view' dataLayer event, and gtag gets a page_view event.
import { GA_ID, GTM_ID } from './config.js';
window.dataLayer = window.dataLayer || [];
const page = () => ({ page_location: location.href, page_path: location.pathname + location.hash, page_title: document.title });
const load = (src) => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };
if (GTM_ID) {
  dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  load(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`);
  addEventListener('hashchange', () => dataLayer.push({ event: 'virtual_page_view', ...page() }));
} else if (GA_ID) {
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', GA_ID, { send_page_view: false, anonymize_ip: true });
  const view = () => gtag('event', 'page_view', page());
  load(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`);
  view();
  addEventListener('hashchange', view);
}
