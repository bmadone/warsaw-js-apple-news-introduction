// Content blocks → ANF components.
//
// Every component here refers to styles and layouts *by name*; the definitions
// live in styles.js. That split is the ANF equivalent of markup vs. stylesheet,
// and it is the reason this file contains no colours and no sizes.

const { routeStats } = require('../../lib/content');
const { darkOverride } = require('./styles');

// Blocks that are nothing but a role, a layout and some text.
const TEXT_BLOCKS = {
  body: { layout: 'bodyLayout', textStyle: 'bodyStyle' },
  heading2: { layout: 'heading2Layout', textStyle: 'heading2Style' },
  heading3: { layout: 'heading3Layout', textStyle: 'heading3Style' },
  pullquote: { layout: 'pullquoteLayout', textStyle: 'pullquoteStyle' },
};

const caption = (text) => ({ role: 'caption', layout: 'captionLayout', textStyle: 'captionStyle', text });

// Apple's own examples don't set `caption` on media components — they emit a
// separate caption-role component beside them, so the text is styled and laid
// out like any other text.
const withCaption = (component, text) => (text ? [component, caption(text)] : [component]);

const dataTable = (data, { showDescriptorLabels, style }) => ({
  role: 'datatable',
  style,
  textStyle: 'tableStyle',
  showDescriptorLabels,
  dataOrientation: 'horizontal',
  data,
});

function blockToComponents(block, theme) {
  const asText = TEXT_BLOCKS[block.type];
  if (asText) return [{ role: block.type, ...asText, text: block.text }];

  switch (block.type) {
    case 'quote':
      return [
        { role: 'quote', layout: 'quoteLayout', textStyle: 'quoteStyle', text: block.text },
        ...(block.attribution ? [caption(`— ${block.attribution}`)] : []),
      ];

    case 'photo':
    case 'figure':
    case 'portrait':
      return withCaption(
        {
          role: block.type,
          layout: 'photoLayout',
          URL: `bundle://${block.file}`,
          accessibilityCaption: block.alt,
        },
        block.credit ? `${block.caption} (${block.credit})` : block.caption
      );

    case 'gallery':
    case 'mosaic':
      return withCaption(
        {
          role: block.type,
          layout: 'galleryLayout',
          items: block.items.map((it) => ({
            URL: `bundle://${it.file}`,
            caption: it.caption,
            accessibilityCaption: it.alt,
          })),
        },
        block.caption
      );

    case 'embedwebvideo':
      // Apple News takes the ordinary YouTube watch URL as-is — no rewriting
      // to /embed/ — and aspectRatio defaults to 16:9 if you leave it off.
      return [{ role: 'embedwebvideo', layout: 'mediaLayout', URL: block.URL, caption: block.caption }];

    case 'map':
    case 'place':
      // Same component apart from the pin list: `place` shows one coordinate.
      return withCaption(
        {
          role: block.type,
          layout: 'mediaLayout',
          latitude: block.latitude,
          longitude: block.longitude,
          mapType: block.mapType,
          caption: block.caption,
          ...(block.items ? { items: block.items } : {}),
        },
        block.caption
      );

    case 'datatable':
      return withCaption(
        {
          ...dataTable(
            { descriptors: block.descriptors, records: block.records },
            { showDescriptorLabels: true, style: 'tableSurfaceStyle' }
          ),
          layout: 'tableLayout',
        },
        block.caption
      );

    case 'htmltable':
      return withCaption(
        { role: 'htmltable', layout: 'tableLayout', style: 'tableSurfaceStyle', textStyle: 'tableStyle', html: block.html },
        block.caption
      );

    case 'aside':
      return [
        {
          role: 'aside',
          layout: 'asideLayout',
          style: 'surfaceStyle',
          components: [
            { role: 'heading3', textStyle: 'asideTitleStyle', text: block.title },
            { role: 'body', textStyle: 'asideBodyStyle', text: block.text },
          ],
        },
      ];

    case 'divider':
      // `stroke` is a component property, not a ComponentStyle, so this is the
      // one place a colour token has to be inlined next to the component.
      return [
        {
          role: 'divider',
          layout: 'dividerLayout',
          stroke: {
            width: 1,
            color: theme.colors.light.rule,
            conditional: [darkOverride({ color: theme.colors.dark.rule })],
          },
        },
      ];

    case 'spacer':
      return [{ role: 'spacer', layout: 'spacerLayout' }];

    case 'link_button':
      return [
        {
          role: 'link_button',
          layout: 'buttonLayout',
          style: 'accentStyle',
          textStyle: 'buttonStyle',
          text: block.text,
          URL: block.URL,
        },
      ];

    case 'banner_advertisement':
      return [{ role: 'banner_advertisement', layout: 'adLayout', bannerType: 'standard' }];

    case 'medium_rectangle_advertisement':
      return [{ role: 'medium_rectangle_advertisement', layout: 'adLayout' }];

    case 'article_link':
      return [
        {
          role: 'article_link',
          layout: 'articleLinkLayout',
          style: 'surfaceStyle',
          components: [
            ...(block.thumbnail
              ? [{ role: 'article_thumbnail', URL: `bundle://${block.thumbnail}`, fillMode: 'cover', aspectRatio: 1.5 }]
              : []),
            { role: 'article_title', textStyle: 'heading3Style', text: block.headline },
          ],
        },
      ];

    default:
      // ANF has no catch-all role; unknown blocks degrade to body text.
      return [{ role: 'body', layout: 'bodyLayout', textStyle: 'bodyStyle', text: block.text || '' }];
  }
}

// The route stats become a real datatable inside a bordered container.
function statsComponent(stats) {
  return {
    role: 'container',
    layout: 'statsLayout',
    style: 'surfaceStyle',
    components: [
      { role: 'heading3', textStyle: 'asideTitleStyle', text: 'Route at a glance' },
      dataTable(
        {
          descriptors: [
            { key: 'field', label: 'Field', dataType: 'string' },
            { key: 'value', label: 'Value', dataType: 'string' },
          ],
          records: routeStats(stats).map(([field, value]) => ({ field, value })),
        },
        { showDescriptorLabels: false, style: 'tableCardStyle' }
      ),
    ],
  };
}

module.exports = { blockToComponents, statsComponent };
