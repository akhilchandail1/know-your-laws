// Header language switcher. Uses Google's website translator, loaded ONLY after a visitor picks a non-English language,
// so English visitors never contact Google. Choice is remembered in localStorage.
export const LANGS = [['en', 'English'], ['hi', 'हिन्दी'], ['bn', 'বাংলা'], ['mr', 'मराठी'], ['te', 'తెలుగు'], ['ta', 'தமிழ்'], ['gu', 'ગુજરાતી'], ['kn', 'ಕನ್ನಡ'], ['ml', 'മലയാളം'], ['pa', 'ਪੰਜਾਬੀ'], ['or', 'ଓଡ଼ିଆ'], ['as', 'অসমীয়া'], ['ur', 'اردو']];
const KEY = 'kyl-lang';
const NOTE = 'Machine-translated by Google and may contain mistakes. The English text and the official sources are what count.';
let loading = null;

function setCookie(lang) {
  const v = lang === 'en' ? '' : `/en/${lang}`;
  const exp = lang === 'en' ? '; expires=Thu, 01 Jan 1970 00:00:00 GMT' : '';
  document.cookie = `googtrans=${v}; path=/${exp}`;
  document.cookie = `googtrans=${v}; path=/; domain=${location.hostname}${exp}`;
}
function load() {
  loading ??= new Promise((res, rej) => {
    window.kylTranslateInit = () => { new google.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: LANGS.slice(1).map((l) => l[0]).join(','), autoDisplay: false }, 'gt-host'); res(); };
    const s = document.createElement('script'); s.src = 'https://translate.google.com/translate_a/element.js?cb=kylTranslateInit'; s.onerror = rej; document.head.append(s);
  });
  return loading;
}
async function apply(lang) {
  document.documentElement.classList.toggle('translated', lang !== 'en');
  if (lang === 'en') return;
  try {
    await load();
    for (let i = 0; i < 40; i++) { const c = document.querySelector('.goog-te-combo'); if (c) { c.value = lang; c.dispatchEvent(new Event('change')); return; } await new Promise((r) => setTimeout(r, 150)); }
  } catch { document.getElementById('lang-note').textContent = 'Could not reach the translation service. Check your connection, or use your browser’s own Translate feature.'; }
}

export function initTranslate() {
  const host = document.getElementById('lang-slot'); if (!host) return;
  host.insertAdjacentHTML('beforeend', '<div id="gt-host" hidden></div>');
  const sel = document.createElement('select'); sel.id = 'lang'; sel.setAttribute('aria-label', 'Language');
  sel.className = 'notranslate'; sel.translate = false;
  for (const [c, n] of LANGS) { const o = document.createElement('option'); o.value = c; o.textContent = n; sel.append(o); }
  host.prepend(sel);
  const note = document.createElement('div'); note.id = 'lang-note'; note.className = 'langnote notranslate'; note.textContent = NOTE; document.getElementById('notice').after(note);
  const saved = localStorage.getItem(KEY) || 'en';
  sel.value = LANGS.some((l) => l[0] === saved) ? saved : 'en';
  setCookie(sel.value); apply(sel.value);
  sel.addEventListener('change', () => {
    const was = localStorage.getItem(KEY) || 'en', lang = sel.value;
    localStorage.setItem(KEY, lang); setCookie(lang);
    if (lang === 'en' || was !== 'en') location.reload(); else apply(lang);   // Google can't cleanly switch back; reload is the reliable path
  });
}
