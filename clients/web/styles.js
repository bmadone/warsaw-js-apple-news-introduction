// Design tokens → one stylesheet.
//
// The contrast with the Apple News client is the point of the demo: the same
// tokens become CSS custom properties, dark mode is a single
// `prefers-color-scheme` block that reassigns them, and the breakpoints are
// plain `@media` queries. ANF has none of those three mechanisms, which is why
// its style file is four times this size.

const kebab = (k) => k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

const colorVars = (theme, scheme, indent) =>
  Object.entries(theme.colors[scheme])
    .map(([k, v]) => `${indent}--color-${kebab(k)}: ${v};`)
    .join('\n');

const sizeVars = (theme, sizeKey, lhKey, indent) =>
  Object.entries(theme.scale)
    .map(([k, s]) => `${indent}--size-${k}: ${s[sizeKey]}px;\n${indent}--lh-${k}: ${s[lhKey]}px;`)
    .join('\n');

// The only part of the stylesheet that depends on the theme.
function tokens(theme) {
  const { breakpoints, fonts } = theme;

  return `  :root {
    color-scheme: light dark;

    /* colour tokens — light palette */
${colorVars(theme, 'light', '    ')}

    /* type scale */
${sizeVars(theme, 'size', 'lineHeight', '    ')}

    --font-display: ${fonts.displayWeb};
    --font-serif: ${fonts.serifWeb};
    --font-ui: ${fonts.uiWeb};
    --font-mono: ${fonts.monoWeb};

    --measure: 40rem;
    --measure-wide: 56rem;
  }

  /* Dark mode: reassign the same tokens. One block, no rules duplicated. */
  @media (prefers-color-scheme: dark) {
    :root {
${colorVars(theme, 'dark', '      ')}
    }
  }

  /* Compact breakpoint: reassign the size tokens. */
  @media (max-width: ${breakpoints.compact}px) {
    :root {
${sizeVars(theme, 'compactSize', 'compactLineHeight', '      ')}
      --measure: 100%;
      --measure-wide: 100%;
    }
  }`;
}

// Everything below consumes the tokens and never names a colour or a size
// directly — the same discipline the ANF client has to enforce by hand.
const rules = ({ breakpoints }) => `
  * { box-sizing: border-box; }

  body {
    margin: 0;
    padding: 0 1.25rem 4rem;
    background: var(--color-background);
    color: var(--color-text);
    font-family: var(--font-serif);
    font-size: var(--size-body);
    line-height: var(--lh-body);
  }

  .wrap { max-width: var(--measure); margin: 0 auto; }
  .wrap-wide { max-width: var(--measure-wide); margin: 0 auto; }

  .hero {
    max-width: none;
    margin: 0 -1.25rem 1.5rem;
    height: 52vh;
    background-size: cover;
    background-position: center;
  }
  @media (min-width: ${breakpoints.wide}px) {
    .hero { height: 40vh; border-radius: 0 0 6px 6px; }
  }

  h1, h2, h3 { font-family: var(--font-display); }
  h1 { font-size: var(--size-title); line-height: var(--lh-title); margin: 2rem 0 .5rem; }
  h2 { font-size: var(--size-heading); line-height: var(--lh-heading); margin: 2rem 0 .5rem; }
  h3 { font-size: var(--size-subheading); line-height: var(--lh-subheading); margin: 1.4rem 0 .4rem; }

  .intro {
    font-family: var(--font-ui);
    font-size: var(--size-intro);
    line-height: var(--lh-intro);
    color: var(--color-text-muted);
    margin: 0 0 .75rem;
  }
  .byline, .credit, figcaption {
    font-family: var(--font-ui);
    font-size: var(--size-caption);
    line-height: var(--lh-caption);
    color: var(--color-text-muted);
    margin: .2rem 0;
  }

  figure { margin: 1.5rem 0; }
  img { max-width: 100%; height: auto; display: block; border-radius: 4px; }
  figcaption { font-style: italic; margin: .4rem 0 0; }

  blockquote.pullquote {
    font-family: var(--font-display);
    font-size: var(--size-pullquote);
    line-height: var(--lh-pullquote);
    color: var(--color-accent);
    text-align: center;
    margin: 2rem auto;
    padding: 0 1rem;
    max-width: 30rem;
  }
  blockquote.quote {
    font-style: italic;
    font-size: var(--size-subheading);
    line-height: var(--lh-subheading);
    border-left: 3px solid var(--color-accent);
    margin: 1.5rem 0;
    padding-left: 1rem;
  }

  .card {
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    padding: 1.1rem;
    margin: 1.5rem 0;
  }
  .card h3 { margin-top: 0; color: var(--color-accent); }
  .card p { font-family: var(--font-ui); margin-bottom: 0; }

  hr { border: 0; border-top: 1px solid var(--color-rule); margin: 2rem 0; }
  .spacer { height: 2.5rem; }

  /* Mirrors the ANF tableStyle: tinted header band, hairline row rules, no
     vertical rules, and horizontal scroll instead of squeezed columns. */
  .table-scroll { overflow-x: auto; border: 1px solid var(--color-border); }
  table {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--font-ui);
    font-size: var(--size-table);
    line-height: var(--lh-table);
  }
  th, td { text-align: left; padding: .55rem .75rem; min-width: 5.5rem; white-space: nowrap; }
  th {
    color: var(--color-text-muted);
    font-weight: 600;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: .06em;
  }
  thead th { background: var(--color-surface); border-bottom: 1px solid var(--color-border); }
  tbody tr + tr td, tbody tr + tr th { border-top: 1px solid var(--color-rule); }
  .card table, .card .table-scroll { border: 0; }
  .card th { white-space: normal; }

  .button {
    display: block;
    text-align: center;
    background: var(--color-accent);
    color: var(--color-accent-text);
    font-family: var(--font-ui);
    text-decoration: none;
    padding: .8rem 1rem;
    border-radius: 8px;
    margin: 1.5rem auto;
    max-width: 20rem;
  }

  /* height:auto is load-bearing — without it the width/height attributes win
     and aspect-ratio never applies. */
  iframe { width: 100%; height: auto; aspect-ratio: 16 / 9; border: 0; border-radius: 6px; }

  .gallery { display: grid; gap: .6rem; grid-template-columns: repeat(3, 1fr); margin: 1.5rem 0; }
  .mosaic  { display: grid; gap: .6rem; grid-template-columns: repeat(4, 1fr); margin: 1.5rem 0; }
  @media (max-width: ${breakpoints.regular}px) {
    .gallery { grid-template-columns: repeat(2, 1fr); }
    .mosaic  { grid-template-columns: repeat(2, 1fr); }
  }
  @media (max-width: ${breakpoints.compact}px) {
    .gallery, .mosaic { grid-template-columns: 1fr; }
  }

  .embed, .ad {
    font-family: var(--font-mono);
    font-size: .8rem;
    color: var(--color-text-muted);
    background: var(--color-surface);
    border: 1px dashed var(--color-border);
    border-radius: 6px;
    padding: .9rem;
    margin: 1.2rem 0;
    word-break: break-all;
  }
  .ad { text-align: center; font-style: italic; }

  .map { margin: 1.5rem 0; }
  .map ul { font-family: var(--font-ui); font-size: var(--size-caption); padding-left: 1.2rem; }

  a { color: var(--color-accent); }`;

const buildCss = (theme) => `${tokens(theme)}\n${rules(theme)}`;

module.exports = { buildCss };
