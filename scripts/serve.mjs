// Tiny static file server for previewing dist/  ->  node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = +process.argv[2] || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain' };
createServer(async (req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (p.endsWith('/')) p += 'index.html';
  let file = join(dist, p);
  if (!extname(file) && !p.endsWith('/')) file += '.html'; // same extension-less URLs as .htaccess
  if (file !== dist && !file.startsWith(dist + sep)) { res.writeHead(403).end(); return; }
  try { if (!(await stat(file)).isFile()) throw 0; res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }); res.end(await readFile(file)); }
  catch { res.writeHead(404, { 'Content-Type': 'text/html' }); res.end(await readFile(join(dist, '404.html')).catch(() => 'Not found')); }
}).listen(port, () => console.log(`http://localhost:${port}`));
