# trailsbi.com redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild trailsbi.com as a problem-led Eleventy site in the "field manual" style, with the first-wave pages, search and AI-assistant plumbing, roadmap, feedback, changelog, security pages and a full footer.

**Architecture:** Eleventy 3 reads Markdown and Nunjucks from `src/` and writes plain HTML to `_site/`. Shared layouts and partials carry the header, footer, structured data and components from `DESIGN.md`; data files carry site facts, verified quotes, icons, the roadmap and the current release (read from the tool's `CHANGELOG.md`). A GitHub Actions workflow builds, tests and deploys to GitHub Pages.

**Tech Stack:** Node 24, Eleventy 3 (exact version pinned), Nunjucks, markdown-it (Eleventy's default), `node:test`, `node-html-parser`, Playwright with `@axe-core/playwright` (dev only), GitHub Actions Pages deploy.

**Spec:** `docs/superpowers/specs/2026-11-15-site-redesign-design.md` and `DESIGN.md` (repo root). Read both before any task.

## Global Constraints

- Repo: `D:\TrailsBI\trailsbi.com`. Work on branch `site-redesign`. Commit at the end of each task **only if the owner has approved committing on that branch**; otherwise leave changes staged and say so. Never push.
- Output is static HTML in `_site/`; no client framework. JavaScript only for: copy buttons, theme switch, pip/uv switch, mobile menu (a `<details>` element needs none).
- No third-party requests from any page: no external scripts, stylesheets, fonts, images, iframes. Fonts are self-hosted: Inter and Source Serif 4 (Latin subsets, `font-display: swap`). Code uses `ui-monospace, "Cascadia Code", Consolas, monospace`. JetBrains Mono is removed.
- Every colour, size, radius and font in CSS comes from the tokens in `DESIGN.md`, defined once in `src/assets/css/tokens.css`.
- `samples/live/*.html` are copied byte for byte. Never edit them.
- These URLs keep working: `/`, `/samples/`, `/samples` (no slash), `/setup/`, `/support/`, `/privacy/`, every `/samples/live/*.html`. The home page keeps an element with `id="visual"` on the Power BI visual section.
- Theme: follows the system; the header switch sets `html[data-theme]` and stores `trailsbi-theme`. The installer switch stores `trailsbi-installer`.
- Copy rules (spec section 8): sentence case, no exclamation marks, no arrows appended to links or buttons, no middle-dot meta strings, "not referenced in the reports you give it" instead of "unused", no promises of faster queries, "structural readiness" for Copilot, keep the Microsoft trademark notice in the footer.
- Quotes appear only through the `quote` shortcode from `src/_data/quotes.json`, and only entries marked `OK` or `FIX` in `D:\TrailsBI\research\quote-verification-checklist.md` (FIX uses the corrected wording).
- Drafts: pages with `draft: true` (the three Copilot pages) are not written in production builds and appear in no collection, nav, footer, sitemap, feed or `llms.txt`. `DRAFTS=1` builds them for local review.
- Banned patterns (`DESIGN.md`): no eyebrow or all-caps labels, gradients, glass, resting shadows, icon-card grids, emoji, decorative numbering, more than two typefaces.
- WCAG 2.2 AA. Per-page budget: under 150 KB HTML+CSS+JS before images.

## Review Focus

1. **Storage blocked** (private window, blocked site data): theme switch, installer switch and copy buttons work without errors; choices just aren't remembered. Test in Task 2.
2. **Clipboard unavailable or denied:** Copy selects the command text so Ctrl+C works, and the button never shows "Copied" falsely. Test in Task 2.
3. **Phone width (320 px):** no horizontal page scroll on any page; long commands scroll inside their box; tables scroll inside a wrapper. Test in Task 13 (all pages) and Task 2 (layout).
4. **Draft leak:** a Copilot page reachable or linked from production output (sitemap, nav, footer, feed, `llms.txt`, home rows, related links). Test in Task 3.
5. **System dark mode with no saved choice and JavaScript off:** the page renders in dark colours from `prefers-color-scheme` with no flash and no broken contrast. Test in Task 2.

---

## File structure

```
trailsbi.com/
  package.json, package-lock.json, eleventy.config.js, .gitignore (add _site/, node_modules/, .shots/)
  tools/
    serve.mjs            static server for _site (tests, screenshots)
    shots.mjs            Playwright screenshots at 390/768/1440, light and dark -> .shots/
    check-links.mjs      internal link and anchor checker over _site
    sync-icons.mjs       reads ../trailsbi icons.py + styles.css -> src/_data/icons.json
  tests/
    helpers.mjs          page loading and parsing over _site
    *.test.mjs           build-output tests (node --test)
    browser/*.test.mjs   Playwright tests (overflow, theme, storage, clipboard, axe)
  src/
    _data/  site.json  nav.json  footer.json  quotes.json  icons.json  answer.json  roadmap.yml  author.json  release.js
    _includes/layouts/   base.njk home.njk article.njk feature.njk compare.njk post.njk page.njk
    _includes/partials/  head.njk header.njk footer.njk jsonld.njk answer-panel.njk
    _includes/macros/    components.njk  (cmd, figure, chip, limits, faq, sources, related, author)
    assets/css/          tokens.css base.css components.css pages.css
    assets/js/           theme-init.js site.js
    assets/fonts/        Inter (existing), Source Serif 4, OFL.txt
    img/                 existing screenshots + og/
    samples/live/        moved from repo root, untouched
    (pages, see tasks)   index.njk problems/ features/ compare/ alternatives/ blog/ *.md
    CNAME robots.txt.njk sitemap.xml.njk llms.txt.njk feed.xml.njk 404.njk
  .github/workflows/pages.yml
```

---

### Task 1: Eleventy scaffold that reproduces today's site

Move the site under `src/`, build it with Eleventy unchanged, and set up the test harness. After this task `_site/` serves the current site.

**Files:**
- Create: `package.json`, `eleventy.config.js`, `tools/serve.mjs`, `tests/helpers.mjs`, `tests/scaffold.test.mjs`
- Move (git mv): `index.html`, `404.html`, `samples/`, `setup/`, `support/`, `privacy/`, `img/`, `assets/`, `favicon.svg`, `apple-touch-icon.png`, `og.jpg`, `CNAME`, `robots.txt`, `sitemap.xml` → `src/`
- Delete: `.nojekyll` (Actions deploys `_site/`, no Jekyll)
- Modify: `.gitignore`

**Interfaces:**
- Produces: `npm run build` (Eleventy, input `src`, output `_site`), `npm test` (`node --test tests/`), `tests/helpers.mjs` exporting `page(urlPath): HTMLElement` (parsed `_site` file for a URL, `index.html` for trailing-slash paths), `pages(): string[]` (all built HTML URL paths), `raw(urlPath): Buffer`.
- `eleventy.config.js` sets `markdownTemplateEngine: "njk"`, `htmlTemplateEngine: "njk"`, passthrough copies `src/samples/live`, `src/img`, `src/assets/fonts`, `src/assets/js`, `src/favicon.svg`, `src/apple-touch-icon.png`, `src/og.jpg`, `src/CNAME`; and a preprocessor that returns `false` for `data.draft` unless `process.env.DRAFTS === "1"`.

- [ ] **Step 1:** Create branch `site-redesign`. Record SHA-256 of every `samples/live/*.html` into `tests/fixtures/samples-live.sha256` (one `hash  name` per line) before moving anything.
- [ ] **Step 2: Write the failing tests** in `tests/scaffold.test.mjs`:
  - `samples live pages are byte-identical`: SHA-256 of each `_site/samples/live/*.html` equals the fixture.
  - `CNAME is trailsbi.com`: `raw("/CNAME").toString().trim() === "trailsbi.com"`.
  - `old URLs exist`: `/`, `/samples/`, `/setup/`, `/support/`, `/privacy/`, `/404.html` each resolve to a file.
  - `drafts are skipped`: a fixture page `src/_test-draft.md` with `draft: true` is absent from `_site` (delete the fixture in Task 3 once real drafts exist; move the assertion there).
- [ ] **Step 3:** Run `npm run build && npm test`. Expected: FAIL (no Eleventy yet).
- [ ] **Step 4:** Install exact versions (`npm i -D -E @11ty/eleventy@3 node-html-parser`), write `eleventy.config.js`, move files with `git mv`. Old HTML pages build as plain HTML templates.
- [ ] **Step 5:** Run `npm run build && npm test`. Expected: PASS. Open `node tools/serve.mjs` and check the home page renders as today.
- [ ] **Step 6: Commit** `build: move site to Eleventy with byte-identical samples`.

### Task 2: Tokens, base layout, header, footer, scripts

**Files:**
- Create: `src/assets/css/tokens.css`, `base.css`, `components.css`; `src/assets/js/theme-init.js`, `site.js`; `src/assets/fonts/source-serif-4-*.woff2` (from `@fontsource-variable/source-serif-4`, Latin, with its OFL); `src/_includes/layouts/base.njk`, `page.njk`; `src/_includes/partials/header.njk`, `footer.njk`; `src/_data/site.json`, `nav.json`, `footer.json`; `tools/shots.mjs`; `tests/layout.test.mjs`, `tests/css.test.mjs`, `tests/browser/layout.test.mjs`
- Delete: `src/assets/fonts/jetbrains-mono-*.woff2`; update `src/assets/fonts.css` into `base.css` `@font-face` rules

**Interfaces:**
- Produces: layout `base.njk` (blocks: `head`, `content`; reads page data `title`, `description`, `bodyClass`), `page.njk` (extends base, simple prose page). `site.json`: `{ "name": "TrailsBI", "url": "https://trailsbi.com", "github": "https://github.com/trailsbi/trailsbi", "visualRepo": "https://github.com/trailsbi/trailsbi-visual", "youtube": "https://youtube.com/@trailsbi", "pypi": "https://pypi.org/project/trailsbi/", "marketplace": "https://marketplace.microsoft.com/en-us/product/trailsbi.trailsbi", "email": "contact@trailsbi.com", "demo": "https://www.youtube.com/watch?v=HQTlUTrLqag", "discussions": "" }` (`discussions` stays empty until the owner switches Discussions on).
- `package.json` scripts added here: `test:browser` (`node --test tests/browser/`, starts `tools/serve.mjs` on a free port), `shots` (`node tools/shots.mjs <paths…>`, writes `.shots/<path>-<width>-<theme>.png` for 390, 768, 1440 in light and dark; no paths = every page). `nav.json`: Problems `/problems/`, Features `/features/`, Samples `/samples/`, Blog `/blog/`, Roadmap `/roadmap/`. `footer.json`: the five columns from spec 6.3 as `[{ heading, links: [{ text, href, draft? }] }]`; entries with `draft: true` render only when `DRAFTS=1`.
- `site.js` exposes no globals; it wires `[data-copy]` buttons (target id), `[data-pm]` installer buttons over `code[data-pip][data-uv]`, and `#themeBtn`.
- `theme-init.js` (loaded synchronously in `<head>`, external file so the CSP needs no inline script): if `localStorage["trailsbi-theme"]` is `light` or `dark`, set `document.documentElement.dataset.theme`; wrapped in try/catch.
- `tokens.css`: every token in `DESIGN.md` (colour light/dark, item-type colours incl. `--t-query --t-calc --t-calcgroup --t-model --t-report`, type scale, radii, `--wrap`). Dark values under `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {…} }` and again under `:root[data-theme="dark"]`.
- Every page `<head>` has `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; form-action 'none'">`.

- [ ] **Step 1: Write the failing tests.** `tests/layout.test.mjs`, over a page using `page.njk` (convert `/support/` here as the first user, content unchanged):
  - header has links in `nav.json` order and an `Install` link to `/setup/`;
  - footer has headings `Product, Problems, Compare, Resources, Trust`, the trademark sentence "Power BI is a trademark of Microsoft. TrailsBI is not affiliated with or endorsed by Microsoft.", and a version link to `/changelog/`;
  - the CSP meta above is present; no `<script>`, `<link>`, `<img>` or `src`/`href` attribute on the page points to another origin except plain `<a href>` links.
  `tests/css.test.mjs`, over all CSS in `_site/assets/css`:
  - no `linear-gradient`, `radial-gradient`, `backdrop-filter`, `text-transform: uppercase`, `letter-spacing` above `0.02em`;
  - every `box-shadow` is the figure-marker halo (`0 0 0 3px var(--paper)`);
  - `font-family` values are only the three stacks in Global Constraints;
  - no hex colour outside `tokens.css`.
  `tests/browser/layout.test.mjs` (Playwright against `tools/serve.mjs`):
  - **storage blocked:** with `localStorage` access throwing (init script redefining `window.localStorage` getter to throw), clicking `#themeBtn` toggles `data-theme`, clicking `[data-pm="uv"]` changes commands to `uv tool install trailsbi`, and no page error is logged;
  - **clipboard denied:** with `navigator.clipboard.writeText` rejecting, clicking Copy selects the command text (`getSelection().toString()` equals the command) and the button does not read "Copied";
  - **system dark, JS off:** with `colorScheme: "dark"` and `javaScriptEnabled: false`, computed `body` background is `rgb(14, 22, 38)`;
  - **320 px:** `document.documentElement.scrollWidth <= 320` on `/support/`.
- [ ] **Step 2:** Run `npm run build && npm test && npm run test:browser`. Expected: FAIL.
- [ ] **Step 3:** Implement the files above to `DESIGN.md` (header 64px, menu in `<details>` below 860px; footer six columns, two on mobile). Install `-D -E playwright @axe-core/playwright @fontsource-variable/source-serif-4`; copy the font files into `src/assets/fonts` (the package stays a dev dependency only for updates).
- [ ] **Step 4:** Run the tests. Expected: PASS. Run `npm run shots -- /support/` and review the six screenshots with the `ui-design-review:ui-review` skill; fix what it finds.
- [ ] **Step 5: Commit** `feat: design tokens, base layout, header and footer`.

### Task 3: Release data, head metadata, structured data, sitemap, feeds, drafts

**Files:**
- Create: `src/_data/release.js`, `src/_includes/partials/head.njk`, `jsonld.njk`, `src/sitemap.xml.njk`, `src/robots.txt.njk`, `src/llms.txt.njk`; `tests/seo.test.mjs`, `tests/release.test.mjs`
- Delete: `src/sitemap.xml`, `src/robots.txt` (now generated)

**Interfaces:**
- `release.js` default-exports `() => ({ version, date, releases: [{ version, date, body }] })`, parsing `## <version> - <YYYY-MM-DD>` headings of `${process.env.TRAILSBI_DIR ?? "../trailsbi"}/CHANGELOG.md`; `body` is the section's Markdown. Throws with a clear message if the file is missing.
- Page front matter used by `head.njk`: `title` (required), `description` (required, 50–160 chars), `updated` (YYYY-MM-DD, optional), `ogImage` (optional, default `/og.jpg`), `jsonld` (one of `home | article | post | page`), `faq` (list of `{ q, a }`), `breadcrumbs` (list of `{ name, url }`).
- `jsonld.njk` emits: `home` → `SoftwareApplication` (name, `applicationCategory: "DeveloperApplication"`, `operatingSystem: "Windows, Linux"`, `offers: { price: "0", priceCurrency: "USD" }`, `softwareVersion: release.version`, `downloadUrl: site.pypi`, `license`) and `Organization` (sameAs GitHub, YouTube, PyPI); `article` → `TechArticle` + `FAQPage` when `faq` exists; `post` → `BlogPosting` with `author` as `Person` from `author.json`; all pages but `/` → `BreadcrumbList`.
- Sitemap and `llms.txt` list every page in `collections.all` that has no `draft` and no `eleventyExcludeFromCollections`; `lastmod` from `updated`, else the file date.

- [ ] **Step 1: Write the failing tests.**
  - `release.test.mjs`: given fixture `tests/fixtures/CHANGELOG.md` (two sections, `1.6.0 - 2026-11-13` and `1.5.2 - 2026-11-12`), `release()` returns `version "1.6.0"`, `date "2026-11-13"`, two releases.
  - `seo.test.mjs` over all pages: every page has exactly one `<title>`, a meta description 50–160 chars, `<link rel="canonical">` equal to `https://trailsbi.com` + its path; titles are unique; every `<script type="application/ld+json">` parses as JSON; `/` has a `SoftwareApplication` whose `softwareVersion` equals `release().version`; `/sitemap.xml` lists every built page except `/404.html` and nothing else; `/robots.txt` names the sitemap.
  - **draft leak:** build with a fixture `draft: true` page at `/_draft-check/`; assert it is absent from `_site`, from `/sitemap.xml`, `/llms.txt`, `/blog/feed.xml` (once it exists), and that no built page contains `href="/_draft-check/"` even though `footer.json` and a related list reference it with `draft: true`. Then with `DRAFTS=1` the page exists.
- [ ] **Step 2:** Run `npm run build && npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Move the scaffold draft assertion from Task 1 into this test. OG image: every page uses `/og.jpg` for now; per-section OG images are left to the builder (spec 14) and can follow in Task 13.
- [ ] **Step 4:** Run tests. Expected: PASS.
- [ ] **Step 5: Commit** `feat: release data, metadata, structured data and sitemap`.

### Task 4: Components, icons, verified quotes

**Files:**
- Create: `tools/sync-icons.mjs`, `src/_data/icons.json` (generated, committed), `src/_data/quotes.json`, `src/_includes/macros/components.njk`, `src/assets/css/components.css` (extend); Eleventy shortcode `quote` in `eleventy.config.js`; `tests/components.test.mjs`, `tests/quotes.test.mjs`; a component gallery page `src/_dev/components.md` built only with `DRAFTS=1` (`draft: true`)

**Interfaces:**
- `icons.json`: `{ "icons": { "<name>": "<svg inner markup>" }, "colors": { "light": { "source": "#2f6f5e", … }, "dark": { … } } }` from `ICONS` in `../trailsbi/src/trailsbi/icons.py` and the type tokens in `../trailsbi/src/trailsbi/web/styles.css`. `tests/components.test.mjs` asserts the colours equal `tokens.css` `--t-*` values, so drift fails the build.
- `quotes.json`: `{ "<id>": { "text", "source", "url", "date", "status": "OK" | "FIX", "checklistRow" } }`. Ids: `fabric-3755459`, `fabric-2378540`, `fabric-1017199-ms`, `fabric-1017199-op`, `fabric-144939`, `fabric-1407683-2025`, `fabric-4272565`, `fabric-4892941`, `fabric-4298263`, `fabric-4393787`, `fabric-4900826`, `fabric-4886125`, `fabric-4257268`, `reddit-r1` … `reddit-r8`, plus any from `reddit-and-forum-additions.md` sections marked verified. Text copied exactly from the checklist's Result column (OK = verbatim as listed there; FIX = the corrected wording); rows not page-checked are not added.
- `{% quote "id" %}` renders `<blockquote>` with text and `<cite>` (source, date, link). Unknown id or status other than OK/FIX throws at build time.
- Macros in `components.njk` (Nunjucks `{% macro %}`), each matching its `DESIGN.md` component:
  - `cmd(id, pip, uv=null)` → command box; with `uv` it includes the pip/uv switch
  - `chip(kind, icon, label)` → entity chip; `kind` ∈ `source query table column calc measure calcgroup visual page model report`
  - `figure(img, alt, width, height, callouts=[{x,y,text}], caption, href=null)`
  - `limits(items)`, `faq(items)`, `sources(items=[{text,url}])`, `related(items=[{title,url,draft?}])`, `author()`
- `answer-panel.njk` partial renders from `answer.json`: `{ "measure": { "label", "icon" }, "sample": { "name", "href" }, "upstream": [{ "row": "Source" | "Depends on", "items": [{ "kind", "icon", "label" }] }], "downstream": [{ "row": "Used by" | "On pages", "items": [...] }], "summary": "4 visuals on 2 pages, 1 report" }`.

- [ ] **Step 1:** Build `answer.json` from real data: open `src/samples/live/cma.html` (or run `trailsbi` on `D:\TrailsBI\Reports\sample-competitive-marketing-analysis\competitive-marketing-analysis\project`), pick a measure that has a source, at least two dependencies, and at least two visuals on two pages (prefer `Units YoY Status` if it qualifies), and record its real upstream and downstream items with their icon names. Note in the commit message which file and measure it came from.
- [ ] **Step 2: Write the failing tests.** `components.test.mjs` over the gallery page (`DRAFTS=1` build): a `chip("measure","measure","X")` has class `c-measure` and contains the `measure` icon markup; `figure` with 3 callouts renders 3 markers and 3 caption entries and a `Figure` credit; `faq` renders `<details>` per item; answer panel renders an `Upstream` card, a centred selected chip, a `Downstream` card, in that order. `quotes.test.mjs`: every quote in `quotes.json` has status OK or FIX, an `https://` url and a date; rendering an unknown id fails the build (spawn `eleventy` on a fixture input and assert non-zero exit).
- [ ] **Step 3:** Run tests. Expected: FAIL.
- [ ] **Step 4:** Implement. Run `node tools/sync-icons.mjs` and commit its output.
- [ ] **Step 5:** Run tests. Expected: PASS. `DRAFTS=1 npm run shots -- /_dev/components/`, review with `ui-design-review:ui-review`, fix.
- [ ] **Step 6: Commit** `feat: components, report icons and verified quotes`.

### Task 5: Home page

**Files:**
- Create: `src/index.njk` (replaces moved `index.html`), `src/_includes/layouts/home.njk`, `src/assets/css/pages.css`; `tests/home.test.mjs`
- Delete: `src/index.html`

**Interfaces:** uses `base.njk`, `answer-panel.njk`, `cmd`, `figure`, `quote`, `release`, `site`.

- [ ] **Step 1: Write the failing test** `home.test.mjs` over `/`:
  - `h1` text is `Change your Power BI model without breaking a report.`;
  - the hero contains `pip install trailsbi`, the uv variant, a link to `/samples/`, and the text `Version ${release.version}`;
  - the answer panel's measure label equals `answer.json` `measure.label`;
  - the questions section links, in order, to `/power-bi-where-used/`, `/find-unused-columns-measures-power-bi/`, `/power-bi-impact-analysis-rename-delete/`, `/power-bi-column-level-lineage/` (the Copilot row only in `DRAFTS=1` builds), each with one `blockquote`;
  - a steps list with exactly three items; the security band links to `/security/`; an element with `id="visual"` links to `site.marketplace`;
  - JSON-LD has `SoftwareApplication`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement spec 7.1 with the approved mockup (`D:\TrailsBI\.superpowers\brainstorm\1411-1794769082\content\field-manual-v6.html`) as the visual reference, using tokens and macros only. Figure 1 uses `/img/hero-lineage.jpg` and links to `site.demo`.
- [ ] **Step 4:** Run tests. Expected: PASS. `npm run shots -- /`, review with `ui-design-review:ui-review` at all six captures, fix, re-shoot.
- [ ] **Step 5: Commit** `feat: new home page`.

### Task 6: Article layout and the lead problem page

**Files:**
- Create: `src/_includes/layouts/article.njk`, `src/problems/where-used.md` (permalink `/power-bi-where-used/`), `src/_data/author.json`; `tests/article.test.mjs`

**Interfaces:**
- Front matter for problem pages: `layout: article`, `title`, `question` (H1), `description`, `lede`, `updated`, `readingTime`, `appliesTo`, `figure` (`img alt width height callouts caption`), `faq`, `sources`, `related`, `persona`, `jsonld: article`, `breadcrumbs`, `tags: problem`, optional `draft`.
- `author.json`: `{ "name": "", "bio": "", "photo": "", "links": [] }`. The owner supplies it; while `name` is empty the author section is omitted and the build prints a warning (not an error).
- Article layout renders, in order: breadcrumb, H1, lede, meta (updated, reading time, applies to; separate elements), figure, body Markdown, limits box (from a `limits` front-matter list), FAQ, sources, related, author; side column with `cmd`, on-this-page (from body H2s), related.

- [ ] **Step 1: Write the failing test** `article.test.mjs` over `/power-bi-where-used/`: H1 equals `question`; section headings appear in the order `Why Power BI can't tell you`, `How to find it with TrailsBI`, `What it doesn't see`, `Questions`, `Sources`; every superscript citation `#rN` has a matching `id="rN"`; JSON-LD contains `FAQPage` with one entry per FAQ; at least two related links; the page contains `quote` ids `fabric-3755459` and `reddit-r2` output; it contains no word "unused" outside quotes.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the layout and write the page (spec 6.1 row and 7.2; figure `/img/ws-workspace.jpg`; cite Microsoft Learn impact analysis and the 1,006-vote Fabric Idea; FAQ includes the measure-feeds-a-measure question, report-level measures, no Service access needed). Check the transitive-dependency claim against `../trailsbi/src/trailsbi/graph.py` before writing it; if it isn't true, drop that FAQ item.
- [ ] **Step 4:** Run tests. Expected: PASS. Shots and `ui-review`, fix.
- [ ] **Step 5: Commit** `feat: article layout and where-used page`.

### Task 7: Remaining problem pages and the problems hub

**Files:**
- Create in `src/problems/`: `unused-columns.md` → `/find-unused-columns-measures-power-bi/`, `rename-impact.md` → `/power-bi-impact-analysis-rename-delete/`, `column-lineage.md` → `/power-bi-column-level-lineage/`, `inherited-model.md` → `/inherited-power-bi-model/`, `document-model.md` → `/document-power-bi-model/`, `copilot-readiness.md` → `/power-bi-copilot-readiness-check/` (`draft: true`), `index.njk` → `/problems/`; `tests/problems.test.mjs`

- [ ] **Step 1: Write the failing test** `problems.test.mjs`: each live page passes the same structural checks as Task 6 (shared helper `assertArticle(urlPath)` extracted into `tests/helpers.mjs`); `/power-bi-impact-analysis-rename-delete/` contains the exact text `Something's wrong with one or more fields`; `/power-bi-column-level-lineage/` mentions `Azure SQL Database` and `12 November 2027`; `/find-unused-columns-measures-power-bi/` contains `not referenced` and none of `faster`, `speed up`, `performance boost`; `/problems/` links to every live problem page and not to the draft; in a `DRAFTS=1` build the Copilot page exists and contains `structural readiness`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Write the pages per spec 6.1, 7.2 and 8. Figures from `src/img/` (`hr-lineage-home.jpg`, `rs-reports.jpg`, `ra-diagram.jpg`, `ss-health.jpg`, `cma-ai.jpg`); new screenshots only if none fits, taken from `samples/live` at 2x.
- [ ] **Step 4:** Run tests. Expected: PASS. Shots and `ui-review` for each page, fix.
- [ ] **Step 5: Commit** `feat: problem pages and hub`.

### Task 8: Feature pages

**Files:**
- Create: `src/_includes/layouts/feature.njk`; in `src/features/`: `index.njk`, `lineage.md`, `workspace.md`, `model.md`, `reports.md`, `health.md`, `ai-readiness.md` (`draft: true`), `power-bi-visual.md`; `tests/features.test.mjs`

- [ ] **Step 1: Write the failing test** `features.test.mjs`: each live feature page has an H1, a figure, an `Answers these questions` section linking to at least one live problem page, and a link to a `/samples/live/*.html` page with a sentence naming the view to open; `/features/workspace/` contains `--split`; `/features/power-bi-visual/` links to `site.marketplace` and the visual's releases; `/features/` links to every live feature page.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement spec 7.3. Facts come from the tool README and `CHANGELOG.md`.
- [ ] **Step 4:** Run. Expected: PASS. Shots and `ui-review`, fix.
- [ ] **Step 5: Commit** `feat: feature pages`.

### Task 9: Comparison pages

**Files:**
- Create: `src/_includes/layouts/compare.njk`; `src/compare/index.njk` → `/compare/`, `src/compare/lineage-view.md` → `/compare/power-bi-lineage-view/`, `src/alternatives/measure-killer.md` → `/alternatives/measure-killer/`; `tests/compare.test.mjs`

**Interfaces:** front matter adds `checkedOn` (date) and `table` (`[{ row, trailsbi, other, source }]`).

- [ ] **Step 1: Write the failing test**: each page has `Where <tool> is stronger` before `Where TrailsBI helps`; every table row about the other tool has a `source` link; the page shows `Checked on <date>`; the Measure Killer page states its price with the checked date.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement spec 7.4. Re-check Measure Killer's pricing page and Microsoft Learn's lineage and impact-analysis pages on the day of writing; record the date.
- [ ] **Step 4:** Run. Expected: PASS. Shots and `ui-review`, fix.
- [ ] **Step 5: Commit** `feat: comparison pages`.

### Task 10: Security, privacy, roadmap, feedback, changelog

**Files:**
- Create: `src/security.md`, `src/privacy.md` (from moved `privacy/index.html` content), `src/roadmap.njk`, `src/_data/roadmap.yml`, `src/feedback.md`, `src/changelog.njk`; `tests/trust.test.mjs`
- Delete: `src/privacy/index.html`

**Interfaces:** `roadmap.yml`: `now|next|later: [{ title, summary, link }]`. `link` may be empty until Discussions is on; empty links render no anchor.

- [ ] **Step 1: Write the failing test** `trust.test.mjs`:
  - `/security/` contains `SHA256SUMS.txt`, `trusted publishing`, `cache.abf`, and a "not done today" list naming code signing, SBOM and build provenance attestations, and does not claim hashes are missing;
  - `/privacy/` exists and is linked from `/security/` and the footer;
  - `/roadmap/` has headings `Now`, `Next`, `Later`, `Shipped`, and Shipped lists the three latest `release.releases` versions linking to `/changelog/#v<version with dots replaced by hyphens>`;
  - `/changelog/` has an element per release with that id;
  - `/feedback/` links to the GitHub issues page, contains `contact@trailsbi.com`, and links to Discussions or (if `site.discussions` is not set) says ideas go to GitHub Issues for now.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement spec 7.6 and 7.7. Security facts from `../trailsbi/SECURITY.md` and `.github/workflows/release.yml`. Draft `roadmap.yml` from spec section 13 item 2 and mark it in the hand-off as needing the owner's edit.
- [ ] **Step 4:** Run. Expected: PASS. Shots and `ui-review`, fix.
- [ ] **Step 5: Commit** `feat: security, privacy, roadmap, feedback and changelog pages`.

### Task 11: Blog

**Files:**
- Create: `src/_includes/layouts/post.njk`, `src/blog/index.njk`, `src/feed.xml.njk` → `/blog/feed.xml`, posts `src/blog/2026-11-impact-analysis-which-visuals-break.md` → `/blog/impact-analysis-which-visuals-break/`, `src/blog/2026-11-do-unused-columns-slow-power-bi.md` → `/blog/do-unused-columns-slow-power-bi/`, `src/blog/2026-11-copilot-descriptions-semantic-model.md` → `/blog/copilot-descriptions-semantic-model/` (`draft: true`); `tests/blog.test.mjs`
- Install: `-D -E @11ty/eleventy-plugin-rss`

- [ ] **Step 1: Write the failing test** `blog.test.mjs`: `/blog/` lists live posts newest first with dates; each post has published and updated dates, a sources list with at least three links, at least one link to a problem page, `BlogPosting` JSON-LD; `/blog/feed.xml` parses as XML and lists only live posts; the unused-columns post contains `refresh time and consumed CU was the same` only if that quote is in `quotes.json` (otherwise the post cites the thread without quoting).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement spec 7.5 and write the posts from the research report's blog section, citing sources and using concrete numbers.
- [ ] **Step 4:** Run. Expected: PASS. Shots and `ui-review`, fix.
- [ ] **Step 5: Commit** `feat: blog with first posts and feed`.

### Task 12: Carried-over pages

**Files:**
- Create: `src/samples/index.njk`, `src/setup.md` → `/setup/`, `src/support.md` → `/support/`, `src/404.njk` → `/404.html`
- Delete: `src/samples/index.html`, `src/setup/index.html`, `src/support/index.html`, `src/404.html`; `tests/carried.test.mjs`

- [ ] **Step 1: Write the failing test**: `/samples/` links to all six `samples/live/*.html` with their existing images; `/setup/` contains the PATH warning text from today's page, `pip install trailsbi`, `uv tool install trailsbi` and `trailsbi.pyz`; `/support/` links to GitHub issues and security advisories; `/404.html` links to `/`, `/problems/`, `/samples/`; no page in `_site` other than `samples/live/*` still uses the old inline `<style>` blocks.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Port content into the new layouts, updating facts that changed.
- [ ] **Step 4:** Run. Expected: PASS. Shots and `ui-review`, fix.
- [ ] **Step 5: Commit** `feat: samples, setup, support and 404 in new layouts`.

### Task 13: Whole-site checks and the deploy workflow

**Files:**
- Create: `tools/check-links.mjs`, `tests/browser/site.test.mjs`, `.github/workflows/pages.yml`

**Interfaces:** `pages.yml` triggers: `push` to `main`, `schedule` (daily, `cron: "17 5 * * *"`), `workflow_dispatch`. Jobs: checkout this repo; checkout `trailsbi/trailsbi` into `trailsbi/` with full history, then check out its newest `v*` tag (`git tag -l 'v*' --sort=-v:refname | head -1`); `npm ci`; `TRAILSBI_DIR=trailsbi npm run build`; `npm test`; `node tools/check-links.mjs`; `npx playwright install --with-deps chromium && npm run test:browser`; `actions/upload-pages-artifact` (path `_site`); `actions/deploy-pages` with `permissions: pages: write, id-token: write`.

- [ ] **Step 1: Write the failing tests.** `tests/browser/site.test.mjs`, over every page in `pages()`: at 320 px `scrollWidth <= 320`; axe finds no violations (light and dark); no request leaves the local server (Playwright request listener); every `img` has `alt`, `width`, `height`; the page's HTML plus the CSS and JS it loads total under 150 KB. `check-links.mjs` exits non-zero on any internal `href` or `#anchor` that doesn't resolve in `_site`.
- [ ] **Step 2:** Run `npm run build && npm test && node tools/check-links.mjs && npm run test:browser`. Expected: failures to fix, if any.
- [ ] **Step 3:** Fix what fails. Write `pages.yml`. Validate it with `npx --yes @action-validator/cli .github/workflows/pages.yml` (or `actionlint` if available).
- [ ] **Step 4:** Run everything again. Expected: PASS. Run `npm run shots` over all pages and do a final `ui-design-review:ui-review` pass; run the structured data on `/`, one problem page and one post through a schema validator.
- [ ] **Step 5: Commit** `ci: whole-site checks and Pages deploy workflow`.
- [ ] **Step 6:** Hand-off note to the owner listing: launch steps (Pages source to "GitHub Actions", Enforce HTTPS, switch on Discussions and fill `site.discussions`), `roadmap.yml` to edit, `author.json` to fill, and that the Copilot pages stay drafts until the AI Readiness rules session lands.
