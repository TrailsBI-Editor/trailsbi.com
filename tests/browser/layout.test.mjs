import { test } from "node:test";
import assert from "node:assert/strict";
import { open } from "./setup.mjs";

const blockStorage = () => {
  Object.defineProperty(window, "localStorage", { get() { throw new Error("storage blocked"); } });
};
const denyClipboard = () => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("denied")) } });
};

// Code is set in the reader's system monospace font: Cascadia or Consolas on Windows, but wider fonts
// on Linux and macOS (DejaVu Sans Mono, SF Mono). Courier New has the same width as those, so commands
// that must fit a box are checked in it as well as in the default font.
const WIDE_MONO = `document.addEventListener("DOMContentLoaded", () => document.documentElement.style.setProperty("--mono", '"Courier New", monospace'));`;

test("with storage blocked, theme and installer switches still work", async () => {
  const { page, context, errors } = await open("/support/", {}, blockStorage);
  const before = await page.evaluate(() => document.documentElement.dataset.theme || "");
  await page.click("#themeBtn");
  const afterTheme = await page.evaluate(() => document.documentElement.dataset.theme);
  assert.ok(afterTheme === "dark" || afterTheme === "light");
  assert.notEqual(afterTheme, before);
  await page.evaluate(() => document.querySelector('[data-pm="uv"]').closest("details")?.setAttribute("open", ""));
  await page.click('[data-pm="uv"]');
  const cmd = await page.textContent("code[data-pip]");
  assert.equal(cmd.trim(), "uv tool upgrade trailsbi");
  assert.deepEqual(errors, []);
  await context.close();
});

test("with the clipboard denied, Copy selects the command instead", async () => {
  const { page, context } = await open("/support/", {}, denyClipboard);
  const btn = page.locator("[data-copy]").first();
  const target = await btn.getAttribute("data-copy");
  const text = (await page.textContent(`#${target}`)).trim();
  await btn.click();
  await page.waitForTimeout(100);
  const selected = await page.evaluate(() => getSelection().toString().trim());
  assert.equal(selected, text);
  assert.notEqual((await btn.textContent()).trim(), "Copied");
  await context.close();
});

test("system dark mode applies without JavaScript", async () => {
  const { page, context } = await open("/support/", { colorScheme: "dark", javaScriptEnabled: false });
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert.equal(bg, "rgb(14, 21, 30)"); // #0E151E, the report's dark background
  await context.close();
});

for (const path of ["/support/", "/"]) {
  test(`no horizontal scroll at 320px on ${path}`, async () => {
    const { page, context } = await open(path, { viewport: { width: 320, height: 800 } });
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(w <= 320, `scrollWidth ${w}`);
    await context.close();
  });
}

for (const width of [320, 1280]) {
  test(`home answer panel draws one line per link at ${width}px`, async () => {
    const { page, context, errors } = await open("/", { viewport: { width, height: 900 } });
    await page.waitForSelector(".answer svg.links path.link");
    const { lines, edges } = await page.evaluate(() => ({
      lines: document.querySelectorAll(".answer svg.links path.link").length,
      edges: JSON.parse(document.querySelector(".answer [data-edges]").getAttribute("data-edges")).length,
    }));
    assert.equal(lines, edges);
    assert.deepEqual(errors, []);
    await context.close();
  });
}

test("home answer panel footer: credit and link share one line at 1440px", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const tops = await page.evaluate(() => [...document.querySelectorAll(".answer footer > *")].map((e) => Math.round(e.getBoundingClientRect().top)));
  assert.equal(tops.length, 2);
  assert.ok(Math.abs(tops[0] - tops[1]) < 6, `on two lines: ${tops}`);
  await context.close();
});

test("home answer panel lines drop before they bend: 8px, or a third of the space between close rows", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await page.waitForSelector(".answer svg.links path.link");
  const r = await page.evaluate(() => {
    const tree = document.querySelector(".answer .tree").getBoundingClientRect();
    const focusTop = document.querySelector(".answer .focus .chip").getBoundingClientRect().top - tree.top;
    const bent = [...document.querySelectorAll(".answer svg.links path.link")].map((p) => p.getAttribute("d"))
      .map((d) => d.match(/^M[\d.]+ ([\d.]+)V([\d.]+)Q/)).filter(Boolean).map((m) => ({ y: +m[1], stub: +m[2] - +m[1] }));
    const ends = [...document.querySelectorAll(".answer svg.links path.link")].map((p) => p.getAttribute("d"))
      .map((d) => d.match(/Q[\d.]+ [\d.]+ [\d.]+ ([\d.]+)V([\d.]+)$/)).filter(Boolean).map((m) => +m[2] - +m[1]);
    return { ends, up: bent.filter((b) => b.y < focusTop).map((b) => b.stub), down: bent.filter((b) => b.y >= focusTop).map((b) => b.stub),
      height: Math.round(document.querySelector(".answer").getBoundingClientRect().height) };
  });
  assert.ok(r.up.length > 0 && r.down.length > 0, "no bent lines found");
  for (const s of r.up) assert.ok(s >= 7 && s <= 9, `upstream line drops ${s}px before it bends`);
  for (const s of r.down) assert.ok(s >= 6 && s <= 9, `downstream line drops ${s}px before it bends`);
  for (const e of r.ends) assert.ok(e >= 7, `only ${e}px of straight line under an arrowhead`);
  assert.ok(r.height <= 680, `panel is ${r.height}px tall`);
  await context.close();
});

test("home hero: the Sample Report button sits on the same line as the install command at 1440px", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const box = (el) => el.getBoundingClientRect();
    const c = box(document.querySelector(".hero .install .cmd")), b = document.querySelector(".hero .install .btn");
    return { text: b.textContent.trim(), dy: Math.abs((c.top + c.height / 2) - (box(b).top + box(b).height / 2)) };
  });
  assert.equal(r.text, "Sample Report");
  assert.ok(r.dy < 4, `button is ${r.dy}px off the command's line`);
  await context.close();
});


test("home setup intro fits on one line at 1440px", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const lines = await page.evaluate(() => {
    const p = document.querySelector("#steps-h + .intro");
    return Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight));
  });
  assert.equal(lines, 1);
  await context.close();
});

test("home security intro fits on one line at 1440px", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const lines = await page.evaluate(() => {
    const p = document.querySelector("#band-h + .intro");
    return Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight));
  });
  assert.equal(lines, 1);
  await context.close();
});

test("home demo: nothing loads from YouTube until play, then the player replaces the image", async () => {
  const { page, context, errors } = await open("/", { viewport: { width: 1440, height: 900 } });
  const outside = [];
  await page.route(/youtube/, (r) => { outside.push(r.request().url()); r.abort(); });
  await page.reload({ waitUntil: "networkidle" });
  assert.deepEqual(outside, [], "requested YouTube before play");
  await page.click("section.demo .play-link");
  const src = await page.getAttribute("section.demo iframe", "src");
  assert.match(src, /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]+\?autoplay=1/);
  const box = await page.locator("section.demo iframe").boundingBox();
  assert.ok(Math.abs(box.width / box.height - 16 / 9) < 0.02, `player is ${box.width}x${box.height}`);
  assert.equal(await page.locator("section.demo .pins").count() === 0 || await page.locator("section.demo .pins").isHidden(), true, "markers still over the player");
  assert.deepEqual(errors, []);
  await context.close();
});

