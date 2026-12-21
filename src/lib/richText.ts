/*
 * Formatted text edited in TinaCMS ("rich-text" fields: bold, italic, underline, links and three text sizes).
 * Tina has no underline: its "highlight" button is used for it (saved as <mark>…</mark>, shown underlined).
 *
 * Tina saves it in the JSON files as Markdown ("**bold**", "_italic_", "## big paragraph"…), and inside the
 * visual editor hands it over already parsed, as a tree. The site reads both: the Markdown is turned into
 * the same tree here (only the small subset the editor can produce), so one renderer draws them
 * (components/RichText.tsx). Older plain-text values are valid Markdown too.
 */

/** In the editor's tree, underline arrives as `highlight` (Tina's highlight button). */
export type RichLeaf = { type: "text"; text: string; bold?: boolean; italic?: boolean; underline?: boolean; highlight?: boolean };
export type RichInline = RichLeaf | { type: "break" } | { type: "a"; url: string; children: RichInline[] };
/** A paragraph ("p", or "h2"–"h4" for the sizes), or a bulleted list ("ul" → "li" → "lic" → inline). */
export type RichBlock = { type: string; children?: (RichInline | RichBlock)[] };
export type RichRoot = { type: "root"; children: RichBlock[] };
/** A rich-text field: Markdown (saved file) or the editor's tree (live editing). */
export type RichTextValue = string | RichRoot;

/** Paragraph sizes offered in Tina ("Heading 2/3/4" in its block menu) → CSS class suffix. */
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
  !value ? { type: "root", children: [] } : typeof value === "string" ? parseMarkdown(value) : value;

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

/** The text alone, without formatting (for alt texts, labels in Tina's lists, aria-labels…). */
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
