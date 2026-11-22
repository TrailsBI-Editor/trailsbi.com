// The current TrailsBI release and its history, read from the tool's CHANGELOG.md.
// TRAILSBI_DIR points at a checkout of trailsbi/trailsbi (CI checks out the latest v* tag); locally it
// defaults to the sibling folder ../trailsbi.
import { readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

export default function release() {
  const dir = resolve(process.env.TRAILSBI_DIR ?? "../trailsbi");
  const file = join(dir, "CHANGELOG.md");
  if (!existsSync(file)) {
    throw new Error(`CHANGELOG.md not found at ${file}. Set TRAILSBI_DIR to a trailsbi checkout.`);
  }
  const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const heads = [...text.matchAll(/^## (\d+\.\d+\.\d+) - (\d{4}-\d{2}-\d{2})\s*$/gm)];
  const releases = heads.map((m, i) => {
    const start = m.index + m[0].length;
    const end = i + 1 < heads.length ? heads[i + 1].index : text.length;
    return {
      version: m[1],
      date: m[2],
      anchor: "v" + m[1].replace(/\./g, "-"),
      body: text.slice(start, end).trim(),
    };
  });
  if (!releases.length) throw new Error(`No "## x.y.z - YYYY-MM-DD" sections in ${file}`);
  return { version: releases[0].version, date: releases[0].date, releases };
}
