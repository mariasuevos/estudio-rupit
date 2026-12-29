/*
 * Formatted text edited in Storyblok ("Richtext" fields: bold, italic, underline, links, lists and a font size
 * in points for any words, chosen in the "Style" menu of the editor's toolbar).
 *
 * Storyblok saves it as a JSON document ({ type: "doc", content: [...] }). It is turned here into a simpler
 * tree that one renderer draws (components/RichText.tsx). Markdown strings ("**bold**", "## big paragraph"…,
 * the format of the old TinaCMS content) are still read too: the migration script uses that to convert them.
 */

/**
 * Font sizes offered in Storyblok's Style menu. Storyblok saves the class "rich-size-14"; typography.css gives
 * each one its size. Keep this list, schema.mjs and typography.css in sync.
 */
export const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72] as const;

/** A size as the class suffix the site uses: "size-14" (Style menu) or "lg" / "md" / "sm" (whole paragraphs). */
export type Size = string;
/** "rich-size-14" → "size-14"; anything else → undefined. */
const sizeFromClass = (cls: string): Size | undefined => /^rich-(size-\d+|lg|md|sm)$/.exec(cls)?.[1];

/** In the old TinaCMS tree, underline arrived as `highlight`. */
export type RichLeaf = {
  type: "text";
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  highlight?: boolean;
  size?: Size;
};
export type RichInline = RichLeaf | { type: "break" } | { type: "a"; url: string; children: RichInline[] };
/**
 * A paragraph ("p", or "h2"–"h4" for a whole paragraph's size), or a bulleted list ("ul" → "li" → "lic" → inline).
 * align: the alignment chosen in the editor for that paragraph (undefined = the page's usual one).
 */
export type Align = "left" | "center" | "right" | "justify";
export type RichBlock = { type: string; align?: Align; children?: (RichInline | RichBlock)[] };
const ALIGNS = new Set(["left", "center", "right", "justify"]);
export type RichRoot = { type: "root"; children: RichBlock[] };

/** Storyblok's rich-text JSON (only what the site reads). */
export type SbRichNode = {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: SbRichNode[];
};
export type SbRichDoc = { type: "doc"; content?: SbRichNode[] };

/** A rich-text field: Storyblok's JSON, Markdown, or the tree itself. */
export type RichTextValue = string | RichRoot | SbRichDoc;

/** Whole-paragraph sizes ("##", "###", "####" in Markdown; headings 2–4 in Storyblok) → CSS class suffix. */
export const SIZES: Record<string, string> = { h2: "lg", h3: "md", h4: "sm" };

