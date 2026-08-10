// Design tokens → the three ANF style dictionaries.
//
// This file exists because of the two things ANF does *not* have:
//
//  1. No variables. Tokens can't be referenced from the document, so they are
//     expanded here into named componentTextStyles / componentStyles, each
//     carrying a `conditional` dark-mode override. That is ANF's answer to CSS
//     custom properties.
//
//  2. No media queries. Responsive behaviour comes from the column grid plus
//     `conditional` blocks keyed on maxViewportWidth / minViewportWidth.
//
// Nothing here knows anything about the article — only about the theme.

// --- Conditional helpers ---------------------------------------------------

const darkOverride = (props) => ({ ...props, conditions: [{ preferredColorScheme: 'dark' }] });

const compactOverride = (props, breakpoints) => ({
  ...props,
  conditions: [{ maxViewportWidth: breakpoints.compact }],
});

// --- Text styles -----------------------------------------------------------

// One componentTextStyle with a dark-mode colour variant and a compact-viewport
// size variant. The two overrides touch disjoint properties, so it doesn't
// matter which one Apple News applies first.
//
// There is deliberately no `fontName` anywhere: the article inherits the News
// app's default typeface, and hierarchy comes from weight, style and size.
function textStyle(theme, { step, color = 'text', weight, italic, extra = {} }) {
  const { colors, scale, breakpoints } = theme;
  const s = scale[step];

  return {
    fontSize: s.size,
    lineHeight: s.lineHeight,
    textColor: colors.light[color],
    ...(weight ? { fontWeight: weight } : {}),
    ...(italic ? { fontStyle: 'italic' } : {}),
    ...extra,
    conditional: [
      darkOverride({ textColor: colors.dark[color] }),
      compactOverride({ fontSize: s.compactSize, lineHeight: s.compactLineHeight }, breakpoints),
    ],
  };
}

function buildTextStyles(theme) {
  const { colors } = theme;
  const style = (opts) => textStyle(theme, opts);

  return {
    // ANF requires a style literally named `default`. Everything else inherits
    // any property it doesn't set — the only cascade ANF has.
    default: {
      fontSize: theme.scale.body.size,
      lineHeight: theme.scale.body.lineHeight,
      textColor: colors.light.text,
      linkStyle: { textColor: colors.light.accent },
      conditional: [
        darkOverride({
          textColor: colors.dark.text,
          linkStyle: { textColor: colors.dark.accent },
        }),
      ],
    },

    titleStyle: style({ step: 'title', weight: 700 }),
    introStyle: style({ step: 'intro', color: 'textMuted' }),
    bylineStyle: style({ step: 'caption', color: 'textMuted' }),
    heading2Style: style({ step: 'heading', weight: 700 }),
    heading3Style: style({ step: 'subheading', weight: 600 }),
    bodyStyle: style({ step: 'body' }),
    captionStyle: style({ step: 'caption', color: 'textMuted', italic: true }),
    pullquoteStyle: style({ step: 'pullquote', color: 'accent', weight: 700, extra: { textAlignment: 'center' } }),
    quoteStyle: style({ step: 'subheading', italic: true }),
    asideTitleStyle: style({ step: 'subheading', color: 'accent', weight: 600 }),
    asideBodyStyle: style({ step: 'body' }),
    buttonStyle: style({ step: 'body', color: 'accentText', weight: 600, extra: { textAlignment: 'center' } }),
    tableStyle: style({ step: 'table' }),
  };
}

// --- Component styles (backgrounds, borders, tables) -----------------------

function buildComponentStyles(theme) {
  const { colors } = theme;

  // A background/border pair expressed once and mirrored into dark mode.
  const filled = (key) => ({
    backgroundColor: colors.light[key],
    conditional: [darkOverride({ backgroundColor: colors.dark[key] })],
  });

  return {
    surfaceStyle: {
      backgroundColor: colors.light.surface,
      border: border(colors.light),
      conditional: [darkOverride({ backgroundColor: colors.dark.surface, border: border(colors.dark) })],
    },
    accentStyle: filled('accent'),
    adSlotStyle: filled('surface'),

    // Tables get their own style vocabulary in ANF — `tableStyle` on a
    // ComponentStyle, with separate rules for header vs. body cells, rows and
    // columns. Without it the cells have no padding at all.
    tableSurfaceStyle: tableComponentStyle(theme, { surface: 'background' }),

    // Same treatment on the tinted "at a glance" card: no outer border, so it
    // doesn't read as a box inside a box.
    tableCardStyle: tableComponentStyle(theme, { surface: 'surface', bordered: false }),
  };
}

const border = (c) => ({ all: { width: 1, color: c.border }, top: true, bottom: true, left: true, right: true });

