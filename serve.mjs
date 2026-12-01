// Shows the website on this computer at http://localhost:3000, with the same clean addresses as Vercel (see vercel.json).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const root = new URL('./site/', import.meta.url);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.xml': 'application/xml' };
const port = 3000;

createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url.replace(/^\/+/, '/'), 'http://localhost');
  const clean = pathname.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1');
  if (clean !== pathname) return res.writeHead(307, { Location: clean + search }).end();
  const file = new URL(`.${clean === '/' ? '/index.html' : extname(clean) ? clean : `${clean}.html`}`, root);
  try {
    if (!file.href.startsWith(root.href)) throw new Error('Outside the site folder');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file.pathname)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': types['.html'] }).end(await readFile(new URL('404.html', root)));
  }
}).listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port}`));
