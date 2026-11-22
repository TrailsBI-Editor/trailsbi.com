import { test } from "node:test";
import assert from "node:assert/strict";
import { page, pages, raw } from "./helpers.mjs";

const SAMPLES = { cma: "competitive-marketing-analysis", hr: "human-resources", rs: "regional-sales",
  ra: "retail-analysis", ss: "store-sales", ws: "multiple-workspaces" };

test("samples page intro is one sentence", () => {
  assert.equal(page("/samples/").querySelector("h1 + .lede").text.trim(), "TrailsBI pages built from Microsoft's public Power BI samples.");
});

test("samples page is a bento grid: one big card beside two, then mirrored", () => {
  const cards = page("/samples/").querySelectorAll("main .sgrid > li");
  assert.deepEqual(cards.map((c) => c.querySelector("h2 a").getAttribute("href")), Object.values(SAMPLES).map((s) => `/samples/${s}/`));
  assert.deepEqual(cards.map((c) => [...c.classList.values()].find((k) => k.startsWith("a-"))), ["a-b1", "a-s1", "a-s2", "a-s3", "a-s4", "a-b2"]);
  for (const c of cards) {
    const img = c.querySelector("img");
    assert.match(img.getAttribute("src"), /^\/samples\/img\//);
    for (const a of ["alt", "width", "height"]) assert.ok(img.getAttribute(a) !== null, `card image ${a}`);
    assert.equal(c.querySelector(".stats, dl"), null, "the card still shows the counts");
    assert.equal(c.querySelectorAll(".scard-txt > :not(h2)").length, 0, "the card shows more than its title");
  }
});

test("sample pages don't show the Reports visuals detail view", () => {
  for (const slug of Object.values(SAMPLES)) {
    const main = page(`/samples/${slug}/`).querySelector("main");
    assert.ok(!/Visuals Detail View/.test(main.text), `${slug}: still shows the visuals detail view`);
    assert.equal(main.querySelectorAll('img[src$="-visuals.jpg"]').length, 0, `${slug}: still has the visuals screenshot`);
  }
});

test("each sample has its own page with the live report, findings and every view", () => {
  for (const [id, slug] of Object.entries(SAMPLES)) {
    const doc = page(`/samples/${slug}/`);
    const main = doc.querySelector("main");
    assert.ok(main.querySelectorAll("a").some((a) => a.getAttribute("href") === `/samples/live/${id}.html`), `${slug}: no live link`);
    assert.ok(main.querySelector(".found li"), `${slug}: no findings`);
    assert.ok(main.querySelectorAll("figure img").length >= 3, `${slug}: views missing`);
    for (const img of main.querySelectorAll("figure img")) assert.match(img.getAttribute("src"), /^\/samples\/img\//);
    const crumbs = doc.querySelectorAll('script[type="application/ld+json"]').map((s) => JSON.parse(s.text)).find((b) => b["@type"] === "BreadcrumbList");
    assert.deepEqual(crumbs.itemListElement.map((e) => e.name).slice(-2), ["Samples", main.querySelector("h1").text.trim()]);
  }
});

test("setup page keeps the PATH fix and every install route", () => {
  const t = page("/setup/").querySelector("main").toString();
  for (const s of ["is not on PATH", "pip install trailsbi", "uv tool install trailsbi", "trailsbi.pyz", "uv tool update-shell"]) {
    assert.ok(t.includes(s), `setup misses ${s}`);
  }
});

test("support page links issues and private security reports", () => {
  const hrefs = page("/support/").querySelectorAll("main a").map((a) => a.getAttribute("href"));
  assert.ok(hrefs.some((h) => h.includes("/issues")));
  assert.ok(hrefs.some((h) => h.includes("/security/advisories/new")));
});

test("404 page points to home, problems and samples", () => {
  const hrefs = page("/404.html").querySelectorAll("main a").map((a) => a.getAttribute("href"));
  for (const h of ["/", "/problems/", "/samples/"]) assert.ok(hrefs.includes(h), `404 misses ${h}`);
});

test("no page outside samples/live still uses the old inline styles", () => {
  for (const u of pages()) {
    const html = raw(u.endsWith("/") ? u + "index.html" : u).toString();
    assert.ok(!/<style[\s>]/.test(html), `${u} has an inline <style>`);
  }
});
