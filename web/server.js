'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const zlib = require('node:zlib');

const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
};

const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.svg']);

function sendFile(req, res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'});
      res.end('Not Found');
      return;
    }

    const headers = {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400',
    };

    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    if (COMPRESSIBLE.has(ext) && acceptEncoding.includes('gzip')) {
      zlib.gzip(data, (zipErr, zipped) => {
        if (zipErr) {
          res.writeHead(200, headers);
          res.end(data);
          return;
        }
        headers['Content-Encoding'] = 'gzip';
        headers['Vary'] = 'Accept-Encoding';
        res.writeHead(200, headers);
        res.end(zipped);
      });
      return;
    }

    res.writeHead(200, headers);
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, {'Content-Type': 'text/plain; charset=utf-8'});
    res.end('Method Not Allowed');
    return;
  }

  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  if (parsedUrl.pathname === '/healthz') {
    res.writeHead(200, {'Content-Type': 'application/json; charset=utf-8'});
    res.end(JSON.stringify({ok: true}));
    return;
  }

  const safePath = path.normalize(parsedUrl.pathname).replace(/^(\.\.[/\\])+/, '');
  const requested = safePath === '/' ? 'index.html' : safePath.replace(/^[/\\]+/, '');
  const fullPath = path.resolve(PUBLIC_DIR, requested);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, {'Content-Type': 'text/plain; charset=utf-8'});
    res.end('Forbidden');
    return;
  }

  fs.stat(fullPath, (err, stats) => {
    if (!err && stats.isFile()) {
      sendFile(req, res, fullPath);
      return;
    }
    sendFile(req, res, path.join(PUBLIC_DIR, 'index.html'));
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Ready 了吗 web server listening on http://localhost:${PORT}`);
});
