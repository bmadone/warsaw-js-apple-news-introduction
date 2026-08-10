// Content blocks → HTML.
//
// Same job as the Apple News client's components.js, and the same rule: every
// element carries a class, never a colour or a size. The stylesheet in
// styles.js supplies those from the tokens.

const { imageURL, routeStats } = require('../../lib/content');

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const img = (o) =>
  `<img src="${imageURL(o.file)}" alt="${esc(o.alt)}" width="${o.width}" height="${o.height}" loading="lazy">`;

const figure = (inner, caption) =>
  `<figure>${inner}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;

// Blocks that are nothing but a tag and some text.
const TEXT_BLOCKS = { body: 'p', heading2: 'h2', heading3: 'h3' };

function blockToHtml(block) {
  const tag = TEXT_BLOCKS[block.type];
  if (tag) return `<${tag}>${esc(block.text)}</${tag}>`;

  switch (block.type) {
    case 'pullquote':
      return `<blockquote class="pullquote">${esc(block.text)}</blockquote>`;

    case 'quote':
      return `<blockquote class="quote">${esc(block.text)}${
        block.attribution ? `<footer class="credit">— ${esc(block.attribution)}</footer>` : ''
      }</blockquote>`;

    case 'photo':
    case 'figure':
    case 'portrait':
      return figure(img(block), block.credit ? `${block.caption} (${block.credit})` : block.caption);

    case 'gallery':
    case 'mosaic':
      return figure(`<div class="${block.type}">${block.items.map(img).join('')}</div>`, block.caption);

    case 'embedwebvideo': {
      // The browser needs the /embed/ form; Apple News takes the watch URL.
      const id = new URL(block.URL).searchParams.get('v');
      return figure(
        `<iframe width="560" height="315" src="https://www.youtube.com/embed/${esc(id)}" title="${esc(
          block.caption
        )}" allowfullscreen></iframe>`,
        block.caption
      );
    }

    case 'map':
    case 'place': {
      const label = block.type === 'map' ? 'Map' : 'Place';
      const pins = (block.items || []).map((i) => `<li>${esc(i.caption)}</li>`).join('');
      return `<div class="map"><div class="embed">${label} · ${block.latitude}, ${block.longitude} (${esc(
        block.mapType
      )})</div>${pins ? `<ul>${pins}</ul>` : ''}${
        block.caption ? `<p class="credit">${esc(block.caption)}</p>` : ''
      }</div>`;
    }

    case 'datatable':
      return figure(
        tableHtml(
          block.descriptors.map((d) => d.label),
          block.records.map((r) => block.descriptors.map((d) => r[d.key]))
        ),
        block.caption
      );

    case 'htmltable':
      // Trusted, publisher-authored markup — passed through as-is, same as ANF.
      return figure(block.html, block.caption);

    case 'aside':
      return `<aside class="card"><h3>${esc(block.title)}</h3><p>${esc(block.text)}</p></aside>`;

    case 'divider':
      return '<hr>';

    case 'spacer':
      return '<div class="spacer"></div>';

    case 'link_button':
      return `<a class="button" href="${esc(block.URL)}">${esc(block.text)}</a>`;

    case 'banner_advertisement':
      return '<div class="ad">— banner ad slot —</div>';

    case 'medium_rectangle_advertisement':
      return '<div class="ad">— medium rectangle ad slot —</div>';

    case 'article_link':
      return `<a class="card" style="display:block;text-decoration:none" href="${esc(block.URL)}">${
        block.thumbnail ? `<img src="${imageURL(block.thumbnail)}" alt="" style="margin-bottom:.6rem">` : ''
      }<h3 style="margin:0">${esc(block.headline)}</h3></a>`;

    default:
      return block.text ? `<p>${esc(block.text)}</p>` : '';
  }
}

function tableHtml(headers, rows) {
  const head = headers.map((h) => `<th>${esc(h)}</th>`).join('');
  const body = rows.map((cells) => `<tr>${cells.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
  return `<div class="table-scroll"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

// The route stats: a label/value table with no header row, on a tinted card.
function statsHtml(stats) {
  const rows = routeStats(stats)
    .map(([label, value]) => `<tr><th>${esc(label)}</th><td>${esc(value)}</td></tr>`)
    .join('');
  return `<section class="card"><h3>Route at a glance</h3><table><tbody>${rows}</tbody></table></section>`;
}

module.exports = { blockToHtml, statsHtml, esc };
