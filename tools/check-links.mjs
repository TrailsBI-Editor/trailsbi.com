// Checks every internal link and #anchor in _site/ (the generated sample reports excluded).
// Exits 1 and lists the broken ones.
import { existsSync, readFileSync } from "node:fs";
import { parse } from "node-html-parser";
import { pages, fileFor } from "../tests/helpers.mjs";

const cache = new Map();
function doc(urlPath) {
  if (!cache.has(urlPath)) cache.set(urlPath, parse(readFileSync(fileFor(urlPath), "utf8")));
  return cache.get(urlPath);
}

const broken = [];
for (const from of pages()) {
  for (const a of doc(from).querySelectorAll("a[href]")) {
    const href = a.getAttribute("href");
    if (/^(https?:|mailto:|tel:)/.test(href)) continue;
    const url = new URL(href, "https://trailsbi.com" + from);
    if (url.origin !== "https://trailsbi.com") continue;
    let path = decodeURIComponent(url.pathname);
    if (!existsSync(fileFor(path))) {
      // GitHub Pages serves /dir as /dir/
      if (!path.endsWith("/") && existsSync(fileFor(path + "/"))) path += "/";
      else { broken.push(`${from} -> ${href} (no such page)`); continue; }
    }
    if (url.hash && path.endsWith("/") || url.hash && path.endsWith(".html") && !path.startsWith("/samples/live/")) {
      const id = decodeURIComponent(url.hash.slice(1));
      if (id && !doc(path).querySelector(`[id="${id}"]`)) broken.push(`${from} -> ${href} (no #${id})`);
    }
  }
}

if (broken.length) {
  console.error(`${broken.length} broken internal link(s):\n` + broken.join("\n"));
  process.exit(1);
}
console.log(`Internal links OK across ${pages().length} pages.`);
