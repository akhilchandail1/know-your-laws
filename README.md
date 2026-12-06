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

## Review status

The notice banner is one setting in `site/js/config.js` (`REVIEW`). Switch it to `lawyer-reviewed` only after a
lawyer has reviewed the content in `data/content/`.

## Licence

Code: MIT. Law texts are Government of India publications. Map data: CC BY 4.0 (Survey of India via DataMeet).
