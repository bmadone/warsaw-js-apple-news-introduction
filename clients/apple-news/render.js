// Client 1: turns the shared content model + design tokens into an Apple News
// Format document, and bundles the images next to it.
//
// The work is split three ways:
//   content.js     — where the content comes from
//   styles.js      — tokens  → componentTextStyles / componentStyles / layouts
//   components.js  — blocks  → components that reference those styles by name
// This file is only the document skeleton and the file writing.

const fs = require('fs');
const path = require('path');

const { fetchContent, fetchImage, imageFiles } = require('../../lib/content');
const { buildStyles, darkOverride } = require('./styles');
const { blockToComponents, statsComponent } = require('./components');

const OUT_DIR = path.join(__dirname, '..', '..', 'output', 'apple-news');

// ANF version floor: `conditional` on DocumentStyle needs 1.10, colorScheme
// needs 1.14.1, Condition.platform needs 1.17. 1.17 covers everything used here.
const ANF_VERSION = '1.17';

function toAnf(article, theme) {
  const { colors, grid } = theme;
  const fullWidth = { columnStart: 0, columnSpan: grid.columns };

  return {
    version: ANF_VERSION,
    identifier: article.id,
    language: 'en',
    title: article.headline,
    subtitle: article.subheadline,

    layout: { columns: grid.columns, width: grid.width, margin: grid.margin, gutter: grid.gutter },

    metadata: {
      excerpt: article.excerpt,
      thumbnailURL: `bundle://${article.heroImage.file}`,
      datePublished: `${article.publishedDate}T09:00:00+02:00`,
      authors: [article.byline],
      canonicalURL: article.canonicalURL,
      keywords: ['cycling', 'bikepacking', 'Tatra', 'Poland', 'Slovakia'],
    },

    // We hand-author a full dark palette, so switch off Apple's automatic
    // colour inversion — otherwise it runs on top of our work.
    colorScheme: { automaticDarkModeEnabled: false },

    documentStyle: {
      backgroundColor: colors.light.background,
      conditional: [darkOverride({ backgroundColor: colors.dark.background })],
    },

    components: [
      // Header section: hero image behind the title block.
      {
        role: 'section',
        layout: { ...fullWidth, ignoreDocumentMargin: true },
        // Only two scene types are legal: fading_sticky_header, parallax_scale.
        scene: { type: 'parallax_scale' },
        components: [
          {
            role: 'header',
            layout: 'headerLayout',
            style: {
              fill: {
                type: 'image',
                URL: `bundle://${article.heroImage.file}`,
                fillMode: 'cover',
                verticalAlignment: 'center',
              },
            },
          },
        ],
      },

      { role: 'title', layout: 'titleLayout', textStyle: 'titleStyle', text: article.headline },
      { role: 'intro', layout: 'introLayout', textStyle: 'introStyle', text: article.subheadline },
      {
        role: 'byline',
        layout: 'bylineLayout',
        textStyle: 'bylineStyle',
        text: `${article.section} · By ${article.byline} · ${article.publishedDate}`,
      },
      { role: 'photographer', layout: 'captionLayout', textStyle: 'captionStyle', text: article.photographer },
      { role: 'illustrator', layout: 'captionLayout', textStyle: 'captionStyle', text: article.illustrator },

      statsComponent(article.stats),

      // The body, wrapped in a chapter so Apple News can anchor to it.
      {
        role: 'chapter',
        layout: fullWidth,
        components: article.blocks.flatMap((b) => blockToComponents(b, theme)),
      },
    ],

    ...buildStyles(theme),
  };
}

function distinctRoles(components, seen = new Set()) {
  for (const c of components) {
    seen.add(c.role);
    if (c.components) distinctRoles(c.components, seen);
  }
  return [...seen].sort();
}

async function main() {
  const { article, theme } = await fetchContent();
  const anf = toAnf(article, theme);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'article.json'), JSON.stringify(anf, null, 2));

  for (const file of imageFiles(article)) {
    fs.writeFileSync(path.join(OUT_DIR, file), await fetchImage(file));
  }

  const roles = distinctRoles(anf.components);
  console.log(`Apple News Format article written to ${OUT_DIR}/article.json`);
  console.log(`  ANF version ${ANF_VERSION} · ${roles.length} distinct component roles`);
  console.log(`  roles: ${roles.join(', ')}`);
  console.log(`Open it locally with: open -a "News Preview" "${OUT_DIR}/article.json"`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
