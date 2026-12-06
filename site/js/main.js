import { initTranslate } from './translate.js';
import { addShare } from './share.js';
import { NOTICE } from './config.js';
import { h, mount } from './dom.js';
import { renderHome } from './map.js';
import { renderJurisdiction } from './state.js';
import { renderConstitution } from './constitution.js';
import { renderSearch } from './search.js';
import { renderSituations } from './situations.js';
import { renderCases } from './cases.js';

document.getElementById('notice').textContent = NOTICE;
const app = document.getElementById('app');

let first = true;
async function route() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const seg = path.split('/').filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(query);
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on',
    a.dataset.nav === (['constitution', 'search', 'help', 'cases'].includes(seg[0]) ? seg[0] : 'home')));
  try {
    if (seg[0] === 'state' && seg[1]) await renderJurisdiction(app, seg[1], params);
    else if (seg[0] === 'constitution') await renderConstitution(app, seg[1], seg[2]);
    else if (seg[0] === 'help') await renderSituations(app, seg[1]);
    else if (seg[0] === 'cases') await renderCases(app, seg[1]);
    else if (seg[0] === 'search') await renderSearch(app, params.get('q') || '');
    else await renderHome(app);
  } catch (e) {
    console.error(e);
    mount(app, h('div', { class: 'wrap' }, h('h1', {}, 'Something went wrong'), h('p', {}, 'Could not load this page. If you opened the file directly, serve the folder with a web server instead.')));
  }
  if ((seg[0] === 'help' || seg[0] === 'cases' || seg[0] === 'constitution' || seg[0] === 'state') && seg[1]) addShare(app, app.querySelector('h1')?.textContent || document.title);
  // Keyboard and screen-reader users: land at the top of the new page and have it announced via the heading.
  if (!first && !(seg[0] === '' && params.has('s'))) { scrollTo(0, 0); (app.querySelector('h1') || app).setAttribute('tabindex', '-1'); (app.querySelector('h1') || app).focus({ preventScroll: true }); }
  first = false;
  document.title = seg[0] === 'constitution' ? 'Constitution — Know Your Laws' : 'Know Your Laws — India';
}
addEventListener('hashchange', route);
route();

initTranslate();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