for (const [w, cols] of [[1440, 3], [900, 2], [390, 1]]) {
  test(`problems page at ${w}px: ${cols} card${cols > 1 ? "s" : ""} per row, each drawing above its question`, async () => {
    const { page, context } = await open("/problems/", { viewport: { width: w, height: 900 } });
    const cards = await page.evaluate(() => [...document.querySelectorAll("main .qs > li")].map((li) => {
      const art = li.querySelector(".la").getBoundingClientRect(), h = li.querySelector("h2").getBoundingClientRect(), card = li.getBoundingClientRect();
      return { top: Math.round(card.top), artAbove: art.bottom <= h.top, artFull: art.width >= card.width - 2 && art.top - card.top <= 1, divider: getComputedStyle(li.querySelector(".la")).borderBottomWidth };
    }));
    const firstRow = cards.filter((c) => c.top === cards[0].top).length;
    assert.equal(firstRow, cols, `${firstRow} cards in the first row`);
    for (const c of cards) {
      assert.ok(c.artAbove, "drawing is not above the question");
      assert.ok(c.artFull, "drawing does not fill the top of the card");
      assert.equal(c.divider, "0px", "a line still divides the drawing from the text");
    }
    await context.close();
  });
}

for (const [w, cols] of [[1440, 3], [390, 1]]) {
  test(`home quote bento at ${w}px: ${cols} column${cols > 1 ? "s" : ""}${cols > 1 ? ", with wide and tall cards" : ""}`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const cards = [...document.querySelectorAll(".bento > li")].map((li) => { const b = li.getBoundingClientRect(); return { l: Math.round(b.left), w: Math.round(b.width), h: Math.round(b.height) }; });
      return { lefts: new Set(cards.map((c) => c.l)).size, widths: new Set(cards.map((c) => Math.round(c.w / 10))).size, heights: Math.max(...cards.map((c) => c.h)) / Math.min(...cards.map((c) => c.h)) };
    });
    assert.equal(r.lefts, cols, `cards start at ${r.lefts} different columns`);
    if (cols > 1) {
      assert.ok(r.widths >= 2, "every card is the same width");
      assert.ok(r.heights > 1.6, "no card is taller than the others");
    }
    await context.close();
  });
}

for (const scheme of ["light", "dark"]) {
  test(`features tour has the same background as the demo section (${scheme})`, async () => {
    const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, colorScheme: scheme });
    const r = await page.evaluate(() => ["section.tour", "section.demo"].map((q) => getComputedStyle(document.querySelector(q)).backgroundColor));
    assert.equal(r[0], r[1]);
    assert.notEqual(r[0], "rgba(0, 0, 0, 0)", "the tour has no background of its own");
    await context.close();
  });
}

test("home quote bento: clicking a card opens its problem page", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await page.click(".bento > li.b-b blockquote");
  await page.waitForURL("**/power-bi-column-level-lineage/");
  await context.close();
});

for (const [w, h] of [[1440, 900], [1470, 800], [1280, 720], [1024, 640]]) test(`home quote bento fits the screen with its heading at ${w}x${h}`, async () => {
  const { page, context } = await open("/", { viewport: { width: w, height: h } });
  const r = await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = "auto";
    const sec = document.querySelector("[aria-labelledby=qs-h]");
    scrollTo(0, scrollY + sec.getBoundingClientRect().top);
    await new Promise((res) => setTimeout(res, 300));
    return { h: Math.round(sec.getBoundingClientRect().height) };
  });
  assert.ok(r.h <= h, `the questions section is ${r.h}px tall on a ${h}px screen`);
  await context.close();
});

test("home on a laptop: hero, demo and questions fill the screen, the rest fit their content, and scrolling snaps", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => ({
    snap: getComputedStyle(document.documentElement).scrollSnapType,
    header: Math.round(document.querySelector(".top").getBoundingClientRect().height),
    sections: [...document.querySelectorAll("main > section")].map((s) => ({
      label: s.getAttribute("aria-labelledby") ?? s.className,
      h: Math.round(s.getBoundingClientRect().height),
      inner: Math.round(s.querySelector(":scope > .wrap")?.getBoundingClientRect().height ?? 0),
      pad: parseFloat(getComputedStyle(s).paddingTop) + parseFloat(getComputedStyle(s).paddingBottom),
      align: getComputedStyle(s).scrollSnapAlign,
    })),
  }));
  assert.match(r.snap, /y mandatory/);
  assert.deepEqual(r.sections.map((s) => s.label), ["hero", "demo-h", "qs-h", "tour-h", "steps-h", "band-h", "visual-h"]);
  r.sections.forEach((s, i) => {
    if (s.label === "tour-h") {
      assert.ok(s.h >= 5 * 900 - 1, `the tour is ${s.h}px tall, not one screen per view`);
      return;
    }
    if (s.label === "hero") {
      assert.doesNotMatch(s.align, /start/, "the hero snaps on its own and hides the header");
      return;
    }
    assert.match(s.align, /start/, `${s.label} does not snap`);
    if (i < 3) assert.ok(s.h >= (i === 0 ? 900 - r.header : 900) - 1, `${s.label} is ${s.h}px tall`);
    else assert.ok(Math.abs(s.h - (s.inner + s.pad)) <= 1, `${s.label} is ${s.h}px tall for ${s.inner + s.pad}px of content`);
  });
  await context.close();
});

const tourState = (page) => page.evaluate(() => {
  const t = document.querySelector("section.tour");
  return {
    live: t.classList.contains("live"),
    stickTop: Math.round(t.querySelector(".tour-stick").getBoundingClientRect().top),
    on: [...t.querySelectorAll(".tour-list > li")].findIndex((li) => li.classList.contains("on") && li.getAttribute("aria-current") === "true"),
    shown: [...t.querySelectorAll(".tour-view > .tour-pic")].map((i) => getComputedStyle(i).opacity === "1"),
  };
});
const tourStep = (page, i) => page.evaluate(async (i) => {
  document.documentElement.style.scrollBehavior = "auto";
  const t = document.querySelector("section.tour");
  scrollTo(0, scrollY + t.getBoundingClientRect().top + i * innerHeight);
  await new Promise((r) => setTimeout(r, 400));
}, i);

test("home on a laptop: the features tour stays on screen and highlights one view per scroll step", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  for (const i of [0, 1, 2, 3, 4]) {
    await tourStep(page, i);
    const s = await tourState(page);
    assert.ok(s.live, "tour script did not start");
    assert.equal(s.stickTop, 0, `panel scrolled away at step ${i}`);
    assert.equal(s.on, i, `step ${i} highlights view ${s.on}`);
    assert.deepEqual(s.shown, [0, 1, 2, 3, 4].map((k) => k === i), `step ${i} shows the wrong screenshot`);
  }
  await context.close();
});

for (const [w, h] of [[1024, 640], [1280, 720], [1440, 900]]) {
  test(`features tour at ${w}x${h}: the selected view takes 40% of the row and shows its text, the others 15% and their name only`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    for (const step of [0, 2, 4]) {
      await tourStep(page, step);
      const r = await page.evaluate(() => {
        const t = document.querySelector("section.tour"), g = t.querySelector(".tour-grid").getBoundingClientRect();
        const list = t.querySelector(".tour-list").getBoundingClientRect();
        return {
          shown: [...t.querySelectorAll(".tour-list > li p")].map((p) => getComputedStyle(p).display !== "none" && p.getBoundingClientRect().height > 0),
          widths: [...t.querySelectorAll(".tour-list > li")].map((li) => li.getBoundingClientRect().width / list.width),
          top: Math.round(g.top), bottom: Math.round(g.bottom),
        };
      });
      assert.deepEqual(r.shown, [0, 1, 2, 3, 4].map((k) => k === step), `step ${step}: wrong descriptions show`);
      r.widths.forEach((f, k) => assert.ok(Math.abs(f - (k === step ? 0.4 : 0.15)) < 0.01, `step ${step}: view ${k} is ${(f * 100).toFixed(1)}% wide`));
      assert.ok(r.top >= 0 && r.bottom <= h, `panel runs ${r.top} to ${r.bottom} on a ${h}px screen`);
    }
    await context.close();
  });
}

