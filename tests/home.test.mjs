import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page, draftsSite } from "./helpers.mjs";

const answer = JSON.parse(readFileSync(new URL("../src/_data/answer.json", import.meta.url), "utf8"));
const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
import release from "../src/_data/release.js";
const version = release().version;
const home = () => page("/");

test("headline", () => {
  assert.equal(home().querySelector("h1").text.replace(/\u00a0|&nbsp;/g, " ").trim(), "End-to-end Data Lineage, Model Health & AI Readiness for Power BI");
  assert.match(home().querySelector("h1").innerHTML, /Power(&nbsp;|\u00a0)BI/, "Power BI stays on one line");
  assert.equal(home().querySelector("title").text.trim(), "TrailsBI: end-to-end data lineage, model health and AI readiness for Power BI");
});

test("hero lede: one paragraph, what TrailsBI maps and where it runs", () => {
  assert.deepEqual(home().querySelectorAll(".hero .lede").map((p) => p.text.trim()), [
    "One report that maps every source, table, column, measure, visual and page, and tells you what to fix.",
  ]);
});

test("hero has the install command, the uv variant and a sample link, and no version line", () => {
  const hero = home().querySelector(".hero");
  const code = hero.querySelector("code[data-pip]");
  assert.equal(code.getAttribute("data-pip"), "pip install trailsbi");
  assert.equal(code.getAttribute("data-uv"), "uv tool install trailsbi");
  assert.ok(hero.querySelectorAll("a").some((a) => a.getAttribute("href") === "/samples/"));
  assert.ok(!hero.text.includes(`Version ${version}`), "the version line is still in the hero");
  assert.equal(hero.querySelector(".meta-line"), null);
});

test("answer panel shows the real measure", () => {
  assert.equal(home().querySelector(".answer .focus .chip").text.trim(), answer.measure.label);
});

const BENTO = [["/power-bi-where-used/", "a"], ["/power-bi-column-level-lineage/", "b"], ["/power-bi-impact-analysis-rename-delete/", "c"],
  ["/find-unused-columns-measures-power-bi/", "d"], ["/inherited-power-bi-model/", "e"], ["/document-power-bi-model/", "f"]];

test("questions section: the six people's quotes in a bento grid, each card a link to its problem page", () => {
  const cards = home().querySelectorAll(".bento > li");
  assert.deepEqual(cards.map((c) => [c.querySelector("a").getAttribute("href"), c.getAttribute("class").replace("b-", "")]), BENTO);
  for (const c of cards) {
    const a = c.querySelector("a.qcard");
    assert.ok(a, "the card is not one link");
    assert.equal(a.querySelectorAll("blockquote").length, 1, "one quote per card");
    assert.equal(c.querySelectorAll("svg.la, h3, .txt").length, 0, "the card shows more than the quote");
    assert.equal(a.querySelectorAll("a").length, 0, "a link inside the card link");
  }
});

test("bento cards name their problem for screen readers", () => {
  const qs = JSON.parse(readFileSync(new URL("../src/_data/questions.json", import.meta.url), "utf8"));
  for (const c of home().querySelectorAll(".bento > li")) {
    const q = qs.find((x) => x.url === c.querySelector("a").getAttribute("href")).q;
    assert.equal(c.querySelector(".vh").text.trim(), q);
  }
});

test("question card quotes show the source only: no date, no thread link", () => {
  for (const cite of home().querySelectorAll(".bento cite")) {
    assert.doesNotMatch(cite.text, /\b(19|20)\d\d\b/, `dated: ${cite.text.trim()}`);
    assert.equal(cite.querySelector("a"), null, `thread link in: ${cite.text.trim()}`);
  }
});

test("the Copilot card appears on the Problems page only in drafts builds, after the six", () => {
  const live = ["/power-bi-where-used/", "/power-bi-impact-analysis-rename-delete/", "/find-unused-columns-measures-power-bi/",
    "/power-bi-column-level-lineage/", "/inherited-power-bi-model/", "/document-power-bi-model/"];
  const rows = draftsSite().page("/problems/").querySelectorAll(".qs > li").map((r) => r.querySelector("h2 a").getAttribute("href"));
  assert.deepEqual(rows, [...live, "/power-bi-copilot-readiness-check/"]);
  assert.equal(draftsSite().page("/").querySelectorAll(".bento > li").length, 6, "home stays at the six live problems in drafts builds");
});

test("three steps, a security band and the visual section", () => {
  assert.equal(home().querySelectorAll(".steps > li").length, 3);
  assert.ok(home().querySelector(".band a[href='/trust/']"));
  const visual = home().querySelector("#visual");
  assert.ok(visual, "no #visual");
  assert.ok(visual.querySelectorAll("a").some((a) => a.getAttribute("href") === site.marketplace));
});

test("home structured data is a SoftwareApplication with the current version", () => {
  const ld = home().querySelectorAll('script[type="application/ld+json"]').map((s) => JSON.parse(s.text));
  const app = ld.find((b) => b["@type"] === "SoftwareApplication");
  assert.ok(app, "no SoftwareApplication");
  assert.equal(app.softwareVersion, version);
});

test("demo screenshot shows Units YoY Change and plays the demo", () => {
  const fig = home().querySelector(".home .fig, .fig");
  const link = fig.querySelector(".shot a");
  assert.equal(link.getAttribute("href"), site.demo);
  assert.ok(link.querySelector(".play"), "no play button on the image");
  assert.match(link.getAttribute("aria-label") ?? "", /demo/i);
  assert.match(fig.querySelector("img").getAttribute("alt"), /Units YoY Change selected/);
  assert.ok(fig.querySelector("figcaption").text.includes("The selected measure, Units YoY Change."));
});

