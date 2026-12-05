// cPanel "Setup Node.js App" (Phusion Passenger) startup file.
// Passenger loads this file with require(), which cannot load the ES-module server directly, so it is imported here.
// In cPanel set "Application startup file" to app.cjs. Elsewhere use `npm start`.
import('./server/index.mjs').catch((err) => { console.error(err); process.exit(1); });