test("home on a laptop: the features tour shows each screenshot's full width, trimmed from the bottom at most", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await tourStep(page, 0);
  const r = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll(".tour-view img")];
    for (const i of imgs) { i.loading = "eager"; await i.decode().catch(() => {}); }
    return imgs.map((i) => {
      const box = i.getBoundingClientRect(), cs = getComputedStyle(i);
      const scale = Math.max(box.width / i.naturalWidth, box.height / i.naturalHeight);
      return { src: i.getAttribute("src"), drawnW: Math.round(i.naturalWidth * (cs.objectFit === "cover" ? scale : box.width / i.naturalWidth)), boxW: Math.round(box.width), pos: cs.objectPosition };
    });
  });
  for (const s of r) {
    assert.ok(Math.abs(s.drawnW - s.boxW) <= 1, `${s.src} is drawn ${s.drawnW}px wide in a ${s.boxW}px frame`);
    assert.match(s.pos, / 0%$|top$/, `${s.src} is not pinned to the top`);
  }
  await context.close();
});

for (const [w, h] of [[1440, 900], [1280, 720]]) {
  test(`home at ${w}x${h}: every section heading has the same size, and the tour heading the same gap below it`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    const r = await page.evaluate(() => ({
      sizes: [...document.querySelectorAll("main > section[aria-labelledby]")].map((s) => document.getElementById(s.getAttribute("aria-labelledby"))).map((h) => [h.id, getComputedStyle(h).fontSize]),
      tourGap: getComputedStyle(document.querySelector("#tour-h")).marginBottom,
      introGap: getComputedStyle(document.querySelector("#steps-h + .intro")).marginBottom,
      qsGap: Math.round(document.querySelector("#qs-h + .bento").getBoundingClientRect().top - document.querySelector("#qs-h").getBoundingClientRect().bottom),
    }));
    const qs = r.sizes.find(([id]) => id === "qs-h")[1];
    for (const [id, size] of r.sizes) assert.equal(size, qs, `#${id} is ${size}, the questions heading ${qs}`);
    assert.equal(r.tourGap, r.introGap, "the tour heading is spaced differently from the other sections");
    assert.equal(`${r.qsGap}px`, r.introGap, "the question cards sit at a different distance from their heading");
    await context.close();
  });
}

for (const [label, scheme, theme, want] of [["system light", "light", null, "light"], ["system dark", "dark", null, "dark"], ["dark toggle on a light system", "light", "dark", "dark"], ["light toggle on a dark system", "dark", "light", "light"]]) {
  test(`features tour screenshots follow the theme: ${label}`, async () => {
    const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, colorScheme: scheme },
      theme ? `try { localStorage.setItem("trailsbi-theme", ${JSON.stringify(theme)}); } catch (e) {}` : null);
    await tourStep(page, 0);
    const shown = await page.evaluate(() => [...document.querySelectorAll(".tour img")].filter((i) => getComputedStyle(i).display !== "none").map((i) => i.getAttribute("src")));
    assert.ok(shown.length > 0, "no screenshot shows");
    for (const src of shown) assert.match(src, new RegExp(`-${want}\.jpg$`), `${src} shows in the ${want} theme`);
    await context.close();
  });
}

for (const scheme of ["light", "dark"]) {
  test(`features tour: the selected view's line is the site's teal (${scheme})`, async () => {
    const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, colorScheme: scheme });
    await tourStep(page, 0);
    const r = await page.evaluate(() => ({
      bar: getComputedStyle(document.querySelector(".tour-list > li.on"), "::before").backgroundColor,
      fact: (() => { const d = document.createElement("div"); d.style.color = "var(--teal)"; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; })(),
    }));
    assert.equal(r.bar, r.fact);
    await context.close();
  });
}

for (const [w, h] of [[1440, 900], [1024, 640]]) {
  test(`features tour at ${w}x${h}: the screenshot sits centred above the five views, which share one row`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    await tourStep(page, 0);
    const r = await page.evaluate(() => {
      const t = document.querySelector("section.tour"), wrap = t.querySelector(".tour-grid").getBoundingClientRect();
      const cs = getComputedStyle(t.querySelector(".tour-grid"));
      const inner = { left: wrap.left + parseFloat(cs.paddingLeft), right: wrap.right - parseFloat(cs.paddingRight) };
      const v = t.querySelector(".tour-view").getBoundingClientRect();
      const items = [...t.querySelectorAll(".tour-list > li")].map((li) => li.getBoundingClientRect());
      return { vMid: (v.left + v.right) / 2, mid: (inner.left + inner.right) / 2, vBottom: v.bottom, tops: items.map((b) => Math.round(b.top)), lefts: items.map((b) => b.left) };
    });
    assert.ok(Math.abs(r.vMid - r.mid) <= 2, `screenshot centre ${r.vMid} vs ${r.mid}`);
    assert.ok(r.tops.every((t) => t === r.tops[0]), `views are not in one row: ${r.tops}`);
    assert.ok(r.tops[0] >= r.vBottom - 1, "the views are not below the screenshot");
    assert.ok(r.lefts.every((l, i) => i === 0 || l > r.lefts[i - 1]), "views are not left to right");
    await context.close();
  });
}

test("features tour on a laptop: square screenshot corners, and the views in a hairline strip from frame to frame", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await tourStep(page, 1);
  const r = await page.evaluate(() => {
    const t = document.querySelector("section.tour"), ol = t.querySelector(".tour-list"), frame = t.querySelector(".tour-grid").getBoundingClientRect();
    const strip = getComputedStyle(ol, "::before"), box = ol.getBoundingClientRect();
    return {
      radius: getComputedStyle(t.querySelector(".tour-view")).borderTopLeftRadius,
      strip: [strip.borderTopWidth, strip.borderBottomWidth],
      left: Math.round(box.left + parseFloat(strip.left)), right: Math.round(box.right - parseFloat(strip.right)), frameL: Math.round(frame.left), frameR: Math.round(frame.right),
      edges: [...ol.children].map((li) => [getComputedStyle(li).borderLeftWidth, getComputedStyle(li).borderRightWidth]),
      plus: [...ol.children].map((li) => (getComputedStyle(li, "::after").backgroundImage.match(/svg\+xml/g) || []).length),
      gap: Math.round(box.top - t.querySelector(".tour-view").getBoundingClientRect().bottom),
      viewW: Math.round(t.querySelector(".tour-view").getBoundingClientRect().width), listW: Math.round(box.width),
    };
  });
  assert.equal(r.radius, "0px", "the screenshot still has round corners");
  assert.ok(r.viewW < r.listW, `screenshot is ${r.viewW}px wide, the row ${r.listW}px: it should fit the screen height, not fill the width`);
  assert.deepEqual(r.strip, ["1px", "1px"], "no hairlines above and below the views");
  assert.ok(Math.abs(r.left - r.frameL) <= 1 && Math.abs(r.right - r.frameR) <= 1, `strip runs ${r.left} to ${r.right}, frame ${r.frameL} to ${r.frameR}`);
  assert.deepEqual(r.edges, [["1px", "0px"], ["1px", "0px"], ["1px", "0px"], ["1px", "0px"], ["1px", "1px"]], "the views are not divided by hairlines");
  assert.deepEqual(r.plus, [2, 2, 2, 2, 4], "no plus marks where the dividers meet the strip");
  assert.ok(Math.abs(r.gap) <= 1, `${r.gap}px between the screenshot and the views`);
  await context.close();
});

