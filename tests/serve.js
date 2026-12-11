// Serves the built site in _site/ the way GitHub Pages does, for the
// Playwright spec. It listens on a free port, so sessions in parallel
// worktrees can run `npm test` at once; playwright.config.js reads the port
// from the line it prints.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const ROOT = '_site';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf',
};

function fileFor(pathname) {
  // normalize() and the leading '/' keep a request inside _site/.
  const file = join(ROOT, normalize(`/${decodeURIComponent(pathname)}`));
  if (existsSync(file) && statSync(file).isFile()) return file;
  if (existsSync(join(file, 'index.html'))) return join(file, 'index.html');
  return null;
}

const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const file = fileFor(pathname);
  // Like GitHub Pages: a folder is served with a trailing slash, and an
  // unknown address gets the page-not-found page.
  if (file && file.endsWith('index.html') && !pathname.endsWith('/') && !pathname.endsWith('.html')) {
    response.writeHead(301, { Location: `${pathname}/` }).end();
  } else if (file) {
    response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    response.end(readFileSync(file));
  } else {
    response.writeHead(404, { 'Content-Type': TYPES['.html'] });
    response.end(readFileSync(join(ROOT, '404.html')));
  }
});

server.listen(0, 'localhost', () => {
  console.log(`Serving _site/ at http://localhost:${server.address().port}/`);
});
