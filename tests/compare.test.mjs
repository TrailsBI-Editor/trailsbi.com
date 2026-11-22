import { test } from "node:test";
import assert from "node:assert/strict";
import { page, pages, exists } from "./helpers.mjs";

const PAGES = {
  "/alternatives/measure-killer/": "Measure Killer",
  "/compare/power-bi-lineage-view/": "Power BI's lineage view",
};

for (const [url, tool] of Object.entries(PAGES)) {
  test(`${url}: credits ${tool} first, sources every claim, shows the checked date`, () => {
    const main = page(url).querySelector(".article-main");
    const h2s = main.querySelectorAll("h2").map((h) => h.text.trim());
    const stronger = h2s.indexOf(`Where ${tool} is stronger`);
    const helps = h2s.indexOf("Where TrailsBI helps");
    assert.ok(stronger >= 0, `no "Where ${tool} is stronger" (${h2s.join(" | ")})`);
    assert.ok(helps > stronger, "TrailsBI section must come after the other tool's");
    const rows = main.querySelectorAll(".compare-table tbody tr");
    assert.ok(rows.length >= 4, "fewer than 4 comparison rows");
    for (const r of rows) assert.ok(r.querySelector("td.src a[href^='https://']"), `row without a source: ${r.text.trim().slice(0, 50)}`);
    assert.match(main.text, /Checked on \d{1,2} \w+ 20\d\d/);
  });
}

test("Measure Killer page states its price with the date checked", () => {
  const t = page("/alternatives/measure-killer/").querySelector(".article-main").text;
  assert.match(t, /\$\d+/);
});

test("comparison pages show no breadcrumb line now that there is no hub to go back to", () => {
  for (const u of Object.keys(PAGES)) assert.equal(page(u).querySelector("nav.crumbs"), null, `${u} still shows a breadcrumb line`);
});

test("there is no compare hub: the footer links both comparison pages directly, and nothing links to /compare/", () => {
  assert.ok(!exists("/compare/"), "the compare hub is still built");
  const footer = page("/").querySelectorAll("footer a").map((a) => a.getAttribute("href"));
  for (const u of Object.keys(PAGES)) assert.ok(footer.includes(u), `the footer misses ${u}`);
  for (const u of pages()) assert.ok(!page(u).querySelectorAll("a").some((a) => a.getAttribute("href") === "/compare/"), `${u} links to /compare/`);
});
