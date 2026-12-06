import { esc, html, jsonScript } from './lib.mjs';
import { header } from './partials/header.mjs';
import { footer } from './partials/footer.mjs';

// Wraps page content in the shared document shell.
export function layout({ site, title, description, path, root = '', page = '', body, head = '', ogImage, version = '', noindex = false }) {
  const fullTitle = title === site.name ? `${site.name} — ${site.tagline}` : `${title} | ${site.name}`;
  const v = version ? `?v=${version}` : '';
  const canonical = `${site.url}/${path === 'index.html' ? '' : path}`;
  const desc = description || site.description;
  const image = ogImage && /^https?:/.test(ogImage) ? ogImage : `${site.url}/${ogImage || 'assets/img/hero/hero-1.jpg'}`;
  // Who the business is, for search engines: shown in the knowledge panel and used to connect the social profiles.
  const business = page !== 'home' ? '' : `<script type="application/ld+json">${jsonScript([
    {
      '@context': 'https://schema.org', '@type': 'AutoDealer', '@id': `${site.url}/#business`, name: site.name, url: `${site.url}/`,
      description: site.description, logo: `${site.url}/assets/img/brand/logo-512.png`, image: `${site.url}/assets/img/brand/logo-512.png`,
      telephone: site.phoneHref || site.phone, email: site.email, priceRange: 'TZS', currenciesAccepted: 'TZS', areaServed: { '@type': 'Country', name: 'Tanzania' },
      address: (site.offices || []).map((o) => ({ '@type': 'PostalAddress', streetAddress: o.address, addressLocality: 'Dar es Salaam', addressCountry: 'TZ' }))[0],
      sameAs: (site.social || []).map((s) => s.href).filter((h) => /^https?:/.test(h)),
    },
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${site.url}/#website`, name: site.name, url: `${site.url}/`, publisher: { '@id': `${site.url}/#business` }, inLanguage: 'en' },
  ])}</script>`;
  return html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(canonical)}">\n<meta name="robots" content="index, follow, max-image-preview:large">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:alt" content="${esc(title === site.name ? site.name : title)}">
<meta property="og:locale" content="en_GB">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(fullTitle)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
<meta name="theme-color" content="#1a1a2e">
<script src="${root}assets/js/theme.js"></script>
<link rel="icon" href="${root}assets/img/brand/favicon.ico" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="${root}assets/img/brand/logo.svg">
<link rel="icon" type="image/png" sizes="32x32" href="${root}assets/img/brand/favicon-32.png">
<link rel="apple-touch-icon" href="${root}assets/img/brand/apple-touch-icon.png">
<link rel="preload" href="${root}assets/vendor/fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}assets/vendor/fonts/fonts.css">
<link rel="stylesheet" href="${root}assets/vendor/fontawesome/css/all.min.css">
<link rel="stylesheet" href="${root}assets/css/main.css${v}">
${head}
${business}
</head>
<body data-root="${root}" data-page="${page}">
<a class="sr-only skip-link" href="#main">Skip to content</a>
${header({ site, root, page })}
<main id="main">
${body}
</main>
${footer({ site, root })}
<a class="fab-whatsapp" href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>
<script src="${root}assets/js/cars-data.js${v}"></script>
<script src="${root}assets/js/main.js${v}" defer></script>
</body>
</html>`;
}