test("home on a laptop: clicking a view in the features tour scrolls to it", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await tourStep(page, 0);
  await page.click("section.tour .tour-list > li:nth-child(3)", { position: { x: 4, y: 4 } });
  await page.waitForTimeout(900);
  assert.equal((await tourState(page)).on, 2);
  await context.close();
});

test("home on a phone: the features tour is a plain list with each screenshot under its text", async () => {
  const { page, context } = await open("/", { viewport: { width: 390, height: 844 } });
  const r = await page.evaluate(() => {
    const t = document.querySelector("section.tour");
    return {
      height: t.getBoundingClientRect().height,
      view: getComputedStyle(t.querySelector(".tour-view")).display,
      shots: [...t.querySelectorAll(".tour-list > li")].map((li) => [...li.querySelectorAll("img")].filter((i) => getComputedStyle(i).display !== "none" && i.getBoundingClientRect().width > 300).length === 1),
    };
  });
  assert.equal(r.view, "none", "the big view still shows on a phone");
  assert.deepEqual(r.shots, [true, true, true, true, true]);
  assert.ok(r.height < 844 * 5, "the tour is still five screens tall");
  await context.close();
});

test("home on a phone scrolls freely, without snapping", async () => {
  const { page, context } = await open("/", { viewport: { width: 390, height: 844 } });
  assert.doesNotMatch(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType), /mandatory/);
  await context.close();
});


test("home on a laptop: the page opens and snaps back with the header in view", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => Math.round(document.querySelector(".top").getBoundingClientRect().top)), 0);
  assert.match(await page.evaluate(() => getComputedStyle(document.querySelector(".top")).scrollSnapAlign), /start/);
  await context.close();
});

test("home on a laptop: scrolling up from the demo lands on the top of the page, header in view", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = "auto";
    scrollTo(0, scrollY + document.querySelector("section.demo").getBoundingClientRect().top);
    await new Promise((r) => setTimeout(r, 300));
  });
  await page.keyboard.press("ArrowUp");
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(() => Math.round(document.querySelector(".top").getBoundingClientRect().top)), 0, "header is scrolled out of view");
  await context.close();
});

test("home demo video is capped at 880px wide and centred at 1440px", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => { const b = document.querySelector("section.demo .shot").getBoundingClientRect(); return { w: Math.round(b.width), mid: Math.round(b.left + b.width / 2) }; });
  assert.ok(r.w <= 880, `video is ${r.w}px wide`);
  assert.ok(Math.abs(r.mid - 720) <= 8, `video centre at ${r.mid}px`);
  await context.close();
});

for (const w of [1024, 1200, 1440]) {
  test(`home hero at ${w}px: both install commands show in full, in a wide monospace font too, and the button stays on one line`, async () => {
    for (const [font, init] of [["default", ""], ["wide", WIDE_MONO]]) {
      for (const pm of ["pip", "uv"]) {
        const { page, context } = await open("/", { viewport: { width: w, height: 800 } }, `${init} try { localStorage.setItem("trailsbi-installer", "${pm}"); } catch (e) {}`);
        const r = await page.evaluate(() => {
          const code = document.querySelector(".hero .install code"), btn = document.querySelector(".hero .install .btn");
          const col = document.querySelector(".hero .hero-text").getBoundingClientRect(), row = [...document.querySelector(".hero .install").children].map((k) => k.getBoundingClientRect());
          return { text: code.textContent.trim(), clipped: code.scrollWidth > code.clientWidth, overflow: Math.max(...row.map((k) => k.right)) > col.right + 0.5, wraps: getComputedStyle(btn).whiteSpace };
        });
        assert.ok(r.text.startsWith(pm), `the ${pm} command is not shown`);
        assert.ok(!r.clipped, `${font} font: "${r.text}" is cut off`);
        assert.ok(!r.overflow, `${font} font: the install row runs past its column`);
        assert.equal(r.wraps, "nowrap", "the Sample Report label can wrap");
        await context.close();
      }
    }
  });
}

test("home hero: the lede is dimmer than the headline, and the panel question is 24px", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => ({
    h1: getComputedStyle(document.querySelector(".hero h1")).color,
    lede: getComputedStyle(document.querySelector(".hero .lede")).color,
    ink2: getComputedStyle(document.querySelector(".hero .lede")).getPropertyValue("--ink-2").trim(),
    q: getComputedStyle(document.querySelector(".answer .q")).fontSize,
  }));
  assert.notEqual(r.lede, r.h1, "the lede is the same colour as the headline");
  assert.equal(r.q, "24px");
  await context.close();
});

test("home hero on a laptop: the text column is centred on the panel and on the section", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const mid = (b) => (b.top + b.bottom) / 2, box = (q) => document.querySelector(q).getBoundingClientRect();
    return { text: mid(box(".hero .hero-text")), panel: mid(box(".hero .answer")), section: mid(box("section.hero")) };
  });
  assert.ok(Math.abs(r.text - r.panel) <= 2, `text centre ${r.text}, panel centre ${r.panel}`);
  assert.ok(Math.abs(r.text - r.section) <= 2, `text centre ${r.text}, section centre ${r.section}`);
  await context.close();
});

test("home hero panel on a laptop: square group boxes, and longer lines between the layers", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => ({
    radius: [...document.querySelectorAll(".answer .flow")].map((f) => getComputedStyle(f).borderTopLeftRadius),
    gaps: [".up", ".down"].map((k) => getComputedStyle(document.querySelector(`.answer ${k} .trail`)).rowGap),
    focus: [getComputedStyle(document.querySelector(".answer .focus")).paddingTop, getComputedStyle(document.querySelector(".answer .focus")).paddingBottom],
  }));
  assert.deepEqual(r.radius, ["0px", "0px"], "the group boxes still have round corners");
  assert.deepEqual(r.gaps, ["30px", "26px"], "upstream layers 30px apart, downstream 26px");
  assert.deepEqual(r.focus, ["30px", "20px"], "30px above the measure, 20px below as before");
  await context.close();
});

