# Gondo Motors — redesigned site

Static, zero-dependency site generator (Node 18+). Source in `src/`, generated site in `dist/`.

```
npm run build     # src/ -> dist/ (109 pages)
npm run dev       # build + preview at http://localhost:8080
npm run package   # build + zip dist/ for upload to cPanel
open dist/index.html   # also works straight from disk
```

## Structure
```
build/build.mjs            orchestrator: data + templates -> dist/
scripts/
  prepare-data.mjs         cleans data/source/cars.raw.json -> src/data/cars.json
  optimize-images.mjs      resizes original photos (sips) -> src/assets/img/cars/<id>/NN.jpg + NN-thumb.jpg
  serve.mjs                tiny preview server
data/source/cars.raw.json  raw scrape of the original listings (kept for reference)
src/
  data/                    cars.json (clean), covers.json (best cover photo per car), site.json, faq.json, steps.json
  templates/
    layout.mjs             document shell (head, SEO, header, footer)
    lib.mjs                helpers (escape, price/km format, WhatsApp link)
    partials/              header, footer, vehicle-card (the Carwow-style card)
    pages/                 home, cars (catalog), car (detail), compare, content (how-to-buy, faq, contact, local, auth, 404)
  assets/
    css/main.css           design system (tokens at the top)
    js/main.js             compare, filters, gallery/lightbox, hero slider
    img/{cars,hero,brand}
  static/                  copied to the site root as-is (.htaccess for Apache / cPanel)
.cpanel.yml                cPanel Git deployment (build + copy to public_html)
dist/                      generated — deploy this folder
```

## Deploy to cPanel
The site is plain static files, so any cPanel hosting works (no Node, PHP or database needed on the server).
`dist/` already contains a ready `.htaccess` (HTTPS redirect, 404 page, compression, caching, security headers) —
its source is `src/static/.htaccess`.

**Option A — upload a zip (works everywhere)**
1. On your computer: `npm run package` → creates `gondo-motors-site.zip`.
2. cPanel → **File Manager** → open `public_html` → **Upload** the zip → right-click it → **Extract**.
3. In File Manager **Settings**, tick *Show Hidden Files* and check `.htaccess` is there.

**Option B — cPanel Git Version Control (auto-build)**
1. cPanel → **Git™ Version Control** → **Create** → clone this repository.
2. **Manage** → **Pull or Deploy** → *Update from Remote* → *Deploy HEAD Commit*.
   `.cpanel.yml` builds the site and copies `dist/` to `~/public_html`. This needs Node 18+ on the server
   (most CloudLinux hosts have it; if the deploy fails, use option A).

**Before going live** set your real domain in `src/data/site.json` → `url` (used for canonical links, the sitemap
and social previews) and rebuild. If the site lives in a sub-folder (e.g. `example.com/cars/`), also add
`"basePath": "/cars/"` there. Make sure SSL (AutoSSL / Let's Encrypt) is active for the domain, because `.htaccess`
redirects every visitor to `https://`.

## Editing
- Add/change a car: edit `data/source/cars.raw.json` (+ drop photos), run `npm run data && npm run images && npm run build`.
- Pick the cover photo: `src/data/covers.json` (id -> 1-based photo number).
- Colours / spacing / radius: CSS variables at the top of `main.css`.
- Contact details, offices, team: `src/data/site.json`.

## Notes
- Prices below TZS 1,000,000 in the source were placeholders (0, 10, 100…) and show as "Price on request".
- Contact form opens WhatsApp with the message pre-filled. Log in / sign up are UI only (no backend yet).
