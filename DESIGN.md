# TrailsBI website design system

Direction: **the field manual.** The site reads like an expert technical reference from a respected publisher, not a SaaS landing page. Authority comes from depth, evidence and restraint: real screenshots as captioned figures, verified quotes with sources, plain facts, honest limits. One bold element per page; everything around it stays quiet.

This direction is based on the brand kit (`D:\TrailsBI\Branding`), the TrailsBI report's own visual language and an approved mockup (`field-manual-v6.html`). It was not benchmarked against a library of real sites.

Every page uses the token names below, never raw values. The tokens live in `src/assets/css/tokens.css`.

## Colour

Light is the default; dark follows the system and the header switch (`html[data-theme]`, stored as `trailsbi-theme`).
Both themes use the same colours as the report TrailsBI writes, so the site and the live samples match (a browser test checks the dark surfaces against a generated sample).

| Token | Light | Dark | Role |
|---|---|---|---|
| `--paper` | `#FFFFFF` | `#0E151E` | Page background, cards |
| `--paper-2` | `#F5F7F9` | `#141D28` | Surfaces: answer panel, command boxes, limits box, selected item |
| `--ink` | `#13203B` | `#E6ECF3` | Headings, body emphasis, primary button fill |
| `--ink-2` | `#3B4A5E` | `#C3CEDB` | Body text |
| `--muted` | `#5C6A78` | `#9AA8B8` | Meta lines, captions, labels, footer legal |
| `--line` | `#D9E0E7` | `#2B3848` | Borders and dividers |
| `--link` | `#0F7F74` | `#6FE0D5` | Links (AA on `--paper`) |
| `--teal` | `#1FA79A` | `#4FD1C5` | Focus ring, quote rule, the logo accent. Never small text on white |
| `--band` | `#13203B` | `#0A1017` | The one dark band per page (home: security facts) |
| `--on-band` / `--on-band-muted` | `#E6ECF3` / `#B3C1D1` | `#E6ECF3` / `#9AA8B8` | Text on the band; links on the band use `--mint` `#4FD1C5` |
| `--bad` | `#C62828` | `#F07474` | Errors only |

**Item-type colours**, identical to the TrailsBI report (`trailsbi/src/trailsbi/web/styles.css`), used only for entity icons and their card edges. Keep them in sync with the report when it changes.

| Token | Light | Dark | Items (report icon) |
|---|---|---|---|
| `--t-source` | `#2F6F5E` | `#5DB39B` | Data sources (`db`, `file`, `folder`, `web`, `cloud`, `script`, `manual`) |
| `--t-query` | `#6A4C93` | `#A68BD8` | Power Query queries and partitions (`query`), parameters and expressions (`parameter`) |
| `--t-table` | `#1F5FA8` | `#64A0E6` | Tables (`table`), hierarchies (`v_tree`) |
| `--t-column` | `#2F7F96` | `#5AB6D0` | Columns (`column`) |
| `--t-calc` | `#A86A12` | `#DBA34C` | Calculated columns (`calccolumn`) and calculated tables (`calctable`) |
| `--t-measure` | `#A2336E` | `#E27CB1` | Measures (`measure`); report-level measures in thin reports use the same colour with the dashed `rmeasure` icon |
| `--t-calcgroup` | `#B4532A` | `#E88D61` | Calculation groups (`calcgroup`) and calculation items (`calcitem`) |
| `--t-visual` | `#3B7A2C` | `#79BC69` | Visuals (the `v_*` icon for the visual type, e.g. `v_column`, `v_line`, `v_table`, `v_card`) |
| `--t-page` | `#46525E` | `#A3AFBB` | Pages (`page`, `allpages`); also roles, annotations and other model objects in the Model view |
| `--t-model` | `#2C5AA0` | `#7AA7E6` | Semantic models (`ws_model`) and relationships (`relationship`), in the Workspace and Model views |
| `--t-report` | `#3B7A2C` | `#7DBB6B` | Reports (`nav_report`), in the Workspace view |