/** Markdown → tree. Blocks: paragraphs (blank line between them), "## / ### / ####" sizes and "- " lists. */
export function parseMarkdown(markdown: string): RichRoot {
  const blocks = markdown
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((b) => b.replace(/(\\|\s)+$/, "").trim()) // a line break at the very end of a paragraph shows nothing
    .filter(Boolean)
    .map((block): RichBlock => {
      const lines = block.split("\n");
      if (lines.every((l) => /^[-*+]\s+/.test(l))) {
        const items = lines.map((l) => ({
          type: "li",
          children: [{ type: "lic", children: parseInline(l.replace(/^[-*+]\s+/, "")) }],
        }));
        return { type: "ul", children: items };
      }
      const heading = /^(#{2,4})\s+([\s\S]*)$/.exec(block);
      return heading
        ? { type: `h${heading[1].length}`, children: parseInline(heading[2]) }
        : { type: "p", children: parseInline(block) };
    });
  return { type: "root", children: blocks };
}

type Marks = { bold?: boolean; italic?: boolean; underline?: boolean };

/** Inline Markdown: \escapes, **bold**, _italic_ / *italic*, <mark>/<u> underline, [link](url), line breaks. */
function parseInline(text: string, marks: Marks = {}): RichInline[] {
  const out: RichInline[] = [];
  let buffer = "";
  const flush = () => {
    if (buffer) out.push({ type: "text", text: buffer, ...marks });
    buffer = "";
  };

  for (let i = 0; i < text.length; ) {
    const rest = text.slice(i);

    // Line break: "\" or two spaces at the end of a line, or a plain new line
    const lineBreak = /^(\\|  +)?\n/.exec(rest);
    if (lineBreak) {
      flush();
      out.push({ type: "break" });
      i += lineBreak[0].length;
      continue;
    }
    // Escaped character: "\[" → "["
    if (rest[0] === "\\" && rest.length > 1 && /[!-/:-@[-`{-~]/.test(rest[1])) {
      buffer += rest[1];
      i += 2;
      continue;
    }
    // Underline: Tina's highlight (<mark …>…</mark>) or <u>…</u>
    const underline = /^<(mark|u)\b[^>]*>([\s\S]*?)<\/\1>/.exec(rest);
    if (underline) {
      flush();
      out.push(...parseInline(underline[2], { ...marks, underline: true }));
      i += underline[0].length;
      continue;
    }
    // Link
    const link = /^\[((?:\\.|[^\]\\])*)\]\(([^)\s]*)\)/.exec(rest);
    if (link) {
      flush();
      out.push({ type: "a", url: link[2], children: parseInline(link[1], marks) });
      i += link[0].length;
      continue;
    }
    // Bold / italic (*** both): only when the same marker closes it later
    const marker = /^(\*\*\*|___)/.test(rest)
      ? rest.slice(0, 3)
      : /^(\*\*|__)/.test(rest)
        ? rest.slice(0, 2)
        : /^[*_]/.test(rest)
          ? rest[0]
          : "";
    if (marker) {
      const end = findClosing(text, i + marker.length, marker);
      if (end > i + marker.length) {
        flush();
        const inner = text.slice(i + marker.length, end);
        const nested =
          marker.length === 3
            ? { ...marks, bold: true, italic: true }
            : marker.length === 2
              ? { ...marks, bold: true }
              : { ...marks, italic: true };
        out.push(...parseInline(inner, nested));
        i = end + marker.length;
        continue;
      }
    }
    buffer += rest[0];
    i += 1;
  }
  flush();
  return out;
}

/** Position of the closing marker (skipping escapes and, for "*", the "**" of a nested bold). */
function findClosing(text: string, from: number, marker: string) {
  for (let j = from; j < text.length; j++) {
    if (text[j] === "\\") {
      j++;
      continue;
    }
    if (!text.startsWith(marker, j)) continue;
    if (marker.length < 3 && text[j + marker.length] === marker[0]) {
      j += marker.length; // part of a longer marker
      continue;
    }
    if (marker.length === 1 && text[j + 1] === marker) {
      j++; // part of a double marker
      continue;
    }
    return j;
  }
  return -1;
}

/** The tree of any rich-text value. */
export const toRichRoot = (value?: RichTextValue | null): RichRoot =>
  !value
    ? { type: "root", children: [] }
    : typeof value === "string"
      ? parseMarkdown(value)
      : value.type === "doc"
        ? fromStoryblok(value)
        : value;

/* ---------- Storyblok JSON ⇄ tree ---------- */

/** Storyblok's document → tree. Unknown nodes keep their text. */
export function fromStoryblok(doc: SbRichDoc): RichRoot {
  const inline = (nodes: SbRichNode[] = []): RichInline[] =>
    nodes.flatMap((n): RichInline[] => {
      if (n.type === "hard_break") return [{ type: "break" }];
      if (n.type !== "text") return inline(n.content);
      const leaf: RichLeaf = { type: "text", text: n.text ?? "" };
      let href: string | undefined;
      for (const m of n.marks ?? []) {
        if (m.type === "bold") leaf.bold = true;
        else if (m.type === "italic") leaf.italic = true;
        else if (m.type === "underline") leaf.underline = true;
        else if (m.type === "styled" || m.type === "textStyle") {
          const size = sizeFromClass(String(m.attrs?.class ?? ""));
          if (size) leaf.size = size;
        } else if (m.type === "link") href = linkHref(m.attrs ?? {});
      }
      return href ? [{ type: "a", url: href, children: [leaf] }] : [leaf];
    });
  /** Paragraphs inside a list item → one line each. */
  const itemInline = (item: SbRichNode): RichInline[] =>
    (item.content ?? []).flatMap((child, i): RichInline[] => [
      ...(i > 0 ? [{ type: "break" } as RichInline] : []),
      ...(child.type === "bullet_list" || child.type === "ordered_list"
        ? (child.content ?? []).flatMap((sub, j) => [...(j > 0 ? [{ type: "break" } as RichInline] : []), ...itemInline(sub)])
        : inline(child.content)),
    ]);
  // Text pasted from other programs can arrive inside tables or quotes: their paragraphs are shown one by one
  const CONTAINERS = new Set(["table", "tableRow", "tableCell", "tableHeader", "blockquote"]);
  const toBlocks = (nodes: SbRichNode[] = []): RichBlock[] =>
    nodes.flatMap((n): RichBlock[] => {
      if (CONTAINERS.has(n.type)) return toBlocks(n.content);
      if (n.type === "bullet_list" || n.type === "ordered_list") {
        return [
          {
            type: "ul",
            children: (n.content ?? []).map((item) => ({ type: "li", children: [{ type: "lic", children: itemInline(item) }] })),
          },
        ];
      }
      const level = Number(n.attrs?.level);
      const type = n.type === "heading" && SIZES[`h${level}`] ? `h${level}` : "p";
      const align = String(n.attrs?.textAlign ?? "");
      return [{ type, ...(ALIGNS.has(align) ? { align: align as Align } : {}), children: inline(n.content) }];
    });
  // Empty paragraphs are blank lines (Enter twice), except at the very start or end, where they show nothing
  const blocks = toBlocks(doc.content);
  while (blocks.length && isBlankBlock(blocks[0])) blocks.shift();
  while (blocks.length && isBlankBlock(blocks[blocks.length - 1])) blocks.pop();
  return { type: "root", children: blocks };
}

/** A paragraph with no visible text: shown as a blank line. */
export function isBlankBlock(block: RichBlock): boolean {
  if (block.type === "ul" || block.type === "ol") return false;
  return !(block.children ?? []).some((n) => {
    const node = n as RichInline;
    return node.type === "break" ? false : node.type === "a" || (node.type === "text" && node.text.trim() !== "");
  });
}

/** Where a link in Storyblok's editor goes: a web address, an e-mail or a page of the site. */
function linkHref(attrs: Record<string, unknown>): string {
  const href = String(attrs.href ?? "");
  const anchor = attrs.anchor ? `#${attrs.anchor}` : "";
  if (attrs.linktype === "email") return href.startsWith("mailto:") ? href : `mailto:${href}`;
  if (attrs.linktype === "story") return (href.startsWith("/") ? href : `/${href}`) + anchor;
  return href + anchor;
}

/** Tree → Storyblok's document (to move existing texts into Storyblok). Whole-paragraph sizes become the Style mark. */
export function toStoryblok(value?: RichTextValue | null): SbRichDoc {
  const root = toRichRoot(value);
  const inline = (nodes: RichInline[] = [], size?: string, href?: string): SbRichNode[] =>
    nodes.flatMap((n): SbRichNode[] => {
      if (n.type === "break") return [{ type: "hard_break" }];
      if (n.type === "a") return inline(n.children, size, n.url);
      if (!n.text) return [];
      const marks: NonNullable<SbRichNode["marks"]> = [];
      if (n.bold) marks.push({ type: "bold" });
      if (n.italic) marks.push({ type: "italic" });
      if (n.underline || n.highlight) marks.push({ type: "underline" });
      const cls = n.size ? `rich-${n.size}` : size;
      if (cls) marks.push({ type: "styled", attrs: { class: cls } });
      if (href) {
        const email = href.startsWith("mailto:");
        marks.push({
          type: "link",
          attrs: { href: email ? href.slice(7) : href, linktype: email ? "email" : "url", target: null, uuid: null, anchor: null },
        });
      }
      return [{ type: "text", text: n.text, ...(marks.length ? { marks } : {}) }];
    });
  const paragraph = (children: RichInline[], size?: string): SbRichNode => {
    const content = inline(children, size);
    return content.length ? { type: "paragraph", content } : { type: "paragraph" };
  };
  return {
    type: "doc",
    content: root.children.map((block) =>
      block.type === "ul" || block.type === "ol"
        ? {
            type: "bullet_list",
            content: (block.children as RichBlock[]).map((item) => ({
              type: "list_item",
              content: [paragraph(((item.children?.[0] as RichBlock)?.children ?? []) as RichInline[])],
            })),
          }
        : paragraph((block.children ?? []) as RichInline[], SIZES[block.type] && `rich-${SIZES[block.type]}`),
    ),
  };
}

/** True when the field has no visible text (empty, or only empty paragraphs). */
export function isEmptyRich(value?: RichTextValue | null): boolean {
  const hasText = (nodes: unknown[] = []): boolean =>
    nodes.some((n) => {
      const node = n as { text?: string; children?: unknown[] };
      return (node.text ?? "").trim() !== "" || hasText(node.children);
    });
  return !hasText(toRichRoot(value).children);
}

/** The first of several rich-text values that has some text. */
export const firstRich = (...values: (RichTextValue | null | undefined)[]): RichTextValue | undefined =>
  values.find((v) => !isEmptyRich(v)) ?? undefined;

/** The text alone, without formatting (for alt texts, aria-labels…). */
export function richToPlain(value?: RichTextValue | null): string {
  const text = (nodes: unknown[] = []): string =>
    nodes
      .map((n) => {
        const node = n as { type?: string; text?: string; children?: unknown[] };
        return node.type === "break" ? " " : (node.text ?? "") + text(node.children);
      })
      .join("");
  return toRichRoot(value)
    .children.map((block) => text(block.children))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
