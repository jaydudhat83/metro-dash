import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8'
};

const COMPRESSIBLE = new Set([
  '.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg', '.txt'
]);

const memCache = new Map();

function loadAsset(absPath) {
  const cached = memCache.get(absPath);
  if (cached) return cached;
  try {
    const stat = fs.statSync(absPath);
    if (!stat.isFile()) return null;
    const raw = fs.readFileSync(absPath);
    const ext = path.extname(absPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const gzip = COMPRESSIBLE.has(ext) && raw.length > 512 ? zlib.gzipSync(raw, { level: 6 }) : null;
    const entry = { raw, gzip, mime, ext, etag: `W/"${stat.size}-${Math.floor(stat.mtimeMs)}"` };
    if (raw.length < 4 * 1024 * 1024) {
      memCache.set(absPath, entry);
    }
    return entry;
  } catch {
    return null;
  }
}

function sendEntry(req, res, entry, cacheControl) {
  res.setHeader('Content-Type', entry.mime);
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('ETag', entry.etag);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (req.headers['if-none-match'] === entry.etag) {
    res.writeHead(304);
    res.end();
    return;
  }

  const acceptEnc = String(req.headers['accept-encoding'] || '');
  if (entry.gzip && acceptEnc.includes('gzip')) {
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    res.writeHead(200);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(entry.gzip);
    return;
  }

  res.writeHead(200);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(entry.raw);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  let pathname = decodeURIComponent(reqUrl.pathname);

  if (pathname === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('{"status":"ok"}');
    return;
  }

  if (pathname.includes('\0')) {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  if (pathname === '/') pathname = '/index.html';

  const normalized = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
  const candidate = path.join(DIST_DIR, normalized);

  if (!candidate.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  let entry = loadAsset(candidate);
  if (!entry && !path.extname(pathname)) {
    entry = loadAsset(path.join(DIST_DIR, 'index.html'));
  }

  if (!entry) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  let cacheControl = 'public, max-age=3600';
  if (pathname === '/index.html' || pathname === '/sw.js' || !path.extname(pathname)) {
    cacheControl = 'no-cache, must-revalidate';
  } else if (pathname.startsWith('/assets/')) {
    cacheControl = 'public, max-age=31536000, immutable';
  } else if (pathname.startsWith('/icons/')) {
    cacheControl = 'public, max-age=604800';
  }

  sendEntry(req, res, entry, cacheControl);
});

server.listen(PORT, HOST, () => {
  console.log(`Metro Dash listening on http://localhost:${PORT}`);
});
