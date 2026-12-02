// Line drawings for the cards of the docs home. They are one set: each is a shape 96 high with its outline
// behind it, and both are placed here, so they can't differ. The accent colour comes from CSS classes
// (docs.css, .da), so the same SVG follows light and dark mode and needs no inline styles under the page's
// CSP: da-l is a line, da-d a thin detail. Coordinates are the shape's own, from 0 0 to its width and 96.
const HEIGHT = 96;
const BEHIND = { x: 14, y: -12 }; // where the outline behind is, in every drawing
const SPACE = { w: 360, h: 150 };

export const DOCS_ART = {
  // A terminal with a command.
  install: {
    width: 136,
    shape: "M0 0h136v96H0z",
    inside:
      '<path class="da-d" d="M0 18h136"/><circle class="da-d" cx="10" cy="9" r="2.5"/><circle class="da-d" cx="19" cy="9" r="2.5"/><circle class="da-d" cx="28" cy="9" r="2.5"/>' +
      '<path class="da-l" d="M14 34l10 8-10 8M32 50h24"/><path class="da-d" d="M14 66h84M14 80h52"/>',
  },
  // A page with lineage on it.
  report: {
    width: 128,
    shape: "M0 0h128v96H0z",
    inside:
      '<path class="da-d" d="M0 18h128"/><path class="da-d" d="M12 48h26v18H12zM90 28h26v18H90zM90 68h26v18H90z"/>' +
      '<path class="da-l" d="M38 57h14M52 48h26v18H52z"/><path class="da-d" d="M78 57h6V37h6M84 57v20h6"/>',
  },
  // A folder with several reports.
  workspace: {
    width: 128,
    shape: "M0 0h42l12 14h74v82H0z",
    inside:
      '<path class="da-d" d="M0 30h128"/><path class="da-d" d="M14 46h26v34H14zM88 46h26v34H88z"/>' +
      '<path class="da-l" d="M51 46h26v34H51zM57 58h14M57 68h8"/>',
  },
  // A funnel.
  cleanup: {
    width: 104,
    shape: "M0 0h104L66 48v36l-28 12V48z",
    inside: '<path class="da-d" d="M18 12h68M27 23h50"/><path class="da-l" d="M36 34h32M52 50v28"/>',
  },
  // A report with a chart.
  embed: {
    width: 128,
    shape: "M0 0h128v96H0z",
    inside:
      '<path class="da-d" d="M0 18h128M10 9h34"/><path class="da-d" d="M16 82h96"/>' +
      '<path class="da-l" d="M30 82V58M52 82V40M74 82V66M96 82V32"/>',
  },
  // A document with a line that went and one that came.
  diff: {
    width: 84,
    shape: "M0 0h66l18 18v78H0z",
    inside:
      '<path class="da-d" d="M66 0v18h18M14 24h36M14 44h8M30 44h38"/>' +
      '<path class="da-l" d="M14 62h8M18 58v8M30 62h38"/><path class="da-d" d="M14 80h44"/>',
  },
  // A shield with a key.
  scan: {
    width: 88,
    shape: "M44 0l44 15v34c0 24-18 38-44 47C18 87 0 73 0 49V15z",
    inside:
      '<path class="da-d" d="M44 13l32 11v25c0 18-12 28-32 35-20-7-32-17-32-35V24z"/>' +
      '<circle class="da-l" cx="44" cy="37" r="9"/><path class="da-l" d="M44 46v22M44 57h9M44 66h7"/>',
  },
  // A store with three runs in it.
  runs: {
    width: 96,
    shape: "M0 12C0 5.4 21.5 0 48 0s48 5.4 48 12v72c0 6.6-21.5 12-48 12S0 90.6 0 84z",
    inside:
      '<path class="da-d" d="M0 12c0 6.6 21.5 12 48 12s48-5.4 48-12M0 36c0 6.6 21.5 12 48 12s48-5.4 48-12M0 60c0 6.6 21.5 12 48 12s48-5.4 48-12"/>' +
      '<path class="da-l" d="M36 36h24M36 60h24M36 84h24"/>',
  },
};

/** The drawing as an SVG string: <svg class="da da-ID">. */
export function docsArt(id) {
  const art = DOCS_ART[id];
  if (!art) throw new Error(`No docs drawing "${id}"`);
  const x = (SPACE.w - art.width - BEHIND.x) / 2;
  const y = (SPACE.h - HEIGHT - BEHIND.y) / 2;
  return `<svg class="da da-${id}" viewBox="0 0 ${SPACE.w} ${SPACE.h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><g transform="translate(${x} ${y})">` +
    `<path class="da-back" transform="translate(${BEHIND.x} ${BEHIND.y})" d="${art.shape}"/>` +
    `<path class="da-cover" d="${art.shape}"/><path class="da-main" d="${art.shape}"/>${art.inside}</g></svg>`;
}
