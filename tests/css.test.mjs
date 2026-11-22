import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { files } from "./helpers.mjs";

// Only the new stylesheets; the legacy fonts.css goes away in this task.
const sheets = () => files(".css").filter((f) => f.replace(/\\/g, "/").includes("/assets/css/"));
const css = (f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

test("new stylesheets exist", () => {
  const names = sheets().map((f) => basename(f)).sort();
  for (const n of ["base.css", "components.css", "tokens.css"]) assert.ok(names.includes(n), `${n} missing`);
});

test("no banned decoration", () => {
  for (const f of sheets()) {
    const s = css(f);
    for (const bad of [/linear-gradient/, /radial-gradient/, /backdrop-filter/, /text-transform:\s*uppercase/]) {
      assert.ok(!bad.test(s), `${basename(f)} uses ${bad}`);
    }
    for (const m of s.matchAll(/letter-spacing:\s*(-?[\d.]+)em/g)) {
      assert.ok(Number(m[1]) <= 0.02, `${basename(f)} letter-spacing ${m[1]}em`);
    }
  }
});

test("the only shadow is the figure marker halo", () => {
  for (const f of sheets()) {
    for (const m of css(f).matchAll(/box-shadow:\s*([^;}]+)/g)) {
      assert.ok(["none", "0 0 0 3px var(--paper)"].includes(m[1].trim()), `${basename(f)} box-shadow: ${m[1]}`);
    }
  }
});

test("only the two families and the system monospace stack", () => {
  const allowed = [
    'var(--sans)', 'var(--serif)', 'var(--mono)', 'inherit',
  ];
  for (const f of sheets()) {
    for (const m of css(f).matchAll(/font-family:\s*([^;}]+)/g)) {
      const v = m[1].trim();
      const ok = allowed.includes(v) || /^"(Inter|Source Serif 4)"$/.test(v);
      assert.ok(ok, `${basename(f)} font-family: ${v}`);
    }
    for (const m of css(f).matchAll(/--(sans|serif|mono):\s*([^;]+)/g)) {
      const expected = {
        sans: '"Inter", "Segoe UI", system-ui, sans-serif',
        serif: '"Source Serif 4", Georgia, serif',
        mono: 'ui-monospace, "Cascadia Code", Consolas, monospace',
      }[m[1]];
      assert.equal(m[2].trim(), expected, `--${m[1]} in ${basename(f)}`);
    }
  }
});

test("hex colours only in tokens.css", () => {
  for (const f of sheets()) {
    if (basename(f) === "tokens.css") continue;
    const hex = css(f).match(/#[0-9a-fA-F]{3,8}\b/g);
    assert.equal(hex, null, `${basename(f)} has raw colours: ${hex}`);
  }
});
