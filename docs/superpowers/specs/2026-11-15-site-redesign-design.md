# trailsbi.com redesign: design

Status: draft for approval, 15 November 2026 (builder check done; owner decisions in section 13)
Visual system: [`DESIGN.md`](../../../DESIGN.md)
Research behind it: `D:\TrailsBI\research\reports\Power BI community pain points.md`, `D:\TrailsBI\research\reddit-and-forum-additions.md`, `D:\TrailsBI\research\quote-verification-checklist.md`
Approved mockup: `D:\TrailsBI\.superpowers\brainstorm\1411-1794769082\content\field-manual-v6.html`

## 1. Intent

The site grew one release at a time, so it reads as a feature tour. The redesign rebuilds it around the problems Power BI people describe in their own words, with the features as the answer.

Three outcomes matter:

1. **Be found.** When someone searches, or asks ChatGPT, Claude, Copilot or Perplexity, about lineage in Power BI, finding unused columns, what breaks when a field is renamed, documenting a model, or getting a model ready for Copilot, TrailsBI should be a page that gets shown or quoted.
2. **Read as the experts.** Authoritative and helpful, not a startup figuring things out. With no stars or social proof yet, authority has to come from depth, evidence, honesty about limits, and visible care over time (version, changelog, roadmap, security facts).
3. **Turn a reader into a user.** Every page leads to running `trailsbi` on their own project, or opening a sample report first.

## 2. Who it is for

From the research (section "Six personas" of the report):

| Persona | Moment of need | What they need to see |
|---|---|---|
| Inheritor of someone else's model | A change is requested and they're "scared to touch it" | Where everything is used, the model in one page, no budget or install fight |
| Developer of a shared model with many thin reports | Wants to rename or delete safely | Every visual in every report that uses a field, across workspaces |
| BI lead / CoE | Clean-up, standards, CI gates | Health checks, a page per model (`--split`), something to attach to a pull request |
| Consultant / auditor | Health check of a client estate | Offline, metadata only, a hand-over document |
| Copilot-readiness preparer | "Get the model ready for Copilot" | Structural checks Microsoft recommends, scored, with honest limits |
| Tenant admin | Least in need; already has admin APIs | Not a target for the first wave |

The common blocker is permission, not skill: no tenant admin, no write access for impact analysis, IT approval for tools, locked-down laptops, rules about sensitive data.

## 3. Goals, non-goals, anti-goals

**Goals**
- Problem-led pages for the top problems, each the best answer on the web to its question.
- Pages search engines and AI assistants can read and quote: one question per page, a direct answer near the top, sources, descriptive URLs, structured data.
- A site that is easy to extend: a new problem page or blog post is one Markdown file.
- An authoritative, quiet visual identity built on the existing brand (see `DESIGN.md`).
- Roadmap, feedback, changelog and security pages, and a proper footer.

**Non-goals (first wave)**
- Second-wave pages (section 6.2), more comparison pages, translations, a docs site for every CLI option.
- Analytics of any kind. The site stays tracker-free, like the tool.
- Changing the TrailsBI tool itself. Product follow-ups found in research are tracked separately (section 12).

**Anti-goals** (it fails even if it "works" if any of these happen)
- It looks AI-generated or templated (see the banned patterns in `DESIGN.md`).
- It overclaims: calling fields "unused" when TrailsBI can only say "not referenced in these reports", promising faster reports from deleting columns, saying descriptions fix Copilot answers, implying Microsoft endorsement.
- It quotes anyone in words that weren't checked on the live page.
- It loads third-party scripts, fonts or widgets.

## 4. Constraints

