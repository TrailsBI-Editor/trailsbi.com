import { test } from "node:test";
import assert from "node:assert/strict";
import { assertArticle, page } from "./helpers.mjs";

const URL_ = "/power-bi-where-used/";

test("where-used page follows the article structure", () => {
  assertArticle(URL_, ["Why Power BI can't tell you", "How to find it with TrailsBI"]);
});

test("where-used page quotes the MVP answer and the Reddit question", () => {
  const html = page(URL_).toString();
  assert.ok(html.includes("community.fabric.microsoft.com/discussions/power-bi-web-app/use-of-table-in-a-report/3755459/replies/3755922"));
  assert.ok(html.includes("reddit.com/r/PowerBI/comments/1q4lhjs/tabular_model_clean_up/nxu34l9/"));
});

test("where-used page uses the workspace figure", () => {
  const img = page(URL_).querySelector(".article-main figure img");
  assert.equal(img.getAttribute("src"), "/img/ws-workspace.jpg");
});