test("home hero on a laptop: a centre line, a hairline strip around the install row, plus marks at the joins, no panel border", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const hero = document.querySelector("section.hero"), wrap = hero.querySelector(":scope > .wrap");
    const ps = (el, which) => getComputedStyle(el, which);
    const centre = ps(wrap, "::after"), centrePlus = ps(wrap, "::before");
    const install = hero.querySelector(".install"), strip = ps(install, "::before"), stripPlus = ps(install, "::after");
    const cmd = hero.querySelector(".install .cmd"), btn = hero.querySelector(".install .btn");
    const text = hero.querySelector(".hero-text").getBoundingClientRect(), panel = hero.querySelector(".answer").getBoundingClientRect();
    const plusCount = (cs) => (cs.backgroundImage.match(/svg\+xml/g) || []).length;
    return {
      sectionH: Math.round(hero.getBoundingClientRect().height), wrapH: Math.round(wrap.getBoundingClientRect().height),
      centre: { w: centre.borderLeftWidth, h: Math.round(parseFloat(centre.height)), x: wrap.getBoundingClientRect().left + parseFloat(centre.left) + panel.left - wrap.getBoundingClientRect().left },
      gapMid: (text.right + panel.left) / 2, gapRight: panel.left,
      centrePlus: plusCount(centrePlus),
      strip: [strip.borderTopWidth, strip.borderBottomWidth], stripPlus: plusCount(stripPlus),
      cmd: [ps(cmd).borderLeftWidth, ps(cmd).borderRightWidth, ps(cmd).borderTopWidth, ps(cmd).borderTopLeftRadius], cmdPlus: plusCount(ps(cmd, "::after")),
      btn: [ps(btn).borderRightWidth, ps(btn).borderTopWidth, ps(btn).borderTopLeftRadius], btnPlus: plusCount(ps(btn, "::after")),
      panelBorder: ps(hero.querySelector(".answer")).borderTopWidth,
      cols: [Math.round(text.width), Math.round(panel.width)],
      side: centre.backgroundColor, card: ps(document.querySelector("section.demo")).backgroundColor, panelBg: ps(hero.querySelector(".answer")).backgroundColor,
      sideRight: Math.round(wrap.getBoundingClientRect().right - parseFloat(centre.right)), frameRight: Math.round(hero.getBoundingClientRect().right - parseFloat(ps(hero, "::before").right)),
    };
  });
  assert.equal(r.wrapH, r.sectionH, "the centre line does not run the full height of the section");
  assert.equal(r.centre.w, "1px", "no centre line");
  assert.ok(Math.abs(r.centre.h - r.sectionH) <= 1, `centre line is ${r.centre.h}px tall in a ${r.sectionH}px section`);
  assert.equal(r.centrePlus, 0, "plus marks at the ends of the centre line");
  assert.deepEqual(r.strip, ["1px", "1px"], "no hairlines above and below the install row");
  assert.equal(r.stripPlus, 0, "plus marks where the strip meets the frame and the centre line");
  assert.deepEqual(r.cmd, ["1px", "1px", "0px", "0px"], "the command box is not a cell of the strip");
  assert.equal(r.cmdPlus, 4, "no plus marks at the command box's edges");
  assert.deepEqual(r.btn, ["1px", "0px", "0px"], "the Sample Report button is not a cell of the strip");
  assert.equal(r.btnPlus, 2, "no plus marks at the button's edge");
  assert.equal(r.panelBorder, "0px", "the answer panel still has a border");
  assert.ok(Math.abs(r.cols[0] - r.cols[1]) <= 1, `columns are ${r.cols[0]}px and ${r.cols[1]}px`);
  assert.equal(r.side, r.card, "the right side is not the card colour");
  assert.equal(r.panelBg, "rgba(0, 0, 0, 0)", "the panel still has its own background");
  assert.ok(r.sideRight <= r.frameRight - 1 && r.sideRight >= r.frameRight - 2, `the right side ends at ${r.sideRight}, the frame at ${r.frameRight}`);
  await context.close();
});

for (const w of [1440, 1100]) {
  test(`home demo at ${w}px: square video corners, a hairline strip around the captions from frame to frame, plus marks at the joins`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const sec = document.querySelector("section.demo"), ol = sec.querySelector("figcaption ol"), shot = sec.querySelector(".shot");
      const ps = (el, which) => getComputedStyle(el, which);
      const plus = (cs) => (cs.backgroundImage.match(/svg\+xml/g) || []).length;
      const strip = ps(ol, "::before"), frame = ps(sec, "::before");
      const secBox = sec.getBoundingClientRect(), olBox = ol.getBoundingClientRect(), shotBox = shot.getBoundingClientRect();
      const lis = [...ol.children];
      return {
        radius: ps(shot).borderBottomLeftRadius,
        strip: [strip.borderTopWidth, strip.borderBottomWidth],
        stripLeft: Math.round(olBox.left + parseFloat(strip.left)), stripRight: Math.round(olBox.right - parseFloat(strip.right)),
        frameLeft: Math.round(secBox.left + parseFloat(frame.left)), frameRight: Math.round(secBox.right - parseFloat(frame.right)),
        stripPlus: plus(ps(ol, "::after")),
        edges: lis.map((li) => [ps(li).borderLeftWidth, ps(li).borderRightWidth]),
        liPlus: lis.map((li) => plus(ps(li, "::after"))),
        olMatchesShot: Math.abs(olBox.left - shotBox.left) <= 1 && Math.abs(olBox.right - shotBox.right) <= 1,
        touching: Math.abs(olBox.top - shotBox.bottom) <= 1,
      };
    });
    assert.equal(r.radius, "0px", "the video still has round corners");
    assert.deepEqual(r.strip, ["1px", "1px"], "no hairlines above and below the captions");
    assert.ok(Math.abs(r.stripLeft - r.frameLeft) <= 1 && Math.abs(r.stripRight - r.frameRight) <= 1, `strip runs ${r.stripLeft} to ${r.stripRight}, frame ${r.frameLeft} to ${r.frameRight}`);
    assert.equal(r.stripPlus, 0, "plus marks where the strip meets the frame");
    assert.deepEqual(r.edges, [["1px", "0px"], ["1px", "0px"], ["1px", "1px"]], "the captions are not divided by hairlines");
    assert.deepEqual(r.liPlus, [2, 2, 4], "no plus marks at the caption dividers");
    assert.ok(r.olMatchesShot && r.touching, "the caption strip does not sit right under the video, edge to edge");
    await context.close();
  });
}

for (const w of [1440, 1100]) {
  test(`home quote bento at ${w}px: a hairline grid from frame to frame, plus marks at every join, borderless cells`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const sec = document.querySelector("[aria-labelledby=qs-h]"), ul = sec.querySelector(".bento"), h2 = sec.querySelector("h2");
      const ps = (el, which) => getComputedStyle(el, which);
      const plus = (cs) => (cs.backgroundImage.match(/svg\+xml/g) || []).length;
      const frame = ps(sec, "::before"), secBox = sec.getBoundingClientRect(), ulBox = ul.getBoundingClientRect();
      const cells = Object.fromEntries([...ul.children].map((li) => {
        const card = li.querySelector(".qcard"), quote = li.querySelector(".quote");
        return [li.className.replace("b-", ""), { edges: [ps(li).borderRightWidth, ps(li).borderBottomWidth], plus: plus(ps(li, "::after")), card: [ps(card).borderTopWidth, ps(card).borderTopLeftRadius], quoteLeft: Math.round(quote.getBoundingClientRect().left), bar: ps(quote).borderLeftWidth }];
      }));
      return { top: ps(ul).borderTopWidth, ulLeft: Math.round(ulBox.left), ulRight: Math.round(ulBox.right),
        frameLeft: Math.round(secBox.left + parseFloat(frame.left)), frameRight: Math.round(secBox.right - parseFloat(frame.right)), h2Left: Math.round(h2.getBoundingClientRect().left), cells };
    });
    assert.equal(r.top, "1px", "no line along the top of the grid");
    assert.ok(Math.abs(r.ulLeft - r.frameLeft) <= 1 && Math.abs(r.ulRight - r.frameRight) <= 1, `grid runs ${r.ulLeft} to ${r.ulRight}, frame ${r.frameLeft} to ${r.frameRight}`);
    // Plus marks only where grid lines meet each other, none where they meet the frame.
    const want = { a: [["1px", "1px"], 0], b: [["0px", "1px"], 2], c: [["1px", "1px"], 0], d: [["1px", "1px"], 3], e: [["1px", "1px"], 0], f: [["0px", "1px"], 2] };
    for (const [k, [edges, plus]] of Object.entries(want)) {
      assert.deepEqual(r.cells[k].edges, edges, `cell ${k} lines`);
      assert.equal(r.cells[k].plus, plus, `cell ${k} plus marks`);
      assert.deepEqual(r.cells[k].card, ["0px", "0px"], `cell ${k} still looks like a card`);
      assert.equal(r.cells[k].bar, "0px", `cell ${k} quote still has its teal bar`);
    }
    for (const k of ["a", "c", "e"]) assert.ok(Math.abs(r.cells[k].quoteLeft - r.h2Left) <= 1, `cell ${k} quote starts at ${r.cells[k].quoteLeft}, the heading at ${r.h2Left}`);
    await context.close();
  });
}

