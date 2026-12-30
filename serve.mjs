// Tiny local server: node serve.mjs, then open http://localhost:4400
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

// Only the site itself is served, so sharing it through a tunnel exposes nothing else.
const allowed = /^\/(index\.html|styles\.css|(main|scene|covers|avatar|kit|content)\.js|(assets|vendor)\/[\w\-\/]+(\.[\w\-]+)+)$/;

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/') path = '/index.html';
    if (!allowed.test(path)) throw new Error('not part of the site');
    const file = normalize(join(root, path));
    if (!file.startsWith(normalize(root + sep))) throw new Error('outside the site folder');
    const body = await readFile(file);
    const headers = { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' };
    const zip = /\.(html|js|css|svg)$/.test(file) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
    if (zip) headers['content-encoding'] = 'gzip';
    const out = zip ? await promisify(gzip)(body) : body;
    res.writeHead(200, headers);
    res.end(out);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(4400, '127.0.0.1', () => console.log('Portfolio: http://localhost:4400'));