- Static output on GitHub Pages at `trailsbi.com` (keep `CNAME`; `robots.txt` and `sitemap.xml` stay, now generated).
- Self-hosted fonts only (Inter, Source Serif 4; code uses the system monospace font). No external scripts, fonts, images or embeds. The YouTube demo is a linked poster image, not an embed.
- `samples/live/*.html` are generated TrailsBI pages: copied through byte for byte, never edited.
- Existing URLs keep working: `/`, `/samples/` (and `/samples` without the slash, which the tool's README uses), `/setup/`, `/support/`, `/privacy/`, and every `samples/live/*.html`. The home page keeps `id="visual"` on the Power BI visual section, because shipped tool code links to `https://trailsbi.com/#visual`.
- The sample reports were generated with TrailsBI 1.5.2. They stay as they are in this build; regenerating them with the current release is a separate, later task. *(Builder's call.)*
- Light and dark themes: follow the system, with the existing header switch remembered under the `trailsbi-theme` key.
- Minimal JavaScript, no framework: copy buttons, the theme switch, the pip/uv switch.
- WCAG 2.2 AA: text contrast, focus states, keyboard use, reduced motion.
- Work happens in the `trailsbi.com` repo; nothing is committed or pushed until the owner asks.

## 5. Approaches considered

**Build**
- A. Keep writing each page as full HTML. No build step, but the header, footer, navigation, structured data and sitemap repeat on every page, and blog posts would be raw HTML. Fine for 6 pages; not for 30 plus a growing blog. Ruled out.
- B. A small Python build script (Jinja2 + Markdown). In the team's language, but we would own every blog feature (feeds, drafts, tags, dates, paging) ourselves.
- **C. Eleventy (chosen by the owner).** Markdown content, Nunjucks layouts (close to Jinja), plain HTML output with no client framework, blog features and sitemap already solved. Runs on Node only at build time, in GitHub Actions.

**Lead message**
- **Safe model changes (chosen).** "Change your Power BI model without breaking a report", built on the where-used question: 1,006-vote Fabric Idea, at least nine forum threads from 2018 to 2026, the deepest demand in the research, and it fits every persona.
- Copilot readiness first. Fastest-growing and no tool ranks for it, but weak first-person demand today. It becomes the second story, joined through renames ("named improperly for AI" leads to renames, which break visuals).

**Launch**
- **First wave (chosen),** then one or two pages at a time, which also gives the blog a rhythm.
- Everything at once: about 35 to 40 pages before anything ships.

**Visual direction:** "field manual" (chosen after a mockup): an expert technical reference, not a SaaS landing page. Details in `DESIGN.md`.

## 6. Site map

### 6.1 First wave

Counts: about 30 URLs. The substantial new writing is 7 problem pages, 3 blog posts, 2 comparison pages and the security page. The rest are hubs, short pages or carried over.

| URL | Page | Notes |
|---|---|---|
| `/` | Home | Section 7.1 |
| `/problems/` | Problems hub | One line and a link per problem, grouped by persona moment |
| `/power-bi-where-used/` | Where is this column or measure used? | Lead page. Figure: Workspace or Lineage view |
| `/find-unused-columns-measures-power-bi/` | Find columns and measures no report uses | Wording: "not referenced in these reports". No performance promise |
| `/power-bi-impact-analysis-rename-delete/` | What breaks if I rename or delete this field? | Includes the exact error "Something's wrong with one or more fields" as a section and FAQ |
| `/power-bi-column-level-lineage/` | Column-level lineage from data source to visual | Contrast with item-level lineage view and Purview (Azure SQL only, maintenance until 12 Nov 2027) |
| `/inherited-power-bi-model/` | Inherited a Power BI model? | Model view, DAX and M, relationship diagram, Health |
| `/document-power-bi-model/` | Document a model: every table, column and measure with its DAX | One HTML file to hand over or attach to a pull request |
| `/power-bi-copilot-readiness-check/` | Is your semantic model ready for Copilot? | Structural readiness only; explains Microsoft's descriptions matrix (section 9) |
| `/features/` | Features hub | One section per view with a link |
| `/features/lineage/` | Lineage (Map and Graph) | |
| `/features/workspace/` | Workspace lineage | Several workspaces, Scope, `--split` |
| `/features/model/` | Model view and relationship diagram | |
| `/features/reports/` | Reports view | Fields per visual, broken fields, report-level measures |
| `/features/health/` | Health | Microsoft BPA rules plus lineage checks |
| `/features/ai-readiness/` | AI Readiness | |
| `/features/power-bi-visual/` | The TrailsBI visual inside Power BI | `--embed`, Marketplace link |
| `/compare/` | Compare hub | |
| `/alternatives/measure-killer/` | TrailsBI and Measure Killer | Credits what Measure Killer does better (Service connection, Excel and paginated consumers, usage, removal scripts) |
| `/compare/power-bi-lineage-view/` | Power BI lineage view and impact analysis vs field-level lineage | Cites Microsoft's own limits |
| `/security/` | Security and trust | Section 7.6 |
| `/privacy/` | Privacy policy | Kept as its own legal page (the visual's Marketplace listing links to it); restyled |
| `/roadmap/` | Roadmap | Section 7.7 |
| `/feedback/` | Feedback | Section 7.7 |
| `/changelog/` | Changelog | Built from the tool's `CHANGELOG.md` |
| `/blog/` | Blog index, plus `/blog/feed.xml` | |
| `/blog/copilot-descriptions-semantic-model/` | Copilot doesn't read your descriptions when users ask questions: what it does read | |
| `/blog/do-unused-columns-slow-power-bi/` | Do unused columns slow Power BI down? | Engages the r/MicrosoftFabric debate honestly |
| `/blog/impact-analysis-which-visuals-break/` | Why impact analysis can't tell you which visuals will break | |
| `/samples/` | Sample reports | Restyled; live pages unchanged |
| `/setup/` | Install and setup | Existing PATH help plus `pip` and `uv`, the single-file `.pyz` |
| `/support/` | Support | Restyled |
| `/404.html` | Not found | Links to problems hub, samples, home |

### 6.2 Second wave (later, not in this build)

`/fabric-git-pbip-lineage/`, `/best-practice-analyzer-pbip/`, `/power-bi-no-admin-rights-offline/`, `/thin-report-measures-cleanup/`; comparisons with Purview, Tabular Editor BPA, Bravo and DAX Studio, Power BI Helper, PBI Doc Generator, and an all-tools matrix; more blog posts from the report's list.

### 6.3 Navigation

Header: logo, Problems, Features, Samples, Blog, Roadmap, GitHub, and a primary **Install** button (goes to `/setup/`). On narrow screens the links collapse into a menu button (no JS-free hamburger tricks needed; a `<details>` element is fine).

Footer (every page):

| Product | Problems | Compare | Resources | Trust |
|---|---|---|---|---|
| Features, Sample reports, Power BI visual, Changelog, Roadmap | the 5 top problem pages | Measure Killer, Power BI lineage view, All comparisons | Blog, Install and setup, Feedback, GitHub, YouTube, PyPI | Security, Privacy, Support, Contact |

Below the columns: "TrailsBI 1.6.0" (from data, links to the changelog), "Apache License 2.0", and the Microsoft trademark notice.

## 7. Page templates

### 7.1 Home

In order:
1. **Hero**, left: headline "Change your Power BI model without breaking a report.", a two-sentence lede, the install command with Copy and the pip/uv switch, a quiet button "Open a sample report", and a line with the current version, release date and requirements.
2. **Hero, right: the answer panel** (the one bold element; specified in `DESIGN.md`). "Where is Units YoY Status used?" with an Upstream card, the selected measure, a Downstream card and a footer line. **Its content must come from a real TrailsBI run** on Microsoft's Competitive Marketing Analysis sample, not invented names.
3. **Figure 1:** the Lineage screenshot with three numbered callouts and a caption, linking to the demo video.
4. **"Questions Power BI developers keep asking":** 5 rows. Each: the question as a link to its problem page, one line of answer, and one verified community quote with its source.
5. **"Three steps, about two minutes":** a real sequence (save as PBIP, install, run).
6. **"Built to pass a security review":** the navy band with six plain facts, linking to `/security/`.
7. **Power BI visual:** a short section with a screenshot and the Marketplace link.
8. Footer.

### 7.2 Problem page

Layout: article column plus a narrow side column (install command, on-this-page links, related pages). Sections, in order:
1. Breadcrumb, H1 as the user's question, a one-paragraph direct answer (the lede).
2. Meta line: updated date, reading time, "Applies to TrailsBI 1.6 and Power BI projects (PBIP)".
3. Figure with numbered callouts and caption.
4. "Why Power BI can't tell you" (or the problem-specific equivalent): the native limits, citing Microsoft Learn, with one verified quote.
5. "How to do it with TrailsBI": numbered steps with the exact command.
6. "What it doesn't see": a plain box with the honest limits.
7. "Questions": 3 to 6 FAQ items (`<details>`), also emitted as FAQPage structured data.
8. "Sources": numbered references; superscript citations in the text link to them.
9. Related pages (feature pages, comparisons, other problems).

Front matter fields: `title`, `question`, `description`, `slug`, `updated`, `applies_to`, `figure` (image, alt, callouts, caption), `quote` (text, source, url, date), `faq` (list), `sources` (list), `related` (list), `persona`.

### 7.3 Feature page

H1 names the view; a one-paragraph summary; a large figure with callouts; "What it shows" as short sections; the options and commands that affect it; "Answers these questions" linking back to problem pages; a link to the most relevant sample report, with one line saying which view to open (the report has no deep links, and the samples stay unchanged). *(Builder's call.)*

### 7.4 Comparison page

H1 "TrailsBI and <tool>". A plain summary of when to use which. A comparison table with sources for every claim about the other tool and a "checked on" date. "Where <tool> is stronger" stated first and fairly. "Where TrailsBI helps". FAQ. No disparaging language; prices quoted with the date checked.

### 7.5 Blog post

Article layout like a problem page, with author, published and updated dates, reading time, sources, and BlogPosting structured data. Posts link to the relevant problem pages. Each cites its sources and includes concrete numbers where the evidence has them.

**Author:** a named person (section 13), with the author section at the end of each post and problem page.

### 7.6 Security and trust

Answers, point by point, the questions an enterprise reviewer raised about a similar tool on Reddit, using facts from `trailsbi/SECURITY.md` and the release workflow:
- What it reads and never reads (metadata files; never `cache.abf` or imported data; no Service, XMLA or tenant API).
- Network: none, no telemetry; the HTML page has no external scripts, fonts or images and carries a Content-Security-Policy.
- Install: per user with pip, no admin rights; Python 3.9 or later; no third-party dependencies (standard library only), so nothing to pin.
- Releases: built in GitHub Actions from public `v*` tags and published to PyPI with trusted publishing (no stored API token). Each GitHub release ships `SHA256SUMS.txt` for the wheel, sdist and `trailsbi.pyz`, with verification commands (from `SECURITY.md`).
- What the output contains: model names, DAX, M and data source addresses, and PBIR filter and slicer values as written in the report. Treat the HTML like the project files.
- What `--embed` writes, exactly.
- Not done today, stated plainly: code signing, SBOM, build provenance attestations. (If the owner adds any of these, update the page.)
- How to report a vulnerability (GitHub security advisories).

### 7.7 Roadmap, feedback, changelog

- **Roadmap:** four groups, Now, Next, Later and Shipped, from `src/_data/roadmap.yml` (title, one line, status, link). Shipped lists the latest releases from the changelog. Each item links to a GitHub Discussion where people upvote and comment. **Needs Discussions switched on** for `trailsbi/trailsbi` (owner step).
- **Feedback:** three routes with what each is for: ideas (GitHub Discussions), bugs (GitHub Issues with the existing templates), anything private (contact@trailsbi.com). Plus what to include in a bug report (from CONTRIBUTING: a small PBIP that shows it, nothing confidential).
- **Changelog:** the tool's `CHANGELOG.md`, rendered. The build checks out `trailsbi/trailsbi` (public) **at its latest `v*` tag**, not `main`, because the changelog section is committed before the tag is pushed and `main` can show a version that isn't on PyPI yet. The current version shown in the hero and footer comes from the same file. *(Builder's call.)*
- **Picking up new releases:** the site workflow runs on pushes to `main`, on a daily schedule, and on manual dispatch. The daily run picks up a new tool release within a day without any change to the tool repo. *(Builder's call; a cross-repo trigger from the tool's release workflow can replace it later.)*

### 7.8 Carried-over pages

`/samples/`, `/setup/`, `/support/`, `/privacy/` and `/404.html` keep their content (updated where facts changed) in the new layouts.

## 8. Content rules

- Voice: plain, precise, second person, sentence case. Explain, don't sell. No exclamation marks.
- Every problem page opens with the user's question and answers it in the first paragraph.
- Quotes: only those marked OK or FIX (using the corrected wording) in `quote-verification-checklist.md`, or newly verified on the live page. Every quote shows its source and date and links to it. Snippet-only lines are never quoted.
- Claims about Microsoft products cite Microsoft Learn. Claims about other tools cite their own pages and carry a "checked on" date.
- Claims about TrailsBI are checked against the code before publishing (section 11).
- Wording: "not referenced in the reports you give it", not "unused". Unused-column pages promise clarity, smaller models and safer changes, not faster queries. Copilot pages say "structural readiness", not "Copilot will answer correctly". Never imply Microsoft endorsement; keep the trademark notice.
- Each problem page states what TrailsBI doesn't see.

## 9. Search and AI-assistant visibility

- Descriptive slugs that match the question (section 6.1).
- Unique `<title>` and meta description per page; canonical URL; Open Graph and Twitter tags; one OG image per section type.
- Structured data (JSON-LD): `SoftwareApplication` on home (name, operating system, application category, offers price 0, download URL to PyPI, software version from the changelog); `FAQPage` on problem pages; `BlogPosting` on posts; `BreadcrumbList` on everything below home; `Organization` with sameAs links (GitHub, YouTube, PyPI).
- Generated `sitemap.xml` with `lastmod` from each page's `updated` date; `robots.txt` pointing to it; RSS/Atom feed for the blog.
- `llms.txt`: cheap to add, evidence says no measurable effect; generate it from the page list.
- Internal links: every problem page links to two or more features, one comparison and two related problems; features link back to problems.
- Evidence-dense pages (cited sources, verified quotes, concrete numbers), which the research found improves citation by AI answer engines.
- Off-site work (not part of this build, listed for the owner): PyPI long description and GitHub README as landing pages, SQLBI tools directory listing, short YouTube walkthroughs per problem page, answering forum questions with disclosed affiliation.

## 10. Build and hosting

- **Eleventy 3** (exact version pinned in `package.json`, lockfile committed), Nunjucks layouts, Markdown content.
- Layout of the repo:
  ```
  trailsbi.com/
    DESIGN.md
    docs/                     design docs (not published)
    src/
      _data/                  site.json, roadmap.yml, nav.json, version from changelog
      _includes/layouts/      base, home, problem, feature, compare, post, page
      _includes/partials/     header, footer, answer-panel, figure, quote, faq, sources, cmd
      assets/                 css (tokens from DESIGN.md), fonts, js (copy, theme, pip/uv)
      img/                    screenshots, OG images
      samples/live/           copied through untouched
      problems/ features/ compare/ alternatives/ blog/   Markdown pages
      index.njk, security.md, privacy.md, roadmap.njk, feedback.md, changelog.njk, setup.md, support.md, 404.njk
      CNAME, robots.txt.njk, sitemap.xml.njk, llms.txt.njk
    eleventy.config.js
    package.json, package-lock.json
    .github/workflows/pages.yml
  ```
- **Deploy:** a GitHub Actions workflow builds on every push to `main` and deploys with `actions/upload-pages-artifact` and `actions/deploy-pages`. **Owner step:** switch Settings → Pages → Source from "Deploy from a branch" to "GitHub Actions". Until that switch, pushing would publish the repo root as-is, including `docs/`; so the switch and the first push happen together.
- **Owner step:** tick "Enforce HTTPS" (currently off).
- Images: existing screenshots reused; new ones taken from the sample reports at 2x and compressed; every image has width, height and alt text.
- Performance budget: under 150 KB of HTML, CSS and JS per page before images; fonts subset to Latin; no layout shift.

## 11. How we check it

Per page, before it counts as done:
- Builds without warnings; internal links resolve (link check in CI); HTML valid.
- Looks right at 390 px, 768 px and 1440 px, light and dark, reviewed with the UI Design Review plugin; fixes made.
- Keyboard and contrast pass (axe or Lighthouse accessibility 100, no contrast failures).
- Every quote traced to the verification checklist; every TrailsBI claim checked against the code. Already confirmed: report-level measures in thin reports are parsed (`report.py`), both `byPath` and `byConnection` model references are handled (`project.py`), the 200-character description rule exists (`ai_readiness.py`). Still to confirm before claiming: transitive DAX dependencies in "used" status, and anything the comparison pages say TrailsBI does.
- Structured data valid (Rich Results Test or schema validator).

Whole site, before the switch: the old URLs listed in section 4 return pages; `samples/live/*.html` are byte-identical to today's.

## 12. Related work outside this build

- **AI Readiness rules vs Microsoft's Copilot guidance** (separate proposed session): descriptions are not used for Copilot Q&A about the model, so the score and the Copilot page must agree.
- **Possible product follow-ups the security page will surface:** code signing, build provenance attestations, SBOM.
- **A CI story:** the Tabular Editor blog shows `pbir validate --fields` as a pipeline gate; if TrailsBI exits non-zero on broken fields (or could), that's a second-wave page.

## 13. Owner decisions

Decided on 15 November 2026:
1. **Copilot pages** (`/power-bi-copilot-readiness-check/`, `/blog/copilot-descriptions-semantic-model/`, `/features/ai-readiness/`): written now against Microsoft's guidance, and **published only once the tool's AI Readiness rules agree with them** (the "Align AI Readiness rules" session). They are built but excluded from the live site, sitemap, navigation and footer until then (an `eleventyExcludeFromCollections` / draft flag). The home question row and footer link for Copilot readiness appear with them. The rest of the first wave doesn't wait.
2. **Roadmap:** the builder drafts Now / Next / Later from the research and the changelog (for example: the AI Readiness rule changes, broken-field exit codes for CI, regenerated samples, code signing / attestations) for the owner to edit. The owner switches on GitHub Discussions for `trailsbi/trailsbi` before launch; roadmap items and the feedback page's ideas route link there.
3. **Author:** a named person, credited on blog posts and problem pages, with a short author section (name, two-line bio, photo, links) and `Person` in the BlogPosting and Article markup. The owner supplies the name, bio and photo.

Still to do by the owner, at launch:
4. Switch Settings → Pages → Source to "GitHub Actions" and tick "Enforce HTTPS" (section 10).

## 14. Left to the builder

- Exact copy for each page, within section 8 and the verified quotes.
- Which screenshot and callout positions each figure uses.
- The OG image designs, within `DESIGN.md`.
- Small layout adjustments found during review, as long as they stay within `DESIGN.md`.
