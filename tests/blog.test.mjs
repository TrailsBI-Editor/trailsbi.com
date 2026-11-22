import { test } from "node:test";
import assert from "node:assert/strict";
import { page, raw, exists, draftsSite } from "./helpers.mjs";

const LIVE = ["/blog/impact-analysis-which-visuals-break/", "/blog/do-unused-columns-slow-power-bi/"];
const DRAFT = "/blog/copilot-descriptions-semantic-model/";
const PROBLEMS = /^\/(power-bi-|find-unused|inherited|document)/;

test("blog index lists the live posts, newest first, with dates", () => {
  const items = page("/blog/").querySelectorAll(".posts > li");
  const hrefs = items.map((li) => li.querySelector("h2 a").getAttribute("href"));
  assert.deepEqual([...hrefs].sort(), [...LIVE].sort());
  const dates = items.map((li) => li.querySelector("time").getAttribute("datetime"));
  assert.deepEqual(dates, [...dates].sort().reverse());
});

for (const url of LIVE) {
  test(`${url} has dates, sources, a problem link and BlogPosting data`, () => {
    const doc = page(url);
    const main = doc.querySelector(".article-main");
    assert.ok(main.querySelector(".meta .published time[datetime]"), "no published date");
    assert.ok(main.querySelector(".meta time[datetime]"), "no updated date");
    assert.ok(main.querySelectorAll(".refs a").length >= 3, "fewer than 3 sources");
    assert.ok(main.querySelectorAll(".body a").some((a) => PROBLEMS.test(a.getAttribute("href") ?? "")), "no link to a problem page");
    const ld = doc.querySelectorAll('script[type="application/ld+json"]').map((s) => JSON.parse(s.text));
    const post = ld.find((b) => b["@type"] === "BlogPosting");
    assert.ok(post?.datePublished, "no BlogPosting with datePublished");
  });
}

test("the feed is XML and lists only live posts", () => {
  const xml = raw("/blog/feed.xml").toString();
  assert.match(xml, /^<\?xml/);
  for (const u of LIVE) assert.ok(xml.includes("https://trailsbi.com" + u), `feed misses ${u}`);
  assert.ok(!xml.includes(DRAFT));
});

test("the Copilot post is a draft", () => {
  assert.ok(!exists(DRAFT));
  assert.ok(draftsSite().page(DRAFT).querySelector("h1"));
});
