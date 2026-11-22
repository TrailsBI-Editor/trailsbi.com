import { test } from "node:test";
import assert from "node:assert/strict";
import { assertArticle, page, exists, draftsSite } from "./helpers.mjs";

const LIVE = {
  "/find-unused-columns-measures-power-bi/": ["Why it's hard to tell in Power BI", "How to find them with TrailsBI"],
  "/power-bi-impact-analysis-rename-delete/": ["Why renames break reports", "How to check before you change it"],
  "/power-bi-column-level-lineage/": ["What Power BI and Purview show", "How to get it with TrailsBI"],
  "/inherited-power-bi-model/": ["Where to start", "How TrailsBI helps"],
  "/document-power-bi-model/": ["Why it's still a chore", "How to document it with TrailsBI"],
};

for (const [url, sections] of Object.entries(LIVE)) {
  test(`${url} follows the article structure`, () => assertArticle(url, sections));
}

test("rename page names the exact error message", () => {
  assert.ok(page("/power-bi-impact-analysis-rename-delete/").text.includes("Something's wrong with one or more fields"));
});

test("column lineage page states Purview's limits", () => {
  const t = page("/power-bi-column-level-lineage/").text;
  assert.ok(t.includes("Azure SQL Database"));
  assert.ok(t.includes("12 November 2027"));
});

test("unused-columns page promises no speed-up and says 'not referenced'", () => {
  const main = page("/find-unused-columns-measures-power-bi/").querySelector(".article-main").clone();
  for (const q of main.querySelectorAll("blockquote")) q.remove();
  assert.match(main.text, /not referenced/);
  for (const w of [/faster/i, /speed up/i, /performance boost/i]) assert.ok(!w.test(main.text), `says ${w}`);
});

test("problems hub links every live problem page and not the draft", () => {
  const hrefs = page("/problems/").querySelectorAll(".article-main a, main a").map((a) => a.getAttribute("href"));
  for (const u of ["/power-bi-where-used/", ...Object.keys(LIVE)]) assert.ok(hrefs.includes(u), `hub misses ${u}`);
  assert.ok(!hrefs.includes("/power-bi-copilot-readiness-check/"));
  assert.ok(!exists("/power-bi-copilot-readiness-check/"));
});

test("problems hub shows each question as a card: drawing, question and answer, no quote", () => {
  const cards = page("/problems/").querySelectorAll("main .qs > li");
  assert.deepEqual(cards.map((c) => c.querySelector("h2 a").getAttribute("href")).sort(), ["/power-bi-where-used/", ...Object.keys(LIVE)].sort());
  for (const c of cards) {
    assert.equal(c.querySelectorAll("svg.la").length, 1);
    assert.ok(c.querySelector(".txt p").text.trim().length > 40, "no answer");
    assert.equal(c.querySelectorAll("blockquote, .quote").length, 0, "still shows a quote");
  }
});

test("Copilot page exists only in drafts builds and says structural readiness", () => {
  const doc = draftsSite().page("/power-bi-copilot-readiness-check/");
  assert.match(doc.querySelector(".article-main").text, /structural readiness/);
});

test("problems hub heading matches the home question section, with no subtitle", () => {
  const doc = page("/problems/");
  assert.equal(doc.querySelector("h1").text.trim(), page("/").querySelector("#qs-h").text.trim());
  assert.equal(doc.querySelector("h1 + .lede"), null);
});
