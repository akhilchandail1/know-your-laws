// Loads Google Analytics 4 only when GA_ID is set in config.js. The site is a hash-routed SPA, so each route change is sent as a page view.
import { GA_ID } from './config.js';
if (GA_ID) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', GA_ID, { send_page_view: false, anonymize_ip: true });
  const view = () => gtag('event', 'page_view', { page_location: location.href, page_path: location.pathname + location.hash, page_title: document.title });
  const s = document.createElement('script');
  s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(s);
  view();
  addEventListener('hashchange', view);
}