`--bad` (above) marks broken references and missing fields (`missing` icon), as in the report.

Rules: no gradients, no tinted washes behind sections, no glass. Teal is for links and focus, not decoration. Text contrast at least 4.5:1 (3:1 for 24px and up).

## Typography

Two families, both self-hosted (Latin subsets, `font-display: swap`):
- **Source Serif 4** (variable, OFL): headings, the answer panel question, quotes, FAQ questions, fact titles. Weights 500 to 700, mostly 600.
- **Inter** (variable, OFL): body, UI, navigation, captions. Weights 400, 500, 600.
- Code: the system monospace stack `ui-monospace, "Cascadia Code", Consolas, monospace`. No web font, and never used outside code.

| Token | Size / line height | Family, weight | Use |
|---|---|---|---|
| `--fs-display` | `clamp(36px, 4.6vw, 58px)` / 1.06 | Serif 600 | Home H1 |
| `--fs-h1` | `clamp(34px, 4.2vw, 52px)` / 1.08 | Serif 600 | Page H1 |
| `--fs-h2` | `clamp(28px, 3vw, 38px)` / 1.15 | Serif 600 | Home section titles |
| `--fs-h2-article` | 28px / 1.2 | Serif 600 | Article section titles |
| `--fs-h3` | 21 to 23px / 1.25 | Serif 600 | Question rows, steps, cards |
| `--fs-lede` | 19 to 20px / 1.55 | Inter 400, `--ink-2` | First paragraph under an H1 |
| `--fs-body` | 17px / 1.6 | Inter 400, `--ink-2` | Body text |
| `--fs-small` | 14 to 15px / 1.5 | Inter 400, `--muted` | Meta, captions, footer, side column |

Reading width: body text at most 38em. Headings use `text-wrap: balance`, paragraphs `pretty`. Sentence case everywhere.

Avoid: accenting one word of a headline in another colour or weight; all-caps labels; small labels above headings ("eyebrows"); letter-spaced caps.

## Spacing and layout

- 4px base. Steps in use: 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 72, 80.
- Content width `--wrap: 1160px`, side padding `clamp(16px, 4vw, 40px)`.
- Section spacing: 72px between home sections (48px under 980px); 48px above article H2s.
- Everything is left-aligned. Nothing is centred except the selected item in the answer panel.
- Article pages: article column plus a 260px side column (sticky from 980px up), 64px gap; single column below 980px with the side column after the article.

## Shape and depth

| Token | Value | Use |
|---|---|---|
| `--r` | 6px | Buttons, inputs, command boxes, figures, the limits box |
| `--r-card` | 12px | Upstream/Downstream cards and other content cards |
| `--r-panel` | 16px | The answer panel frame |
| `--r-pill` | 999px | The selected item in the answer panel |
| (chips) | 5px | Entity chips |

Shadows: none at rest. Depth comes from `--paper-2` surfaces and `--line` borders. The only shadow is the 3px `--paper` halo around figure callout markers.

## Components

**Header.** 64px, bottom border `--line`. Logo (mark plus "TrailsBI"), links: Problems, Features, Samples, Blog, Roadmap (15px, `--ink-2`), GitHub, and the primary **Install** button. Below 860px the links go into a menu.

**Buttons.** Primary: `--ink` fill, `--paper` text, `--r`, 42px (36px in the header). Quiet: transparent, `--ink` text, `--line` border that turns `--ink` on hover. Focus: 2px `--teal` outline, 2px offset. Disabled: 50% opacity, no hover. Labels say what happens ("Install", "Open a sample report", "Copy"). No arrows appended to labels.

**Links.** `--link`, underlined with 3px offset; underline thickens on hover.

**Command box.** `--paper-2`, `--line` border, `--r`; the command in monospace and a "Copy" button that becomes "Copied" for 1.5s. The pip/uv switch sits inside the box where an install command appears; the choice is remembered (`trailsbi-installer`).

