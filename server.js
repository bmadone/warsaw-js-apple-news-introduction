// Content backend: serves one JSON content model, one design-token file,
// and the images. Two independent clients (clients/apple-news, clients/web)
// each fetch from here and render the same content differently.

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 4141;
const CONTENT_DIR = path.join(__dirname, 'content');

const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };

function sendJson(res, file) {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(fs.readFileSync(path.join(CONTENT_DIR, file)));
}

const server = http.createServer((req, res) => {
  if (req.url === '/api/article') return sendJson(res, 'article.json');
  if (req.url === '/api/theme') return sendJson(res, 'theme.json');

  if (req.url.startsWith('/images/')) {
    const file = path.join(CONTENT_DIR, 'images', path.basename(req.url));
    if (fs.existsSync(file)) {
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
      return;
    }
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`Content backend listening on http://localhost:${PORT}`);
  console.log(`  GET /api/article   -> content JSON`);
  console.log(`  GET /api/theme     -> design tokens`);
  console.log(`  GET /images/:file  -> content images`);
});