test("home setup on a laptop: the steps in a hairline strip from frame to frame, with edges, plus marks at the marked joins", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const sec = document.querySelector("[aria-labelledby=steps-h]"), ol = sec.querySelector(".steps"), wrap = sec.querySelector(":scope > .wrap").getBoundingClientRect();
    const strip = getComputedStyle(ol, "::before"), box = ol.getBoundingClientRect(), plus = getComputedStyle(ol, "::after");
    const lis = [...ol.children];
    return {
      strip: [strip.borderTopWidth, strip.borderBottomWidth],
      left: Math.round(box.left + parseFloat(strip.left)), right: Math.round(box.right - parseFloat(strip.right)), frameL: Math.round(wrap.left), frameR: Math.round(wrap.right),
      plus: (plus.backgroundImage.match(/svg\+xml/g) || []).length,
      plusBox: [Math.round(box.left + parseFloat(plus.left) + 5.5), Math.round(box.left + parseFloat(plus.left) + parseFloat(plus.width) - 5.5)],
      dividers: lis.slice(1).map((li) => Math.round(li.getBoundingClientRect().left)),
      cells: lis.map((li) => [getComputedStyle(li).borderLeftWidth, getComputedStyle(li).borderTopWidth, getComputedStyle(li).borderTopLeftRadius, getComputedStyle(li).backgroundColor]),
      lastRight: getComputedStyle(lis[2]).borderRightWidth,
      edgePlus: [lis[0], lis[2]].map((li) => (getComputedStyle(li, "::after").backgroundImage.match(/svg\+xml/g) || []).length),
      runPlus: (getComputedStyle(lis[2].querySelector(".cmd"), "::after").backgroundImage.match(/svg\+xml/g) || []).length,
    };
  });
  assert.deepEqual(r.strip, ["1px", "1px"], "no hairlines above and below the steps");
  assert.ok(Math.abs(r.left - r.frameL) <= 1 && Math.abs(r.right - r.frameR) <= 1, `strip runs ${r.left} to ${r.right}, frame ${r.frameL} to ${r.frameR}`);
  assert.deepEqual(r.cells, [["1px", "0px", "0px", "rgba(0, 0, 0, 0)"], ["1px", "0px", "0px", "rgba(0, 0, 0, 0)"], ["1px", "0px", "0px", "rgba(0, 0, 0, 0)"]], "the steps are still cards, or the strip has no left edge");
  assert.equal(r.lastRight, "1px", "the strip has no right edge");
  assert.deepEqual(r.edgePlus, [1, 1], "no plus marks at the strip's top corners");
  assert.equal(r.runPlus, 6, "no plus marks where the right edge crosses the command strip");
  assert.equal(r.plus, 4, "not four plus marks");
  r.plusBox.forEach((x, i) => assert.ok(Math.abs(x - r.dividers[i]) <= 1, `plus mark at ${x}, divider at ${r.dividers[i]}`));
  await context.close();
});

for (const scheme of ["light", "dark"]) test(`home trust band on a laptop (${scheme}): the facts in a hairline grid, plus marks at the ten marked joins, no teal lines, band colours`, async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, colorScheme: scheme });
  const r = await page.evaluate(() => {
    const band = document.querySelector("section.band"), sheet = band.querySelector(".sheet"), facts = band.querySelector(".facts");
    const ps = (el, which) => getComputedStyle(el, which);
    const plus = (cs) => (cs.backgroundImage.match(/svg\+xml/g) || []).length;
    const wrap = band.querySelector(":scope > .wrap").getBoundingClientRect(), sb = sheet.getBoundingClientRect(), lines = ps(sheet, "::before");
    const cells = [...facts.children];
    return {
      sheet: [ps(sheet).borderTopWidth, ps(sheet).borderTopLeftRadius],
      lines: [lines.borderTopWidth, lines.borderBottomWidth],
      left: Math.round(sb.left + parseFloat(lines.left)), right: Math.round(sb.right - parseFloat(lines.right)), frameL: Math.round(wrap.left), frameR: Math.round(wrap.right),
      outer: [ps(facts).borderLeftWidth, ps(facts).borderRightWidth],
      cellLeft: cells.map((c) => ps(c).borderLeftWidth), cellBottom: cells.map((c) => ps(c).borderBottomWidth),
      teal: cells.some((c) => ps(c).borderLeftColor === ps(document.querySelector(".band a")).color && ps(c).borderLeftWidth !== "0px"),
      cornerPlus: plus(ps(facts, "::after")), cellPlus: cells.map((c) => plus(ps(c, "::after"))), rightMidPlus: plus(ps(cells[2], "::before")),
      colours: { dt: ps(facts.querySelector("dt")).color, h2: ps(band.querySelector("h2")).color, dd: ps(facts.querySelector("dd")).color, intro: ps(band.querySelector(".intro")).color },
    };
  });
  assert.deepEqual(r.sheet, ["0px", "0px"], "the sheet is still a card");
  assert.deepEqual(r.lines, ["1px", "1px"], "no lines above and below the facts");
  assert.ok(Math.abs(r.left - r.frameL) <= 1 && Math.abs(r.right - r.frameR) <= 1, `lines run ${r.left} to ${r.right}, frame ${r.frameL} to ${r.frameR}`);
  assert.deepEqual(r.outer, ["1px", "1px"], "no lines down the sheet's edges");
  assert.deepEqual(r.cellLeft, ["0px", "1px", "1px", "0px", "1px", "1px"], "no dividers between the columns");
  assert.deepEqual(r.cellBottom, ["1px", "1px", "1px", "0px", "0px", "0px"], "no line between the rows");
  assert.ok(!r.teal, "a teal line is still there");
  assert.equal(r.cornerPlus, 4, "no plus marks at the sheet's corners");
  assert.deepEqual(r.cellPlus, [1, 2, 2, 0, 1, 1], "plus marks are not at the column dividers' joins and the middle line's left end");
  assert.equal(r.rightMidPlus, 1, "no plus mark where the middle line meets the sheet's right edge");
  assert.equal(r.colours.dt, r.colours.h2, "fact titles are not in the band's heading colour");
  assert.equal(r.colours.dd, r.colours.intro, "fact text is not in the band's text colour");
  await context.close();
});

test("home setup on a laptop: the two commands sit in a hairline strip from the first divider to the frame", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const sec = document.querySelector("[aria-labelledby=steps-h]"), wrap = sec.querySelector(":scope > .wrap").getBoundingClientRect();
    const lis = [...sec.querySelectorAll(".steps > li")];
    const cmds = lis.map((li) => li.querySelector(".cmd")).filter(Boolean);
    const ps = (el, which) => getComputedStyle(el, which);
    return {
      n: cmds.length,
      cells: cmds.map((c) => [ps(c).borderLeftWidth, ps(c).borderRightWidth, ps(c).borderTopWidth, ps(c).borderTopLeftRadius]),
      lines: cmds.map((c) => [ps(c, "::before").borderTopWidth, ps(c, "::before").borderBottomWidth]),
      plus: cmds.map((c) => (ps(c, "::after").backgroundImage.match(/svg\+xml/g) || []).length),
      start: Math.round(cmds[0].getBoundingClientRect().left + parseFloat(ps(cmds[0], "::before").left)), divider: Math.round(lis[1].getBoundingClientRect().left),
      end: Math.round(cmds[1].getBoundingClientRect().right - parseFloat(ps(cmds[1], "::before").right)), frame: Math.round(wrap.right),
      tops: cmds.map((c) => Math.round(c.getBoundingClientRect().top)),
    };
  });
  assert.equal(r.n, 2);
  assert.deepEqual(r.cells, [["1px", "1px", "0px", "0px"], ["1px", "1px", "0px", "0px"]], "the commands are still boxes");
  assert.deepEqual(r.lines, [["1px", "1px"], ["1px", "1px"]], "no lines above and below the commands");
  assert.deepEqual(r.plus, [4, 6], "no plus marks at the commands' corners (the last also marks the strip's right edge)");
  assert.ok(Math.abs(r.start - r.divider) <= 1, `the strip starts at ${r.start}, the first divider is at ${r.divider}`);
  assert.ok(Math.abs(r.end - r.frame) <= 1, `the strip ends at ${r.end}, the frame is at ${r.frame}`);
  assert.equal(r.tops[0], r.tops[1], "the commands are not on one line");
  await context.close();
});

