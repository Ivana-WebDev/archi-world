// A tiny static server: node tools/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.txt': 'text/plain' };
export const serve = port => new Promise(done => { const s = createServer(async (q, r) => { try { let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith(sep)) p += 'index.html'; const f = join(ROOT, p); if (!f.startsWith(ROOT)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(b); } catch { r.writeHead(404).end('Not found'); } }).listen(port, '127.0.0.1', () => done(s)); });
if (process.argv[1] === fileURLToPath(import.meta.url)) { const port = +(process.argv[2] ?? 8080); await serve(port); console.log(`Archi World is open at http://localhost:${port}`); }
