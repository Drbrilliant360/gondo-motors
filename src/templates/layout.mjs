import { esc, html } from './lib.mjs';
import { header } from './partials/header.mjs';
import { footer } from './partials/footer.mjs';

// Wraps page content in the shared document shell.
export function layout({ site, title, description, path, root = '', page = '', body, head = '', ogImage, version = '', noindex = false }) {
  const fullTitle = title === site.name ? `${site.name} — ${site.tagline}` : `${title} | ${site.name}`;
  const v = version ? `?v=${version}` : '';
  const canonical = `${site.url}/${path === 'index.html' ? '' : path}`;
  return html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || site.description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description || site.description)}">
<meta property="og:image" content="${ogImage && /^https?:/.test(ogImage) ? ogImage : `${site.url}/${ogImage || 'assets/img/hero/hero-1.jpg'}`}">
<meta name="theme-color" content="#1a1a2e">
<script src="${root}assets/js/theme.js"></script>
<link rel="icon" href="${root}assets/img/brand/favicon.ico" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="${root}assets/img/brand/logo.svg">
<link rel="icon" type="image/png" sizes="32x32" href="${root}assets/img/brand/favicon-32.png">
<link rel="apple-touch-icon" href="${root}assets/img/brand/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
<link rel="stylesheet" href="${root}assets/css/main.css${v}">
${head}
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
