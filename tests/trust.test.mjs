import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page, pages, exists } from "./helpers.mjs";
import release from "../src/_data/release.js";

const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const rel = release();

test("trust page states the release facts and what is not done yet", () => {
  const main = page("/trust/").querySelector("main");
  const t = main.text;
  for (const s of ["SHA256SUMS.txt", "trusted publishing", "cache.abf"]) assert.ok(t.includes(s), `missing ${s}`);
  const notDone = main.querySelector("#not-done-today");
  assert.ok(notDone, "no 'Not done today' section");
  const list = notDone.parentNode.querySelector("#not-done-today + ul, #not-done-today ~ ul");
  const nd = (list ?? notDone.nextElementSibling).text;
  for (const s of ["Code signing", "SBOM", "provenance"]) assert.ok(nd.includes(s), `not-done list misses ${s}`);
  assert.ok(!/hash(es)? (are|is) not/i.test(t), "claims hashes are missing");
  assert.ok(main.querySelector('a[href="/privacy/"]'), "no link to privacy");
});

test("privacy page exists in the new layout", () => {
  assert.ok(page("/privacy/").querySelector('meta[http-equiv="Content-Security-Policy"]'));
  assert.ok(page("/privacy/").querySelector("h1"));
});

test("the roadmap page is gone; the changelog is in the footer, not the header", () => {
  assert.ok(!exists("/roadmap/"), "the roadmap page is still built");
  const home = page("/");
  assert.ok(!home.querySelectorAll("header.top a").some((a) => a.getAttribute("href") === "/changelog/"), "the changelog is still in the header");
  assert.ok(home.querySelectorAll("footer.foot a").some((a) => a.text.trim() === "Changelog" && a.getAttribute("href") === "/changelog/"), "no Changelog in the footer");
  for (const u of pages()) {
    const hrefs = page(u).querySelectorAll("a").map((a) => a.getAttribute("href"));
    assert.ok(!hrefs.includes("/roadmap/"), `${u} still links to the roadmap`);
  }
});

test("changelog is headed by date, newest first, with each release under its date and no version labels", () => {
  const main = page("/changelog/").querySelector("main");
  const days = main.querySelectorAll(".changelog > section");
  const dates = days.map((d) => d.querySelector("h2 time").getAttribute("datetime"));
  assert.deepEqual(dates, [...new Set(rel.releases.map((r) => r.date))], "one section per release date, newest first");
  for (const d of days) {
    assert.doesNotMatch(d.querySelector("h2").text, /Version/, "a date heading still names a version");
    assert.equal(d.querySelectorAll("h3").length, 0, "an entry still has a version label");
    const ids = d.querySelectorAll(".release").map((r) => r.getAttribute("id"));
    const want = rel.releases.filter((r) => r.date === d.querySelector("h2 time").getAttribute("datetime")).map((r) => r.anchor);
    assert.deepEqual(ids, want, `releases on ${d.querySelector("h2").text.trim()}`);
  }
  assert.ok(days.some((d) => d.querySelectorAll(".release").length > 1), "no date groups two releases");
});

test("changelog has an anchor per release", () => {
  const main = page("/changelog/").querySelector("main");
  for (const r of rel.releases) assert.ok(main.querySelector(`[id="${r.anchor}"]`), `no #${r.anchor}`);
});

test("feedback page gives the three routes", () => {
  const main = page("/feedback/").querySelector("main");
  const hrefs = main.querySelectorAll("a").map((a) => a.getAttribute("href"));
  assert.ok(hrefs.some((h) => h.startsWith(site.github + "/issues")), "no GitHub issues link");
  assert.ok(main.text.includes(site.email));
  if (site.discussions) assert.ok(hrefs.includes(site.discussions));
  else assert.match(main.text, /ideas.*GitHub Issues/is);
});

test("the page is called Trust, at /trust/, and nothing links to /security/", () => {
  assert.equal(page("/trust/").querySelector("h1").text.trim(), "Trust");
  assert.ok(!exists("/security/"), "old /security/ page still built");
  for (const u of pages()) {
    const hrefs = page(u).querySelectorAll("a").map((a) => a.getAttribute("href"));
    assert.ok(!hrefs.includes("/security/"), `${u} links to /security/`);
  }
  const foot = page("/").querySelectorAll(".foot a").filter((a) => a.getAttribute("href") === "/trust/");
  assert.deepEqual(foot.map((a) => a.text.trim()), ["Trust"]);
});

test("privacy page says the demo video loads from YouTube only when played", () => {
  const t = page("/privacy/").querySelector("main").text;
  assert.match(t, /youtube-nocookie\.com/);
  assert.match(t, /only when you press play/);
});
