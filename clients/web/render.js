// Client 2: turns the same content model + design tokens into a static HTML
// page, split the same three ways as the Apple News client:
//   content.js  — where the content comes from
//   styles.js   — tokens → CSS custom properties + media queries
//   markup.js   — blocks → HTML
// This file is only the page shell and the file writing.

const fs = require('fs');
const path = require('path');

const { fetchContent, imageURL } = require('../../lib/content');
const { buildCss } = require('./styles');
const { blockToHtml, statsHtml, esc } = require('./markup');

const OUT_DIR = path.join(__dirname, '..', '..', 'output', 'web');

function toHtml(article) {
  const body = article.blocks.map(blockToHtml).join('\n      ');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(article.headline)}</title>
<meta name="description" content="${esc(article.excerpt)}">
<link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="hero" style="background-image:url('${imageURL(
    article.heroImage.file
  )}')" role="img" aria-label="${esc(article.heroImage.alt)}"></div>

  <article class="wrap-wide">
    <div class="wrap">
      <h1>${esc(article.headline)}</h1>
      <p class="intro">${esc(article.subheadline)}</p>
      <p class="byline">${esc(article.section)} · By ${esc(article.byline)} · ${esc(article.publishedDate)}</p>
      <p class="credit">${esc(article.photographer)}</p>
      <p class="credit">${esc(article.illustrator)}</p>
    </div>

    ${statsHtml(article.stats)}

    <div class="wrap">
      ${body}
    </div>
  </article>
</body>
</html>
`;
}

async function main() {
  const { article, theme } = await fetchContent();

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'styles.css'), buildCss(theme));
  fs.writeFileSync(path.join(OUT_DIR, 'index.html'), toHtml(article));

  console.log(`Web page written to ${OUT_DIR}/index.html + styles.css`);
  console.log(`  CSS custom properties + prefers-color-scheme + @media breakpoints`);
  console.log(`Open it locally with: open "${OUT_DIR}/index.html"`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