test("questions section heading", () => {
  assert.equal(home().querySelector("#qs-h").text.trim(), "Real Questions by Power BI Developers");
});

test("questions section has no subtitle: the cards follow the heading", () => {
  assert.equal(home().querySelector("#qs-h + .intro"), null);
  assert.ok(home().querySelector("#qs-h + .bento"));
});

test("setup steps: title and three numbered steps, with no background art", () => {
  assert.equal(home().querySelector("#steps-h").text.trim(), "Setup in 3, 2, 1...");
  const steps = home().querySelectorAll(".steps > li");
  assert.deepEqual(steps.map((s) => s.querySelector("h3").text.trim()),
    ["Step 1: Save as a Power BI project", "Step 2: Install TrailsBI", "Step 3: Run it on the project"]);
  for (const s of steps) {
    assert.equal(s.querySelector(".step-ic"), null, "icon tiles were removed");
    assert.equal(s.querySelector("svg.step-bg, svg"), null, "background art is still there");
  }
});

test("no 'All the problems' link under the question cards", () => {
  assert.ok(!home().querySelector("main").text.includes("All the problems TrailsBI answers"));
});

test("security band intro", () => {
  assert.equal(home().querySelector("#band-h + .intro").text.trim(),
    "We understand that your Enterprise IP is yours to protect. You can trust TrailsBI. Trust");
  assert.equal(home().querySelector("#band-h + .intro a").text.trim(), "Trust");
});

test("the trust band puts the six facts on a review sheet with a grey shield behind it", () => {
  const band = home().querySelector(".band");
  const sheet = band.querySelector(".sheet");
  assert.ok(sheet, "no review sheet");
  assert.equal(sheet.querySelectorAll(".facts > div").length, 6);
  const shield = band.querySelector(".sheet-wrap > svg.sheet-shield");
  assert.ok(shield, "no shield behind the sheet");
  assert.equal(shield.getAttribute("aria-hidden"), "true");
  assert.equal(band.querySelectorAll(".seal, .band-shield, .fact-ic").length, 0);
});

test("demo section: its own band, a 16:9 Lineage image that plays the video in place", () => {
  const sec = home().querySelector("section.demo");
  assert.ok(sec, "no demo section");
  const img = sec.querySelector(".fig img");
  assert.equal(img.getAttribute("src"), "/img/demo-lineage.jpg");
  assert.equal(img.getAttribute("width") / img.getAttribute("height"), 16 / 9);
  const link = sec.querySelector(".play-link");
  assert.equal(link.getAttribute("data-video"), site.demoId);
  assert.equal(link.getAttribute("href"), site.demo, "works without JavaScript: links to YouTube");
  assert.equal(sec.querySelector("h2").text.trim(), "See it in Action");
  assert.equal(sec.querySelector("figcaption .credit"), null, "figure caption line still shown");
});

test("features tour sits between the questions and the setup steps", () => {
  const order = home().querySelectorAll("main > section").map((s) => s.getAttribute("aria-labelledby") ?? s.classList.value);
  assert.deepEqual(order.slice(2, 5), ["qs-h", "tour-h", "steps-h"]);
});

test("features tour: the five report views in order, each with its text and a screenshot", () => {
  const tour = home().querySelector("section.tour");
  const items = tour.querySelectorAll(".tour-list > li");
  assert.deepEqual(items.map((li) => li.querySelector("h3").text.trim()), ["Lineage", "Model", "Reports", "Health", "AI Readiness"]);
  const VIEWS = ["lineage", "model", "reports", "health", "ai"];
  items.forEach((li, k) => {
    assert.ok(li.querySelector("p").text.trim().length > 40, "no description");
    const imgs = li.querySelectorAll("img");
    assert.deepEqual(imgs.map((i) => [i.getAttribute("src"), i.getAttribute("class")]),
      [[`/img/tour/${VIEWS[k]}-light.jpg`, "th-light"], [`/img/tour/${VIEWS[k]}-dark.jpg`, "th-dark"]], "a light and a dark screenshot");
    for (const img of imgs) {
      assert.match(img.getAttribute("alt"), new RegExp(li.querySelector("h3").text.trim()));
      assert.equal(img.getAttribute("loading"), "lazy");
    }
  });
  const view = tour.querySelectorAll(".tour-view img");
  assert.deepEqual(view.map((i) => i.getAttribute("src")), items.flatMap((li) => li.querySelectorAll("img").map((i) => i.getAttribute("src"))), "the big view shows the same screenshots");
  assert.equal(items[0].classList.contains("on"), true, "the first view starts highlighted");
  assert.ok(tour.querySelector(".tour-view > .tour-pic.on"), "the first screenshot starts shown");
});

test("features tour links each view to its page", () => {
  const links = home().querySelectorAll("section.tour .tour-list > li").map((li) => li.querySelector("h3 a")?.getAttribute("href") ?? null);
  assert.deepEqual(links, ["/features/lineage/", "/features/model/", "/features/reports/", "/features/health/", "/features/ai-readiness/"]);
});

test("features tour heading", () => {
  assert.equal(home().querySelector("#tour-h").text.trim(), "Analyze your Reports, The TrailsBI way");
});

test("the page policy allows frames only from YouTube's privacy-enhanced player", () => {
  const csp = home().querySelector('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  assert.match(csp, /frame-src https:\/\/www\.youtube-nocookie\.com(;|$)/);
});