function tableComponentStyle(theme, { surface, bordered = true }) {
  const padding = { top: 9, bottom: 9, left: 12, right: 12 };

  const forScheme = (c) => ({
    backgroundColor: c[surface],
    ...(bordered ? { border: border(c) } : {}),
    tableStyle: {
      // Tinted header band, with a heavier rule under it than between rows.
      headerRows: { backgroundColor: c.surface, divider: { width: 1, color: c.border } },
      headerCells: {
        padding,
        verticalAlignment: 'center',
        horizontalAlignment: 'left',
        textStyle: { fontWeight: 600, textColor: c.textMuted, fontSize: 12, textTransform: 'uppercase', tracking: 0.06 },
      },
      // Hairlines between rows only — vertical rules make a small table look
      // like a spreadsheet.
      rows: { divider: { width: 1, color: c.rule } },
      cells: { padding, verticalAlignment: 'center', horizontalAlignment: 'left', textStyle: { textColor: c.text } },
      // Stops columns collapsing to their longest word when the table has to
      // scroll sideways on a phone.
      columns: { minimumWidth: 88 },
    },
  });

  return { ...forScheme(theme.colors.light), conditional: [darkOverride(forScheme(theme.colors.dark))] };
}

// --- Layouts (the responsive half) -----------------------------------------
// `columnStart` and `columnSpan` are codependent in ANF: setting only one is a
// no-op, so every conditional override below restates both.

function buildLayouts(theme) {
  const { grid, breakpoints } = theme;

  const full = { columnStart: 0, columnSpan: grid.columns };
  const body = { columnStart: grid.bodyColumnStart, columnSpan: grid.bodyColumnSpan };
  const wide = { columnStart: grid.wideColumnStart, columnSpan: grid.wideColumnSpan };

  // Any inset measure collapses to the full width on a compact viewport.
  const goFullWidthWhenCompact = [{ ...full, conditions: [{ maxViewportWidth: breakpoints.compact }] }];
  const inset = (measure, extra) => ({ ...measure, ...extra, conditional: goFullWidthWhenCompact });

  const pad = (n) => ({ top: n, bottom: n, left: n, right: n });

  return {
    titleLayout: inset(body, { margin: { top: 40, bottom: 8 } }),
    introLayout: inset(body, { margin: { bottom: 12 } }),
    bylineLayout: inset(body, { margin: { bottom: 24 } }),
    bodyLayout: inset(body, { margin: { top: 8, bottom: 8 } }),
    heading2Layout: inset(body, { margin: { top: 32, bottom: 8 } }),
    heading3Layout: inset(body, { margin: { top: 22, bottom: 6 } }),
    captionLayout: inset(body, { margin: { top: 6, bottom: 20 } }),
    quoteLayout: inset(body, { margin: { top: 20, bottom: 20 } }),
    dividerLayout: inset(body, { margin: { top: 24, bottom: 24 } }),

    galleryLayout: inset(wide, { margin: { top: 16, bottom: 8 } }),
    mediaLayout: inset(wide, { margin: { top: 16, bottom: 8 } }),
    tableLayout: inset(wide, { margin: { top: 16, bottom: 16 } }),
    statsLayout: inset(wide, { margin: { top: 16, bottom: 16 }, padding: pad(16) }),
    articleLinkLayout: inset(body, { margin: { top: 20, bottom: 20 }, padding: pad(14) }),
    pullquoteLayout: inset({ columnStart: 5, columnSpan: 10 }, { margin: { top: 28, bottom: 28 } }),
    buttonLayout: inset({ columnStart: 7, columnSpan: 6 }, { margin: { top: 16, bottom: 16 }, padding: { top: 12, bottom: 12, left: 16, right: 16 } }),

    // The hero goes edge-to-edge on phones but stays inside the viewport
    // padding on a Mac, so it doesn't become absurdly tall.
    headerLayout: {
      ...full,
      ignoreViewportPadding: true,
      minimumHeight: '52vh',
      conditional: [
        { ...full, ignoreViewportPadding: false, minimumHeight: '40vh', conditions: [{ minViewportWidth: breakpoints.wide }] },
      ],
    },

    // Photos: inset on wide screens, full-bleed on narrow ones.
    photoLayout: {
      ...wide,
      margin: { top: 16 },
      conditional: [
        { ...full, ignoreViewportPadding: true, margin: { top: 12 }, conditions: [{ maxViewportWidth: breakpoints.compact }] },
      ],
    },

    asideLayout: {
      ...body,
      margin: { top: 24, bottom: 24 },
      padding: pad(18),
      conditional: [{ ...full, padding: pad(14), conditions: [{ maxViewportWidth: breakpoints.compact }] }],
    },

    spacerLayout: { ...full, minimumHeight: 40 },
    adLayout: { ...full, margin: { top: 24, bottom: 24 } },
  };
}

// The three dictionaries an ANF document carries, built from the theme alone.
function buildStyles(theme) {
  return {
    componentTextStyles: buildTextStyles(theme),
    componentStyles: buildComponentStyles(theme),
    componentLayouts: buildLayouts(theme),
  };
}

module.exports = { buildStyles, darkOverride };
