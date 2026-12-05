// Express app: serves the public site and the JSON API. Exported without listening so it also runs on Vercel.
import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import connectPg from 'connect-pg-simple';
import helmet from 'helmet';
import compression from 'compression';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.mjs';
import { csrfProtect, loadUser, requireRole } from './security.mjs';
import { auth, logoutForm } from './routes/auth.mjs';
import { site, notFoundPage } from './routes/site.mjs';
import { adminVehicles } from './routes/admin-vehicles.mjs';
import { account } from './routes/account.mjs';
import { adminOrders } from './routes/admin-orders.mjs';
import { documents } from './routes/documents.mjs';
import { adminSales } from './routes/admin-sales.mjs';
import { adminManage } from './routes/admin-manage.mjs';
import { publicApi } from './routes/public.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'src/assets');
const prod = process.env.NODE_ENV === 'production';
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) throw new Error('SESSION_SECRET must be set to a long random string (see .env.example).');

export const app = express();
app.disable('x-powered-by');
// Behind a proxy (Vercel, cPanel/Passenger, nginx) the visitor's address and https flag arrive in X-Forwarded-* headers.
// TRUST_PROXY = how many proxies sit in front of the app (default 1). Too high lets visitors fake their address and dodge
// rate limits; too low breaks secure cookies. See "Deploying to cPanel" in the README for how to check it.
const hops = process.env.TRUST_PROXY;
if (prod || hops) app.set('trust proxy', hops === undefined || hops === '' ? 1 : /^\d+$/.test(hops) ? Number(hops) : hops === 'false' ? false : hops);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"], // fonts and icons are served from this site, so no third-party hosts are allowed
      fontSrc: ["'self'"],
      baseUri: ["'self'"],
      imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
      connectSrc: ["'self'", 'https://api.cloudinary.com'],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: prod ? [] : null,
    },
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  strictTransportSecurity: prod ? { maxAge: 31536000, includeSubDomains: true } : false,
}));
app.use((req, res, next) => { res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()'); next(); });

// gzip/brotli for pages, CSS and JS (images are already compressed). Vercel's CDN does this itself; other hosts need it here.
if (!process.env.VERCEL) app.use(compression({ threshold: 1024 }));

// Static assets first: no session lookup or database work for images, CSS and JS.
app.get('/assets/js/cars-data.js', (req, res, next) => site(req, res, next)); // generated from the database
app.use('/assets', express.static(assets, {
  fallthrough: false,
  setHeaders(res, file) {
    if (!prod) return;
    // Fonts and icons never change under the same name; photos rarely; CSS and JS are re-checked often so updates show quickly.
    const rel = file.slice(assets.length).replace(/\\/g, '/');
    res.set('Cache-Control', rel.startsWith('/vendor/') ? 'public, max-age=31536000, immutable' : rel.startsWith('/img/') ? 'public, max-age=2592000' : 'public, max-age=300, must-revalidate');
  },
}));

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use((req, res, next) => { req.body ??= {}; next(); }); // a request without a body is an empty form, not a crash
const PgStore = connectPg(session);
app.use(session({
  name: 'gm.sid',
  secret: process.env.SESSION_SECRET,
  // Expired sessions are deleted every 15 minutes on a long-running server; serverless instances have no timer, so
  // /api/auth/session clears them occasionally instead. disableTouch: no database write on every page view.
  store: new PgStore({ pool, tableName: 'session', pruneSessionInterval: process.env.VERCEL ? false : 900, disableTouch: true }),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: prod, maxAge: 7 * 24 * 60 * 60 * 1000 },
}));
app.use(loadUser);
app.use(csrfProtect);

app.use('/api/auth', auth);
app.post('/logout', logoutForm);

// The password-change page needs a signed-in user; everyone else goes to login.
app.get('/change-password.html', (req, res, next) => (req.user ? next() : res.redirect('/login.html')));
// Signed-in visitors skip the sign-up page. The login page stays reachable so someone can switch account
// (for example from a customer account to the admin account) without hunting for "Log out" first.
app.get('/signup.html', (req, res, next) => (req.user && !req.user.must_change_password ? res.redirect(req.user.role === 'admin' ? '/admin/' : '/account/') : next()));

/* ---------- Panels (role checked on the server for every request) ---------- */
app.use('/admin', requireRole('admin'));
app.use('/account', requireRole('user'));
app.use('/api/admin', requireRole('admin'));
app.use('/api/account', requireRole('user'));
app.use(documents);      // PDFs and downloads (before the order pages, which share the /orders/:ref prefix)
app.use(adminVehicles);
app.use(adminSales);
app.use(adminManage);
app.use(adminOrders);
app.use(account);
app.get('/admin/search', (req, res) => res.redirect(`/admin/vehicles?q=${encodeURIComponent(String(req.query.q || '').slice(0, 80))}`));

/* ---------- Public site (rendered from the database) ---------- */
app.use(publicApi);
app.use(site);

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
app.use(notFoundPage);
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') return res.status(400).json({ error: 'That request could not be read.' });
  // Missing files and malformed addresses are the visitor's mistake, not a server fault: no stack trace, no 500.
  const status = err.status || err.statusCode;
  if (status >= 400 && status < 500) return res.status(status).type('text/plain').send(status === 404 ? 'Not found' : 'Bad request');
  console.error(err);
  if (req.path.startsWith('/api/')) return res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
  res.status(500).send('Something went wrong. Please try again.');
});
