// Static site generator: src/ -> dist/   (zero dependencies, Node 18+)
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { layout } from '../src/templates/layout.mjs';
import { home } from '../src/templates/pages/home.mjs';
import { carsPage } from '../src/templates/pages/cars.mjs';
import { carPage } from '../src/templates/pages/car.mjs';
import { comparePage } from '../src/templates/pages/compare.mjs';
import { howToBuy, faqPage, contactPage, localPage, authPage, notFound } from '../src/templates/pages/content.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(root, 'src/data', p), 'utf8'));
const site = read('site.json'), cars = read('cars.json'), faq = read('faq.json'), steps = read('steps.json');
const dist = join(root, 'dist');

// Where the site is served from: "/" for a domain root, "/shop/" for a sub-folder. Used by the 404 page.
site.url = site.url.replace(/\/+$/, '');
site.basePath = `/${(site.basePath || '').replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');

const count = (key) => Object.entries(cars.reduce((m, c) => ((m[c[key]] = (m[c[key]] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);
const makes = count('make'), bodies = count('body');
const ctx = { site, cars, faq, steps, makes, bodies };

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(root, 'src/assets'), join(dist, 'assets'), { recursive: true });

// Files served from the site root as-is (.htaccess for Apache / cPanel, verification files, ...)
const staticDir = join(root, 'src/static');
if (existsSync(staticDir)) cpSync(staticDir, dist, { recursive: true });
const htaccess = join(dist, '.htaccess');
if (existsSync(htaccess)) writeFileSync(htaccess, readFileSync(htaccess, 'utf8').replace('ErrorDocument 404 /404.html', `ErrorDocument 404 ${site.basePath}404.html`));

// Compact dataset for the client (compare + filters). Works on file:// too, unlike fetch().
const clientCars = cars.map((c) => ({ id: c.id, slug: c.slug, name: c.name, make: c.make, year: c.year, mileage: c.mileage, price: c.priceTzs, usd: c.priceUsd, body: c.body, colour: c.colour, hex: c.colourHex, chassis: c.chassis, auction: c.auction, status: c.status, cover: c.cover }));
writeFileSync(join(dist, 'assets/js/cars-data.js'), `window.GONDO=${JSON.stringify({ cars: clientCars })};`);

// Cache-busting: CSS/JS links carry ?v=<content hash>, so browsers can cache them for long yet pick up every new build.
const hash = createHash('sha1');
for (const f of ['assets/css/main.css', 'assets/js/main.js', 'assets/js/cars-data.js']) hash.update(readFileSync(join(dist, f)));
const version = hash.digest('hex').slice(0, 10);

const pages = [home(ctx), carsPage(ctx), comparePage(), howToBuy(ctx), faqPage(ctx), contactPage(ctx), localPage(ctx), authPage('login'), authPage('signup'), notFound(ctx), ...cars.map((car) => carPage({ site, car, cars }))];
for (const p of pages) {
  const out = join(dist, p.path);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, layout({ site, version, ...p, body: p.body }));
}

const urls = pages.filter((p) => p.path !== '404.html' && !/^(login|signup)/.test(p.path)).map((p) => `  <url><loc>${site.url}/${p.path === 'index.html' ? '' : p.path}</loc></url>`).join('\n');
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
console.log(`Built ${pages.length} pages -> dist/`);
