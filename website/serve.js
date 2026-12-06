#!/usr/bin/env node
'use strict';
/*
 * Tiny static file server for LOCAL PREVIEW only (zero dependencies).
 *
 *   node serve.js            serves ./dist on http://localhost:4000
 *   node serve.js 4100       use another port
 *   PORT=4100 node serve.js  same
 *
 * Website by CODARC - https://codarc.com.np
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'dist');
const arg = process.argv.slice(2).find((a) => /^\d+$/.test(a));
const port = parseInt(arg || process.env.PORT || '4000', 10);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
};

if (!fs.existsSync(path.join(dir, 'index.html'))) {
  console.error('\nThere is no dist/index.html yet. Run   node build.js   first, then   node serve.js\n');
  process.exit(1);
}

http.createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch (e) { rel = '/'; }
  let file = path.normalize(path.join(dir, rel));
  if (file !== dir && !file.startsWith(dir + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) {
      const nf = path.join(dir, '404.html');
      res.writeHead(404, { 'Content-Type': TYPES['.html'] });
      return res.end(fs.existsSync(nf) ? fs.readFileSync(nf) : 'Not found');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(port, () => {
  console.log(`\nPreview running:  http://localhost:${port}\n  English: http://localhost:${port}/    Nepali: http://localhost:${port}/ne/\nPress Ctrl+C to stop.\n`);
}).on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`\nPort ${port} is busy. Try another:  node serve.js ${port + 1}\n`);
  else console.error(e);
  process.exit(1);
});
