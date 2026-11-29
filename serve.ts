// serve.ts — tiny static server for local play-testing only.
// Serves game/ at http://localhost:8080. Node standard library only.
// Run: node serve.ts [port]   (defaults to 8080)

import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const ROOT = join(process.cwd(), 'game');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const port = Number(process.argv[2] || 8080);
createServer((req, res) => {
  try {
    const url = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
    let path = normalize(join(ROOT, url));
    if (!path.startsWith(ROOT)) { res.writeHead(403); res.end('forbidden'); return; }
    if (url.endsWith('/')) path = join(path, 'index.html');
    if (!existsSync(path)) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' });
    res.end(readFileSync(path));
  } catch (e) {
    res.writeHead(500);
    res.end(String(e));
  }
}).listen(port, () => {
  console.log(`Emberfall Duel at http://localhost:${port}/  (try ?shot=1..4)`);
});
