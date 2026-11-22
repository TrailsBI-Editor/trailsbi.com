import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { page, pages, raw, exists } from "./helpers.mjs";

const isNewLayout = (u) => !!page(u).querySelector('meta[http-equiv="Content-Security-Policy"]');
const newPages = () => pages().filter((u) => u !== "/404.html");

test("every new page has one title, a description and a canonical URL", () => {
  const titles = new Set();
  for (const u of newPages()) {
    const doc = page(u);
    const t = doc.querySelectorAll("title");
    assert.equal(t.length, 1, `${u}: ${t.length} titles`);
    assert.ok(!titles.has(t[0].text), `${u}: duplicate title ${t[0].text}`);
    titles.add(t[0].text);
    const d = doc.querySelector('meta[name="description"]')?.getAttribute("content") ?? "";
    assert.ok(d.length >= 50 && d.length <= 160, `${u}: description is ${d.length} chars`);
    assert.equal(doc.querySelector('link[rel="canonical"]')?.getAttribute("href"), "https://trailsbi.com" + u);
    assert.ok(doc.querySelector('meta[property="og:title"]'), `${u}: no og:title`);
  }
});

test("structured data parses and pages below home have breadcrumbs", () => {
  for (const u of newPages()) {
    const blocks = page(u).querySelectorAll('script[type="application/ld+json"]').map((s) => JSON.parse(s.text));
    const types = blocks.flatMap((b) => [b["@type"]]);
    if (u !== "/") assert.ok(types.includes("BreadcrumbList"), `${u}: no BreadcrumbList`);
  }
});

test("sitemap lists every page except 404, and robots names it", () => {
  const xml = raw("/sitemap.xml").toString();
  const locs = [...xml.matchAll(/<loc>https:\/\/trailsbi\.com([^<]*)<\/loc>/g)].map((m) => m[1]).sort();
  const expected = pages().filter((u) => u !== "/404.html").sort();
  assert.deepEqual(locs, expected);
  assert.match(raw("/robots.txt").toString(), /Sitemap: https:\/\/trailsbi\.com\/sitemap\.xml/);
});

test("llms.txt lists the new pages", () => {
  const txt = raw("/llms.txt").toString();
  assert.match(txt, /^# TrailsBI/m);
  for (const u of newPages()) assert.ok(txt.includes("https://trailsbi.com" + u), `llms.txt misses ${u}`);
});

test("drafts never reach the production build", () => {
  assert.ok(!exists("/_draft-check/"));
  for (const f of ["/sitemap.xml", "/llms.txt"]) assert.ok(!raw(f).toString().includes("_draft-check"), `${f} lists the draft`);
  const footerDrafts = JSON.parse(readFileSync(new URL("../src/_data/footer.json", import.meta.url), "utf8"))
    .flatMap((c) => c.links).filter((l) => l.draft).map((l) => l.href);
  const draftHrefs = ["/_draft-check/", "/power-bi-copilot-readiness-check/", ...footerDrafts];
  for (const u of pages()) {
    const hrefs = page(u).querySelectorAll("a").map((a) => a.getAttribute("href"));
    for (const d of draftHrefs) assert.ok(!hrefs.includes(d), `${u} links to draft ${d}`);
  }
});

test("drafts are built with DRAFTS=1", () => {
  const out = mkdtempSync(join(tmpdir(), "trailsbi-drafts-"));
  try {
    const root = fileURLToPath(new URL("../", import.meta.url));
    const r = spawnSync(process.execPath, ["tools/build-drafts.mjs", `--output=${out}`, "--quiet"], { cwd: root, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(existsSync(join(out, "_draft-check", "index.html")));
    const hub = readFileSync(join(out, "problems", "index.html"), "utf8");
    assert.ok(hub.includes('href="/power-bi-copilot-readiness-check/"'), "draft Copilot card missing in drafts build");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
