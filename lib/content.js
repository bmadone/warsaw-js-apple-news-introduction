// The content backend, as seen by a client.
//
// Both renderers talk to the same endpoints, so neither of them contains any
// transport code: they ask for `article` and `theme` and get plain objects.

const http = require('http');

const HOST = process.env.CONTENT_HOST || 'http://localhost:4141';

function get(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks)));
        res.on('error', reject);
      })
      .on('error', reject);
  });
}

// One content model + one set of design tokens — the two inputs every client
// gets. What each client does with them is the whole point of the demo.
async function fetchContent() {
  const [article, theme] = await Promise.all([
    get(`${HOST}/api/article`).then((b) => JSON.parse(b)),
    get(`${HOST}/api/theme`).then((b) => JSON.parse(b)),
  ]);
  return { article, theme };
}

const imageURL = (file) => `${HOST}/images/${file}`;
const fetchImage = (file) => get(imageURL(file));

// Every image the content model references, in one flat list. Apple News
// bundles its assets; the web client just links to them.
function imageFiles(article) {
  const files = new Set([article.heroImage.file]);
  for (const b of article.blocks) {
    for (const f of [b.file, b.imageFile, b.thumbnail]) if (f) files.add(f);
    for (const it of b.items || []) if (it.file) files.add(it.file);
  }
  return [...files];
}

// The `stats` bag is a set of typed fields; both clients render it as the same
// ordered label/value list, so the order and the units live here rather than
// being spelled out twice.
function routeStats(stats) {
  return [
    ['Region', stats.region],
    ['Bike type', stats.bikeType],
    ['Duration', stats.duration],
    ['Moving time', stats.movingTime],
    ['Distance', `${stats.distanceKm} km`],
    ['Difficulty', stats.difficulty],
    ['Elevation gain', `${stats.elevationM} m`],
    ['Route kind', stats.routeKind],
    ['Loop', stats.loop ? 'Yes' : 'No'],
    ['Surface', stats.surface],
  ];
}

module.exports = { HOST, fetchContent, fetchImage, imageURL, imageFiles, routeStats };
