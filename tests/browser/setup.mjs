// Shared setup for browser tests: a static server over _site and one Chromium instance.
import { before, after } from "node:test";
import { chromium } from "playwright";
import { startServer } from "../../tools/serve.mjs";

export const ctx = { base: "", browser: null };
let server;

before(async () => {
  server = await startServer(0);
  ctx.base = `http://127.0.0.1:${server.address().port}`;
  ctx.browser = await chromium.launch();
});

after(async () => {
  await ctx.browser?.close();
  await new Promise((r) => server.close(r));
});

/** Opens a page in a fresh context. Options go to browser.newContext. */
export async function open(path, options = {}, init = null) {
  const context = await ctx.browser.newContext({ viewport: { width: 1280, height: 900 }, ...options });
  if (init) await context.addInitScript(init);
  const p = await context.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(ctx.base + path);
  return { page: p, context, errors };
}
