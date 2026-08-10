// Serves the generated web client output over HTTP.
//
// Not part of the content pipeline — it exists because some embeds (YouTube
// among them) refuse to load from a `file://` origin, so opening
// output/web/index.html directly shows a player error.

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PREVIEW_PORT || 4142;
const WEB_DIR = path.join(__dirname, 'output', 'web');

http
  .createServer((req, res) => {
    const file = path.join(WEB_DIR, req.url === '/' ? 'index.html' : path.basename(req.url));
    if (!fs.existsSync(file)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not found — run the render clients first.');
    }
    const type = file.endsWith('.css') ? 'text/css' : 'text/html';
    res.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` });
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, () => {
    console.log(`Web preview on http://localhost:${PORT}`);
  });
