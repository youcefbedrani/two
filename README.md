# ScaleUp Media — Landing Page

Single-page static site for the digital advertising agency **ScaleUp Media**.
No build step required. Deployable for free on Render as a "Static Site".

## Features

- 12 sections: navbar, hero, why ads, services (6-step Growth System), how we work, pricing, founding client program, why us, results, FAQ, contact, footer
- 6 languages: English, French, Arabic (full RTL), Spanish, German, Italian
- Language switcher with no-reload swapping, `localStorage` persistence, browser-language detection
- **Per-language shareable URLs** — pin a language to any link via the URL hash (see below)
- **Currency by language & visitor country** — EUR for European languages, USD for English/Arabic, and Arabic visitors in the Middle East / North Africa / Africa see their local currency (e.g. Saudi Arabia → SAR) via IP detection (see below)
- Animations via AOS (CDN), icons via Lucide (CDN) + inline SVGs, styling via Tailwind (CDN)
- Calendly inline booking widget in the contact section + Formspree fallback form (placeholder endpoint — see below)
- All page text lives in `lang/*.json` — nothing is hardcoded except brand name and contact values

## Project structure

```
index.html                     → the entire page (translations inlined at the bottom)
css/style.css                  → brand styles, RTL helpers, animations
js/i18n.js                     → loads/swaps languages, sets dir/lang, meta tags, URL-based language routing
js/currency.js                 → currency by language + IP country detection, formats the price
js/main.js                     → AOS init, menu, accordion, counters, form
lang/{en,fr,ar,es,de,it}.json  → translations (en.json is the key source)
assets/logo.png                → logo used in navbar & footer (replace with real logo)
assets/favicon.png             → favicon (replace if you want a branded one)
scripts/generate-inline-lang.mjs → syncs lang/*.json into index.html
```

## Per-language share links

Append a short hash to the URL to force a language for whoever opens it —
great for sending the right version to clients by country. Works on any host
(no server config) because it's just the URL hash.

| Language   | URL to send                              |
|------------|------------------------------------------|
| English    | `https://yoursite.com/#/en`              |
| Arabic     | `https://yoursite.com/#/ar`              |
| French     | `https://yoursite.com/#/fr`              |
| Spanish    | `https://yoursite.com/#/es`              |
| German     | `https://yoursite.com/#/de`              |
| Italian    | `https://yoursite.com/#/it`              |

- The URL always wins over the visitor's saved language / browser language.
- `?lang=xx` works too (e.g. `?lang=ar`).
- The address bar always updates to the current language (`#/xx`) when someone
  switches with the dropdown, so the language they're viewing is what gets
  copied/shared.
- A visit that came in via a pinned link does **not** override the visitor's
  saved preference for future visits to the bare URL.
- Code lives in `js/i18n.js` (`getUrlLang`, `setUrlHash`, `hashchange`).

## Currency by language & country

The pricing amount adapts automatically:

- **French / Spanish / German / Italian** → Euro (`€`)
- **English** → US Dollar (`$`)
- **Arabic** → US Dollar by default, but if the visitor is in the Middle East /
  North Africa / Africa, the price converts to their local currency:
  Saudi Arabia → SAR, UAE → AED, Egypt → EGP, Algeria → DZD, Morocco → MAD,
  Tunisia → TND, Qatar → QAR, Kuwait → KWD, Jordan → JOD, Iraq → IQD, Lebanon →
  LBP, Turkey → TRY, and more.

How it works (`js/currency.js`):
- The base price is set once per language in `lang/*.json` (`pricing.package.basePrice`, currently **1200** USD).
- Country detection uses the free **ipapi.co** JSONP API and caches the result in `localStorage` for 1 day, so it runs once per visitor. If it fails, it silently falls back to the language default.
- Conversion uses a hardcoded approximate rate table in `js/currency.js` (`COUNTRY_CURRENCY`) — **update the rates periodically**, and add new countries there too.
- Formatting uses `Intl.NumberFormat`, so Arabic visitors get proper local digits/symbols (e.g. `٤٬٥٠٠ ر.س.`).
- The amount re-renders when the language changes and when the country is detected.

## Test locally

```bash
# option A — just open the file (languages work thanks to inlined JSON)
open index.html

# option B — small local server
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deploy on Render (free)

1. Push this folder to a GitHub repository.
2. On [render.com](https://render.com) → **New → Static Site** → connect the repo.
3. Settings:
   - **Build Command**: leave empty (no build step)
   - **Publish Directory**: `.`  (project root)
4. Deploy. The site is live on a free `*.onrender.com` URL.

## Before going live — replace these placeholders

1. **Logo** — replace `assets/logo.png` (and `assets/favicon.png`) with the real logo.
2. **Pricing** — confirm the final starting price (edit `pricing.package.basePrice` in every `lang/*.json`) and your Calendly URL in the pricing CTA of `index.html`. For currency conversion, review the rate table in `js/currency.js`.
3. **Calendly** — confirm the Calendly URL (`https://calendly.com/scaleupmedia-offcial/scale-up-media-meet`) matches your account; it's used in the contact widget, pricing CTA and founding CTA of `index.html`.
4. **Results stats** — set real numbers in the `data-target` attributes of the counters in `index.html` (results section), and fill in `results.cards` (testimonials) in `lang/*.json`.
5. **Contact details** — update email, phone, WhatsApp number and address in the `contact` block of every `lang/*.json`.
6. **Social links** — replace the `href` values in `index.html` (contact section + footer).
7. **Form** — create a form at [formspree.io](https://formspree.io) and paste your endpoint into the form `action` in `index.html` (search for `YOUR_ENDPOINT`). Until then the form simulates a successful submit locally.

After editing any `lang/*.json`, re-sync the inlined translations:

```bash
node scripts/generate-inline-lang.mjs
```

(Only needed for local `file://` usage; if you never edit translations you can skip it.)
