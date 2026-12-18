# Acreline website

The site for **Acreline** (App Store name "Tractor GPS: Acreline"), tractor GPS guidance for iPhone and iPad. GitHub Pages serves this repo's `main` branch from the
root at https://coderalert0.github.io/acreline-site/. The app links to this site's home and privacy pages.
Same layout and build as the Milebird site, copied into this repo (nothing here links into another repo).

## Build and check

```
python3 -m venv .venv && .venv/bin/pip install markdown pillow
.venv/bin/python src/build.py          # writes the pages, sitemap, llms.txt, icons and img/og.png into the root
python3 src/check.py                   # pages, internal links and anchors, titles, descriptions, JSON-LD, sitemap
python3 src/check.py --external        # also every outside link
```

The build needs macOS (it sizes the icon with `sips` and draws the social card with Helvetica Neue). Edit only `src/`,
`style.css` and `site.js`; every `.html`, `sitemap.xml`, `robots.txt`, `llms*.txt`, `icon.png`, `favicon-32.png`,
`img/icon-512.png`, `img/og.png` and `img/shots/` in the root is generated.

Everything about the app (names, prices, facts, privacy facts, wording) is in `src/site_config.py`; the generator
`src/build.py` is shared with the other app sites. Set `APP_ID` once the App Store record exists: until then the pages
say "Coming soon to the App Store". Change `UPDATED` when facts are rechecked against the app.

| Source | Page |
|---|---|
| `src/pages/home.html` | `index.html` |
| `src/pages/support.body.html` | `support.html` (the App Store Support URL) |
| `src/pages/privacy.body.html` | `privacy.html` (the Privacy Policy URL; the app links to it) |
| `src/pages/terms.body.html` | `terms.html` (subscription terms; links Apple's standard EULA) |
| `src/pages/tools/*.html` | free tools: `acreage-calculator.html`, `sprayer-calibration-calculator.html` (header lines, `---`, page HTML) |
| `src/pages/guides/*.md` | guides (RTK and NTRIP, Emlid Reach, u-blox ZED-F9P, Bad Elf), each with a `.md` copy beside its page |

## Free tools

The tools run in the browser: their arithmetic is in `tools/acreage.js` and `tools/sprayer.js` (no packages; Leaflet 1.9.4,
BSD-2-Clause, is vendored in `vendor/leaflet/` for the acreage map, whose aerial photos come from the USGS National Map),
the page wiring in `tools/*-ui.js`. Nothing a visitor types, draws or opens is sent anywhere.

```
node --test tests/                       # unit tests of the calculations (areas checked against GeographicLib)
npm install --no-save axe-core           # once
node tests/browser_check.mjs             # headless Chrome: every page renders, the tools give the right answers, axe WCAG 2 A/AA
```

The support address is written by `site.js` (pages show "laddothis at gmail dot com" without JavaScript).

## Images

Only the app's own icon and screenshots: no stock photos and no drawn illustrations.

- App icon: `src/art/icon-1024.png`, copied from `~/acreline-app/design/AppIcon-1024.png`.
- Screenshots: `src/art/shots/` with `shots.json` (file, title, caption, alt, in order). They come from the app's
  opt-in screen tour (`TEST_RUNNER_SCREEN_TOUR=1 TEST_RUNNER_ACRELINE_SHOTS=<folder> xcodebuild … -only-testing:AcrelineUITests/FlowTests/testScreenTour`).
