# Know Your Laws

A free, static website to explore India's laws: the Constitution, central and state Acts, everyday situations
("the police won't register my FIR"), and landmark Supreme Court cases. Pick a state on the map to see its laws.

**Live:** https://akhilchandail1.github.io/know-your-laws/

> **Status:** explanations (situation guides, article summaries, case summaries) are **AI-drafted and not legal
> advice**. They have not yet been reviewed by lawyers. Law text and listings come from official sources; always
> check the official source before relying on anything here. Case citations in `data/content/cases.json` are
> still to be verified against the official reports.

## What's in it

| Section | Source |
|---|---|
| 11,444 Acts, Centre + 28 States + 8 UTs (titles, dates, links) | [India Code](https://indiacode.gov.in), Legislative Department |
| Constitution, 503 articles, as on 1 May 2026 | [Legislative Department official edition](https://www.legislative.gov.in/static/uploads/2025/07/c9fe9c9b6840524844316f74bb1c556c.pdf) |
| State outlines | Survey of India district index map via [DataMeet](https://github.com/datameet/maps) (CC BY 4.0), from the sibling `india-civ` project |
| Situations, article summaries, cases | Hand-written, AI-drafted: `data/content/*.json` |

## System design

```
 India Code ──crawl──▶ data/raw/indiacode ──build-laws──────────▶ laws.json ───────────┐
 Legislative Dept PDF ─▶ build-constitution / build-schedules ──▶ constitution.json ────┤
 Survey of India (DataMeet) ─▶ build-map.py ────────────────────▶ map-states.json ─────┤ build:site-data
 Hand-written content (data/content/*.json) ─▶ build-content (validates, links Acts) ───┤        │
 Supreme Court metadata ─▶ build-cases-official ─▶ cases-official.json ────────────────┘        ▼
                                                                                          site/data/*.json
                                    static HTML + ES modules (site/) on GitHub Pages ◀───────────┘
```

- **No backend, no database.** All data is pre-built JSON served as static files; the browser fetches it and
  renders everything client-side. Routing is hash-based (`#/constitution`, ...), so GitHub Pages needs no rewrites.
- **Offline pipeline, online site.** Scripts in `scripts/` crawl and normalise upstream data into
  `data/processed/`; `build:site-data` copies the result into `site/data/`. The site never calls upstream
  sources at runtime, apart from outbound links.
- **Validation at build time.** `build:content` fails if an Act can't be matched to India Code or an article or
  case ID doesn't exist. `verify-cases` and `verify-sections` cross-check cases and sections against other
  sources and write reports to `data/processed/*-verification.json`.
- **Analytics.** Google Tag Manager / Analytics loads only if `GTM_ID` or `GA_ID` is set in `site/js/config.js` (see below).

## Data sources and caveats

| Data | Source | Licence / terms |
|---|---|---|
| Act titles, dates, links (Centre, 28 States, 8 UTs) | [India Code](https://indiacode.gov.in), Legislative Department | Government of India publication |
| Constitution text, Schedules | Official edition PDF from [legislative.gov.in](https://www.legislative.gov.in) | Government of India publication |
| State outlines | Survey of India district index map via [DataMeet](https://github.com/datameet/maps) | CC BY 4.0 |
| Supreme Court case records | [Indian Supreme Court judgments metadata](https://registry.opendata.aws/indian-supreme-court-judgments/) (AWS Open Data) | CC BY 4.0 |
| Case citation cross-checks | Wikipedia API (secondary source, verification only) | CC BY-SA |
| Situation guides, article and case summaries | Written in this repo, AI-drafted | MIT |

Caveats:

- **Not legal advice.** Explanations are AI-drafted and have not been reviewed by lawyers. A banner says so on
  every page.
- **Listings, not full texts.** For Acts we hold metadata (title, year, date, link to India Code), not the text.
  The Constitution is reproduced in full, as on 1 May 2026, and will go stale as it is amended.
- **Crawled metadata can be wrong.** India Code has inconsistent dates and years. The build flags these and some
  entries remain unresolved. Act counts are as of the last crawl.
- **Constitution parsing is heuristic.** Article, Part and Schedule boundaries come from parsing a PDF, and some
  headings needed special rules (see `scripts/build-constitution.mjs`). Please report wrong text via an issue.
- **Case citations are still being verified.** They are cross-checked against Supreme Court metadata and
  Wikipedia; mismatches are flagged in the verification reports. Check the official report before citing.
- **Map.** State outlines are generalised from 2011 district boundaries and are not authoritative for borders
  (Telangana, Ladakh and disputed territory are approximations).

## APIs, libraries and external services

**Runtime (the site itself):** no framework, bundler or third-party JavaScript, except:

- **Google Tag Manager / Google Analytics 4** (`googletagmanager.com`), only when `GTM_ID` or `GA_ID` is set. It records page views, with IP
  anonymisation on. If you enable it, say so in a privacy notice.
- **Outbound links** to India Code, legislative.gov.in and [Indian Kanoon](https://indiankanoon.org) (case search).

**Build time only:**

| Dependency | Used for |
|---|---|
| [`pdfjs-dist`](https://github.com/mozilla/pdf.js) | Extracting text from the Constitution PDF |
| [`hyparquet`](https://github.com/hyparam/hyparquet) | Reading Supreme Court metadata (Parquet) |
| [`playwright`](https://playwright.dev) | Crawling India Code and browser checks |
| Python 3, `shapely`, `pyshp` | Building state outlines from district shapefiles |
| Wikipedia API, AWS Open Data S3 bucket | Case verification and official case records (polite, cached requests) |

## Run locally

```bash
npm install          # only needed to rebuild data
npm run serve        # http://127.0.0.1:8766
```

The site is plain HTML and ES modules in `site/`, with no framework or build step.

## Rebuild the data

```bash
npm run crawl:states        # India Code listings -> data/raw/indiacode/ (polite crawler, metadata only)
npm run build:laws          # -> data/processed/laws.json
npm run build:constitution  # official PDF -> data/processed/constitution.json (put the PDF in data/raw/official/)
npm run build:content       # validates content and links every Act to India Code
npm run build:site-data     # copies processed data into site/data/
```

`build:content` fails if an Act can't be found or an article or case ID doesn't exist.

## Analytics

`site/js/config.js` supports two options; use one:

```js
export const GTM_ID = 'GTM-XXXXXXX';   // Google Tag Manager container (the GA4 tag is set up inside GTM)
export const GA_ID = 'G-XXXXXXXXXX';   // or load GA4 directly with gtag.js (ignored when GTM_ID is set)
```

Leave both empty to ship with no analytics. The site is a single page with hash routes. With GTM, each route change
pushes a `virtual_page_view` event to `dataLayer`; in Tag Manager, add a GA4 Configuration/Event tag fired by a
Custom Event trigger on `virtual_page_view` (plus the usual All Pages trigger for the first load). If you fork this,
use your own ID. These IDs are public, not secrets.

## Review status

The notice banner is one setting in `site/js/config.js` (`REVIEW`). Switch it to `lawyer-reviewed` only after a
lawyer has reviewed the content in `data/content/`.

## Licence

Code: [MIT](LICENSE). Law texts are Government of India publications. Map data and Supreme Court metadata:
CC BY 4.0. Content in `data/content/` is MIT, but AI-drafted and not legal advice.

This project is open source at https://github.com/akhilchandail1/know-your-laws. Corrections are welcome:
[open an issue](https://github.com/akhilchandail1/know-your-laws/issues) or a pull request.


## Languages
The header language switcher uses Google's website translator, loaded only after a visitor picks a non-English language (English visitors never contact Google). Translations are machine-generated; a notice says the English text and official sources are authoritative.

## Also in the site
- **Problem finder** (`site/js/finder.js`): type a problem in plain words and get the closest everyday situations. It is transparent keyword matching with a synonym table, not AI.
- **Share buttons** on situations, articles, cases and state pages (native share sheet on phones, WhatsApp and copy-link elsewhere).
- **Offline use**: a small service worker (`site/sw.js`) and a web manifest make the site installable; pages already visited work without a connection.
- **Content scripts**: `npm run build:content` validates situations, cases and summaries and fails on an unknown Act, article or case; `npm run build:stats` rebuilds the map lenses; `npm run check` runs the offline CI checks; `node scripts/build-cases-official.mjs` pins each case to its official Supreme Court record and checks the judgment PDF link.

## Data quality notes
- **Years**: an Act's year is read from its title. The parser ignores "as amended in…" tails and "No. N of YYYY" references, converts Fasli years, reads J&K's "(1954 A.D.)" Gregorian year, and repairs OCR noise ("I989", "201 7", "2OO5"). Titles that carry no year at all are listed in `data/content/year-overrides.json` when a person has checked the Act; otherwise the India Code listing date stands in.
- **`data/processed/laws-issues.json`** records every Act whose year needed judgement, each with a severity: `error` = no usable year (the build fails and CI fails until it is fixed); `approx` = no year in the title, so the listing date is used, the Act is flagged `ya` and kept out of "oldest/newest" facts; `note` = the title year is trusted and the listing date is simply earlier (usually the parent Act's date). Today there are 0 errors; the `approx` entries are unavoidable without reading each Act, so they stay visibly approximate rather than being guessed.
- **Popular Acts per state** are chosen by keyword, then corrected by hand in `data/content/popular-overrides.json` (each entry must match exactly one law; `null` removes a bad pick).
- **Constitution**: 506 articles parsed from the official PDF, including 124C and 330A; Article 238 (repealed) is added as a placeholder.

## Share cards
`npm run build:cards` renders a 1200x630 card per situation, landmark case, summarised article and state/UT into `site/share/img/`, plus a small page per card (`site/share/<type>/<id>/`) with Open Graph tags that redirects into the app. The share buttons use those pages so WhatsApp, Telegram and X show the card as the link preview.

The cards (about 19 MB) are **not committed**: `site/share/` is git-ignored and only the generator is in the repo. The deploy workflow builds them fresh on every deploy, so you only need to run the command locally to preview them (it needs `npx playwright install chromium` once).

## Map explorer
The home page colours the 36 states and UTs by a "lens" (number of laws, laws per million people, newest laws, or laws about a topic such as land, women & children or work). Colour is the only encoding: there are no icons or badges on the map. Hover, tap or focus a state for its value, and select it for a panel with its leaders, popular Acts and facts. The time-machine lens animates law counts by year.

## Mobile and accessibility
- Responsive down to small phones: the header navigation scrolls sideways instead of wrapping, panels stack under the map, tap targets are at least 44 px, and form fields are 16 px so iOS does not zoom on focus.
- Keyboard: skip link, every state on the map is a focusable button with a spoken value, and route changes move focus to the new page heading.
- Text colours meet WCAG AA contrast; `prefers-reduced-motion` and forced-colours modes are respected.

## Continuous integration and deploy
- `.github/workflows/ci.yml` runs on every push and pull request: it rebuilds the derived data from the committed sources and fails if `site/data` or `data/content` would change (so generated files are never stale), then runs `npm run check` (JSON validity, unique law ids, plausible years, **no unresolved year errors**, module imports and service-worker files exist, page landmarks present).
- `.github/workflows/deploy.yml` runs on `main`: checks, builds the share cards, stamps the service worker, and publishes `site/` to the `gh-pages` branch as a single orphan commit, so card images never accumulate in git history.
- **Offline cache version**: `site/sw.js` carries the placeholder cache name `kyl-dev`; `scripts/stamp-sw.mjs` replaces it with a hash of the site's files at deploy time. Any change to the site therefore gives returning visitors a new cache and removes the old one.
