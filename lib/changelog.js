// A release's text in CHANGELOG.md as the changelog page shows it: each change that starts with bold text is an
// entry with that as its title, and the others are lists. A change gets the image whose `start` it starts with.
import markdownIt from "markdown-it";

const md = markdownIt({ html: false, linkify: true });
const plain = (inline) => inline.children.map((t) => (t.type.endsWith("break") ? " " : t.content)).join("").trim();
const render = (tokens) => md.renderer.render(tokens, md.options, {});
/** The parts of an item's first line, when it starts with bold text. */
const bold = (item) => {
  const parts = (item[1]?.children ?? []).filter((t, i) => i || t.content || t.type !== "text");
  return parts[0]?.type === "strong_open" ? parts : null;
};
// A list hides its items' paragraphs. Outside a list, the item's own is a paragraph again.
const loose = (item) => item.map((t) => (t.type.startsWith("paragraph") && t.level === item[0].level ? Object.assign(t, { hidden: false }) : t));

/** The items of the list that opens at `i`, each as its tokens, and where the list ends. */
function listItems(tokens, i) {
  const items = [], level = tokens[i].level;
  let end = i + 1;
  for (; !(tokens[end].type === "bullet_list_close" && tokens[end].level === level); end++) {
    const t = tokens[end];
    if (t.type === "list_item_open" && t.level === level + 1) items.push([]);
    else if (t.type !== "list_item_close" || t.level !== level + 1) items.at(-1).push(t);
  }
  return { items, end };
}

/** Takes the title off an item that starts with bold text. */
function takeTitle(item) {
  const parts = bold(item), close = parts.findIndex((t) => t.type === "strong_close");
  const title = parts.slice(1, close), rest = parts.slice(close + 1);
  if (title.at(-1)?.type === "text") title.at(-1).content = title.at(-1).content.replace(/\.$/, "");
  const goesOn = /^ [a-z]/.test(rest[0]?.content ?? ""); // "**Scope** groups models": one sentence
  if (rest[0]?.type === "text") rest[0].content = rest[0].content.replace(/^[:.]?\s*/, "");
  item[1].children = goesOn ? [...title, Object.assign(rest[0], { content: " " + rest[0].content }), ...rest.slice(1)] : rest;
  return { title: title.map((t) => t.content).join(""), titleHtml: md.renderer.renderInline(title, md.options, {}) };
}

/**
 * @param {string} body  a release's text
 * @param {object[]} images  { start, file, alt, width, height }
 * @returns {object[]} { title?, titleHtml?, html, image? } in order
 */
export function changes(body, images) {
  const tokens = md.parse(body, {}), out = [];
  let list = null; // the list of changes without a title that is being filled
  const add = (entry) => { list = null; out.push(entry); };

  function change(item) {
    const text = item[1]?.type === "inline" ? plain(item[1]) : "";
    const image = images.find((i) => text.startsWith(i.start));
    if (bold(item)) return add({ ...takeTitle(item), html: render(loose(item)), image });
    const at = item.findIndex((t) => t.type === "bullet_list_open");
    const inner = at < 0 ? [] : listItems(item, at).items;
    if (inner.some(bold)) {
      add({ html: render(loose(item.slice(0, at))) });
      return inner.forEach(change);
    }
    if (image) return add({ html: render(loose(item)), image });
    if (!list) out.push((list = { items: [] }));
    return list.items.push(render(item));
  }

  for (let i = 0; i < tokens.length; i++) {
    let end;
    if (tokens[i].type === "bullet_list_open") {
      const found = listItems(tokens, i);
      found.items.forEach(change);
      end = found.end;
    } else {
      end = tokens.findIndex((t, k) => k > i && t.level === tokens[i].level && t.nesting === -1);
      add({ html: render(tokens.slice(i, end + 1)) });
    }
    i = end;
  }
  return out.map((e) => (e.items ? { html: `<ul>\n${e.items.map((x) => `<li>${x.trim()}</li>\n`).join("")}</ul>` } : e));
}

/** A release's changes, with the images for it, and an id for each that has a title. */
export function releaseChanges(release, images) {
  const mine = images.filter((i) => !i.version || i.version === release.version);
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return changes(release.body, mine).map((c) => (c.title ? { ...c, id: `${release.anchor}-${slug(c.title)}` } : c));
}