**Answer panel** (home hero, the one bold element):
- Frame: `--paper-2`, `--line` border, `--r-panel`, 18px padding.
- Question in Serif 600 21px; the entity name in an inline tag. Source line under it in `--fs-small`.
- **Upstream card** (heading "Upstream", note "what the measure reads"): rows "Source" and "Depends on".
- The **selected item** centred on a short vertical `--line` connector between the cards: a pill chip, 15.5px 600, bordered in its type colour.
- **Downstream card** (heading "Downstream", note "what uses the measure"): rows "Used by" and "On pages".
- Cards: `--paper`, `--line` border, `--r-card`. Row labels in `--muted` 13.5px, 96px column.
- Footer line: the counts ("4 visuals on 2 pages, 1 report") and a link to the sample.
- Content comes from a real TrailsBI run on a Microsoft sample.

**Entity chip.** `--paper` fill, `--line` border, 3px left edge in the item's type colour, 5px radius, 14px text in `--ink`. Icon 16px, the report's own SVG icon (from `trailsbi/src/trailsbi/icons.py`), stroke 2, round caps, coloured with the type token.

**Figure.** Screenshot in a `--line` border with `--r`. Numbered callout markers (26px `--ink` circles, `--paper` number, 3px `--paper` halo) placed on the image; numbered caption entries below in a 3-column grid (1 column on mobile; markers hidden under 520px, captions stay). A credit line: "Figure N. …" in `--muted`. Numbers are used because captions refer to points on the image.

**Question row** (home): two columns. Left: the question as an H3 link and one line of answer. Right: a verified quote in Serif italic 18px with a 3px `--teal` left rule and a source line in `--muted`. Rows separated by `--line`.

**Steps.** Only for real sequences. "Step 1", "Step 2", "Step 3" in `--muted` 14px above an H3. Three columns, one on mobile.

**Facts (on the band).** A definition list in three columns: title in Serif 600 19px white, text in `--on-band-muted`, a `#2C3D5E` top rule per fact.

**Article meta.** Updated date, reading time and "Applies to…" as separate items with gaps between them (no dot separators).

**Limits box** ("What it doesn't see"). `--paper-2` surface, `--r`, 22px 24px padding, H2 at 22px, a plain bullet list.

**FAQ.** `<details>` rows between `--line` rules; question in Serif 600 18px.

**Sources.** Numbered list in 14.5px; in-text citations as superscript numbers linking to them.

**Side column.** "Try it" box (command box), "On this page" links, "Related" links, headings in Inter 600 13.5px `--muted`.

**Footer.** Top border `--line`. Six columns: about (logo and one sentence), Product, Problems, Compare, Resources, Trust. Headings Inter 600 14px `--ink`; links `--ink-2`. Legal row below a `--line` rule: version (links to changelog), licence, trademark notice. Two columns on mobile with the about block full width.

## Imagery and icons

- Imagery is real TrailsBI output on Microsoft's public samples: screenshots at 2x, cropped to the point, captioned as figures. No stock photos, no illustrations, no fake browser chrome.
- Icons: only the TrailsBI report's own icon set, for entities and views. No icon tiles, no decorative icons beside headings, no emoji.
- The demo video is a linked poster image (opens YouTube), never an embed.

## Motion

None on load. Motion only answers an action: the theme switch, `<details>` opening, the copy confirmation. Respect `prefers-reduced-motion`.

## Banned patterns

These make a page read as generated and are not used anywhere:
- Eyebrow labels above headings; all-caps or letter-spaced labels.
- 01 / 02 / 03 numbering on anything that isn't a sequence.
- Gradients, glass, resting shadows, tinted section washes.
- Grids of identical icon cards.
- Emoji.
- Monospace outside code.
- Default assistant palettes (purple-blue gradients, cream with terracotta, black with acid green).
- More than two typefaces.
- One word of a headline accented in another colour or weight.
- Arrows appended to link or button text; meta strings joined with middle dots.
- Fade-and-slide entrances on scroll.
- Centred hero over a fake browser frame.
