/*
 * Serves the built site for the Playwright tests: node scripts/serve-build.mjs <port>
 *
 * Vercel's adapter has no `astro preview`, and `vite preview` answers /blog
 * with the home page. This finds a folder's index.html with or without the
 * trailing slash, as Vercel does, and gives a 404 for anything missing.
 */
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/client', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.pdf': 'application/pdf',
};
const isFile = (path) => statSync(path, { throwIfNoEntry: false })?.isFile();

createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const path = join(root, decodeURIComponent(pathname));
  const file = [path, join(path, 'index.html')].find(isFile);
  if (!file) return response.writeHead(404).end('Not found');
  response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
}).listen(Number(process.argv[2]), 'localhost');
