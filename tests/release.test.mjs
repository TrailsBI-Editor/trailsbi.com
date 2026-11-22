import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

test("release() reads version, date and sections from CHANGELOG.md", async () => {
  process.env.TRAILSBI_DIR = fileURLToPath(new URL("./fixtures/changelog/", import.meta.url));
  const { default: release } = await import("../src/_data/release.js");
  const r = release();
  assert.equal(r.version, "1.6.0");
  assert.equal(r.date, "2026-11-13");
  assert.equal(r.releases.length, 2);
  assert.deepEqual(r.releases.map((x) => x.version), ["1.6.0", "1.5.2"]);
  assert.match(r.releases[0].body, /--split/);
  assert.equal(r.releases[0].anchor, "v1-6-0");
});

test("release() fails clearly when the changelog is missing", async () => {
  process.env.TRAILSBI_DIR = fileURLToPath(new URL("./fixtures/nowhere/", import.meta.url));
  const { default: release } = await import("../src/_data/release.js");
  assert.throws(() => release(), /CHANGELOG\.md not found/);
});