test("home embed section on a laptop: a centre line, the buttons and the command in hairline strips, plus marks at their corners", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const sec = document.querySelector("#visual"), wrap = sec.querySelector(":scope > .wrap"), wb = wrap.getBoundingClientRect();
    const ps = (el, which) => getComputedStyle(el, which);
    const plus = (cs) => (cs.backgroundImage.match(/svg\+xml/g) || []).length;
    const col2 = sec.querySelector(".visual-steps").getBoundingClientRect(), centre = ps(wrap, "::after");
    const centreX = Math.round(col2.left + parseFloat(centre.left));
    const actions = sec.querySelector(".actions"), ab = actions.getBoundingClientRect(), al = ps(actions, "::before");
    const btns = [...actions.querySelectorAll(".btn")];
    const cmd = sec.querySelector(".cmd"), cb = cmd.getBoundingClientRect(), cl = ps(cmd, "::before");
    return {
      centre: [centre.borderLeftWidth, Math.round(parseFloat(centre.height)), Math.round(sec.getBoundingClientRect().height)],
      centreX, frameL: Math.round(wb.left), frameR: Math.round(wb.right),
      actions: [al.borderTopWidth, al.borderBottomWidth, Math.round(ab.left + parseFloat(al.left)), Math.round(ab.right - parseFloat(al.right))],
      btns: btns.map((b) => [ps(b).borderLeftWidth, ps(b).borderRightWidth, ps(b).borderTopWidth, ps(b).borderTopLeftRadius]), btnPlus: btns.map((b) => plus(ps(b, "::after"))),
      cmd: [ps(cmd).borderLeftWidth, ps(cmd).borderRightWidth, ps(cmd).borderTopWidth, ps(cmd).borderTopLeftRadius], cmdPlus: plus(ps(cmd, "::after")),
      cmdLines: [cl.borderTopWidth, cl.borderBottomWidth, Math.round(cb.left + parseFloat(cl.left)), Math.round(cb.right - parseFloat(cl.right))],
      cols: [Math.round(sec.querySelector(".visual > div").getBoundingClientRect().width), Math.round(col2.width)],
    };
  });
  assert.equal(r.centre[0], "1px", "no centre line");
  assert.ok(Math.abs(r.cols[0] - r.cols[1]) <= 1, `columns are ${r.cols[0]}px and ${r.cols[1]}px`);
  assert.ok(Math.abs(r.centre[1] - r.centre[2]) <= 1, `centre line is ${r.centre[1]}px tall in a ${r.centre[2]}px section`);
  assert.deepEqual(r.actions.slice(0, 2), ["1px", "1px"], "no lines above and below the buttons");
  assert.ok(Math.abs(r.actions[2] - r.frameL) <= 1 && Math.abs(r.actions[3] - r.centreX) <= 1, `button strip runs ${r.actions[2]} to ${r.actions[3]}, frame ${r.frameL}, centre ${r.centreX}`);
  assert.deepEqual(r.btns, [["1px", "1px", "0px", "0px"], ["0px", "1px", "0px", "0px"]], "the buttons are not cells of the strip");
  assert.deepEqual(r.btnPlus, [4, 2], "plus marks are not at the buttons' corners");
  assert.deepEqual(r.cmd, ["1px", "1px", "0px", "0px"], "the command is not a cell of its strip");
  assert.equal(r.cmdPlus, 4, "no plus marks at the command's corners");
  assert.deepEqual(r.cmdLines.slice(0, 2), ["1px", "1px"], "no lines above and below the command");
  assert.ok(Math.abs(r.cmdLines[2] - r.centreX) <= 1 && Math.abs(r.cmdLines[3] - r.frameR) <= 1, `command strip runs ${r.cmdLines[2]} to ${r.cmdLines[3]}, centre ${r.centreX}, frame ${r.frameR}`);
  await context.close();
});

test("problems and samples on a laptop: cells at the left edge draw the frame line over their drawings and screenshots", async () => {
  const { page, context } = await open("/problems/", { viewport: { width: 1440, height: 900 } });
  const left = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((el) => getComputedStyle(el).borderLeftWidth), sel);
  assert.deepEqual(await left("main .qs.cards > li:nth-child(3n + 1)"), ["1px", "1px"], "problems: no line at the left edge");
  await page.goto(page.url().replace("/problems/", "/samples/"));
  assert.deepEqual(await left("main .sgrid > :is(.a-b1, .a-s3, .a-s4)"), ["1px", "1px", "1px"], "samples: no line at the left edge");
  await context.close();
});

test("problems page on a laptop: hovering a card tints the whole cell, drawing included", async () => {
  const { page, context } = await open("/problems/", { viewport: { width: 1440, height: 900 } });
  const bg = () => page.evaluate(() => { const li = document.querySelector("main .qs.cards > li"); return [getComputedStyle(li).backgroundColor, getComputedStyle(li.querySelector(".la")).backgroundColor]; });
  const [cellBefore, artBefore] = await bg();
  await page.hover("main .qs.cards > li:first-child h2");
  await page.waitForTimeout(250);
  const [cellAfter, artAfter] = await bg();
  assert.notEqual(cellAfter, cellBefore, "the cell does not change on hover");
  assert.equal(artAfter, cellAfter, "the drawing panel does not take the hover tint");
  await context.close();
});

for (const w of [1440, 390]) {
  test(`problems page at ${w}px: clicking a card's drawing opens its page`, async () => {
    const { page, context } = await open("/problems/", { viewport: { width: w, height: 900 } });
    const box = await page.locator("main .qs.cards > li:nth-child(2) svg.la").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); // the card's link covers the drawing
    await page.waitForURL("**/power-bi-impact-analysis-rename-delete/");
    await context.close();
  });
}

test("samples page on a laptop: each screenshot has space above and beside it, lined up with the card's text", async () => {
  const { page, context } = await open("/samples/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => [...document.querySelectorAll("main .scard")].map((c) => {
    const card = c.getBoundingClientRect(), img = c.querySelector(".shot img").getBoundingClientRect(), h = c.querySelector("h2").getBoundingClientRect();
    const txt = c.querySelector(".scard-txt"), ts = getComputedStyle(txt), tb = txt.getBoundingClientRect();
    return { top: Math.round(img.top - card.top), left: Math.round(img.left - card.left), right: Math.round(card.right - img.right),
      textLeft: Math.round(tb.left + parseFloat(ts.paddingLeft) - card.left), textRight: Math.round(card.right - (tb.right - parseFloat(ts.paddingRight))) };
  }));
  for (const c of r) {
    assert.ok(c.top >= 16, `only ${c.top}px above a screenshot`);
    assert.ok(Math.abs(c.left - c.textLeft) <= 1 && Math.abs(c.right - c.textRight) <= 2, `screenshot edges ${c.left}/${c.right}px, text ${c.textLeft}/${c.textRight}px`);
  }
  await context.close();
});

for (const [w, h, size] of [[1440, 900, 70], [1280, 800, 64]]) {
  test(`home hero at ${w}x${h}: the headline is ${size}px and the install row is still on screen`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    const r = await page.evaluate(() => ({ fs: parseFloat(getComputedStyle(document.querySelector(".hero h1")).fontSize), install: document.querySelector(".hero .install").getBoundingClientRect().bottom }));
    assert.ok(Math.abs(r.fs - size) <= 1, `headline is ${r.fs}px`);
    assert.ok(r.install <= h, `install row ends at ${r.install}px on a ${h}px screen`);
    await context.close();
  });
}

test("features page on a laptop: two columns of cells, the last one across both, screenshots inset and lined up with the text", async () => {
  const { page, context } = await open("/features/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const grid = document.querySelector("main .fgrid").getBoundingClientRect();
    return [...document.querySelectorAll("main .fcard")].map((c) => {
      const b = c.getBoundingClientRect(), img = c.querySelector(".shot img").getBoundingClientRect(), t = c.querySelector(".fcard-txt"), ts = getComputedStyle(t), tb = t.getBoundingClientRect();
      return { w: b.width / grid.width, top: Math.round(img.top - b.top), left: Math.round(img.left - b.left), textLeft: Math.round(tb.left + parseFloat(ts.paddingLeft) - b.left),
        plus: (getComputedStyle(c, "::before").backgroundImage.match(/svg\+xml/g) || []).length };
    });
  });
  assert.equal(r.length, 7);
  r.slice(0, 6).forEach((c, i) => assert.ok(Math.abs(c.w - 0.5) < 0.01, `card ${i} is ${(c.w * 100).toFixed(1)}% wide`));
  assert.ok(Math.abs(r[6].w - 1) < 0.01, "the last card does not span both columns");
  for (const c of r) {
    assert.ok(c.top >= 16, `only ${c.top}px above a screenshot`);
    assert.ok(Math.abs(c.left - c.textLeft) <= 1, `screenshot starts at ${c.left}px, text at ${c.textLeft}px`);
  }
  assert.deepEqual(r.map((c) => c.plus), [0, 2, 0, 2, 0, 2, 0], "plus marks are not at the column divider's joins");
  await context.close();
});

test("features page: clicking a card's screenshot opens its page, and hovering tints the card", async () => {
  const { page, context } = await open("/features/", { viewport: { width: 1440, height: 900 } });
  const before = await page.evaluate(() => getComputedStyle(document.querySelectorAll("main .fcard")[1]).backgroundColor);
  await page.hover("main .fcard:nth-child(2) h2");
  await page.waitForTimeout(250);
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.querySelectorAll("main .fcard")[1]).backgroundColor), before, "no hover tint");
  const box = await page.locator("main .fcard:nth-child(2) .shot img").boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForURL("**/features/lineage/");
  await context.close();
});

test("home hero panel: at least 24px between the question and the Upstream label", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const gap = await page.evaluate(() => Math.round(document.querySelector(".answer .up .flow-h").getBoundingClientRect().top - document.querySelector(".answer .q").getBoundingClientRect().bottom));
  assert.ok(gap >= 24, `${gap}px between the question and the diagram`);
  await context.close();
});

for (const u of ["/blog/impact-analysis-which-visuals-break/", "/power-bi-where-used/", "/features/lineage/"]) {
  test(`${u}: the side box shows the pip command, even after a reader picked uv elsewhere`, async () => {
    for (const [font, init] of [["default", ""], ["wide", WIDE_MONO]]) {
      const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } }, `${init} try { localStorage.setItem("trailsbi-installer", "uv"); } catch (e) {}`);
      const r = await page.evaluate(() => { const c = document.querySelector(".article-side .cmd code"); return { text: c.textContent.trim(), clipped: c.scrollWidth > c.clientWidth }; });
      assert.equal(r.text, "pip install trailsbi");
      assert.ok(!r.clipped, `${font} font: the command is cut off`);
      await context.close();
    }
  });
}

test("sample page on a laptop: an odd last view spans both columns, image at full width and the caption below", async () => {
  const { page, context } = await open("/samples/human-resources/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const g = document.querySelector("main .views").getBoundingClientRect(), f = [...document.querySelectorAll("main .views > figure")], last = f.at(-1);
    const fb = last.getBoundingClientRect(), fs = getComputedStyle(last), img = last.querySelector("img").getBoundingClientRect(), cap = last.querySelector("figcaption").getBoundingClientRect();
    return { n: f.length, last: fb.width / g.width, imgW: img.width, inner: fb.width - parseFloat(fs.paddingLeft) - parseFloat(fs.paddingRight), below: cap.top >= img.bottom };
  });
  assert.equal(r.n % 2, 1, "this test needs an odd number of views");
  assert.ok(Math.abs(r.last - 1) < 0.01, `the last view is ${(r.last * 100).toFixed(1)}% of the grid`);
  assert.ok(Math.abs(r.imgW - r.inner) <= 2, `the image is ${r.imgW}px in a ${r.inner}px cell`);
  assert.ok(r.below, "the caption is not below the image");
  await context.close();
});

for (const w of [320, 375, 414]) {
  test(`header at ${w}px: the Install button shows and the header fits on one row`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 800 } });
    const r = await page.evaluate(() => {
      const btn = document.querySelector(".top .btn-install"), b = btn.getBoundingClientRect(), wrap = document.querySelector(".top .wrap").getBoundingClientRect();
      const kids = [...document.querySelectorAll(".top .brand, .top .right > *")].filter((k) => getComputedStyle(k).display !== "none").map((k) => k.getBoundingClientRect());
      return { visible: getComputedStyle(btn).display !== "none" && b.width > 0, right: Math.max(...kids.map((k) => k.right)), wrapRight: wrap.right, tops: new Set(kids.map((k) => Math.round(k.top + k.height / 2))).size, scroll: document.documentElement.scrollWidth };
    });
    assert.ok(r.visible, "no Install button");
    assert.ok(r.right <= r.wrapRight + 0.5 && r.scroll <= w, `header runs to ${r.right}px on a ${w}px screen`);
    assert.equal(r.tops, 1, "the header wraps onto two rows");
    await context.close();
  });
}

for (const w of [390, 850]) {
  test(`home at ${w}px: every section has space above and below its content, and sections meet without gaps`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const secs = [...document.querySelectorAll("main > section")];
      const rows = secs.map((s) => {
        const b = s.getBoundingClientRect(), inner = s.querySelector(":scope > .wrap, :scope > .tour-stick > .wrap").getBoundingClientRect();
        return { id: s.getAttribute("aria-labelledby") ?? s.className, top: Math.round(inner.top - b.top), bottom: Math.round(b.bottom - inner.bottom), edge: [b.top, b.bottom] };
      });
      const foot = document.querySelector(".foot").getBoundingClientRect().top;
      return { rows, gaps: rows.slice(1).map((r, i) => Math.round(r.edge[0] - rows[i].edge[1])), footGap: Math.round(foot - rows.at(-1).edge[1]) };
    });
    for (const s of r.rows) {
      assert.ok(s.top >= 32, `${s.id}: ${s.top}px above its content`);
      assert.ok(s.bottom >= 32, `${s.id}: ${s.bottom}px below its content`);
    }
    assert.deepEqual(r.gaps, r.gaps.map(() => 0), `gaps between sections: ${r.gaps}`);
    assert.equal(r.footGap, 0, `${r.footGap}px between the last section and the footer`);
    await context.close();
  });
}

test("home on a laptop has a hairline frame with plus marks where the lines cross", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => [...document.querySelectorAll("main > section")].map((sec, i) => ({
    label: sec.getAttribute("aria-labelledby") ?? sec.className,
    frame: getComputedStyle(sec, "::before").borderLeftWidth,
    plus: i === 0 ? "svg+xml" : getComputedStyle(sec, "::after").backgroundImage,
  })));
  for (const s of r) {
    assert.equal(s.frame, "1px", `no frame line in ${s.label}`);
    assert.match(s.plus, /svg\+xml/, `no plus marks at the top of ${s.label}`);
  }
  await context.close();
});
