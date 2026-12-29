import { Fragment, type ReactNode } from "react";
import { SIZES, isBlankBlock, toRichRoot, type RichBlock, type RichInline, type RichTextValue } from "../lib/richText";

/**
 * Formatted text from Storyblok (see lib/richText.ts). Every block is a <p> or a bulleted list; bold → <strong>,
 * italic → <em>. A size is only a class, styled in typography.css: rich-size-14… (Storyblok's Style menu, for
 * any words) or rich-lg / rich-md / rich-sm (a whole paragraph).
 * `blockClassName(i)` adds a class to the i-th paragraph (used by layouts that place paragraphs one by one; blank
 * lines are not counted). An empty paragraph (Enter twice in the editor) is a blank line: <p class="rich-blank">.
 * `inline`: for short texts inside a heading, a button, a link…: no paragraphs, just the formatted words
 * (several paragraphs are joined with line breaks; a paragraph's size still applies).
 */
export default function RichText({
  value,
  blockClassName,
  inline = false,
}: {
  value?: RichTextValue | null;
  blockClassName?: (index: number) => string | undefined;
  inline?: boolean;
}) {
  if (inline) {
    return (
      <>
        {toRichRoot(value).children.map((block, i) => {
          const nodes = block.type === "ul" || block.type === "ol" ? (block.children as RichBlock[]).flatMap(listItemInline) : (block.children ?? []) as RichInline[];
          const size = SIZES[block.type];
          return (
            <Fragment key={i}>
              {i > 0 && <br />}
              {size ? (
                <span className={`rich-${size}`}>
                  <Inline nodes={nodes} />
                </span>
              ) : (
                <Inline nodes={nodes} />
              )}
            </Fragment>
          );
        })}
      </>
    );
  }
  let n = -1; // index among the paragraphs with text
  return (
    <>
      {toRichRoot(value).children.map((block, i) => {
        if (isBlankBlock(block)) {
          return (
            <p key={i} className="rich rich-blank" aria-hidden="true">
              <br />
            </p>
          );
        }
        n += 1;
        if (block.type === "ul" || block.type === "ol") {
          return (
            <ul key={i} className={["rich", "rich-list", blockClassName?.(n)].filter(Boolean).join(" ")}>
              {(block.children as RichBlock[]).map((item, j) => (
                <li key={j}>
                  <Inline nodes={listItemInline(item)} />
                </li>
              ))}
            </ul>
          );
        }
        const classes = ["rich", SIZES[block.type] && `rich-${SIZES[block.type]}`, blockClassName?.(n)];
        return (
          <p key={i} className={classes.filter(Boolean).join(" ")} style={block.align ? { textAlign: block.align } : undefined}>
            <Inline nodes={(block.children ?? []) as RichInline[]} />
          </p>
        );
      })}
    </>
  );
}

function Inline({ nodes }: { nodes: RichInline[] }) {
  return (
    <>
      {nodes.map((node, i) => {
        // The space before each line break lets a layout hide the breaks (br { display: none }) and keep words apart
        if (node.type === "break") return <Fragment key={i}> <br /></Fragment>;
        if (node.type === "a") {
          return (
            <a key={i} href={node.url}>
              <Inline nodes={node.children ?? []} />
            </a>
          );
        }
        if (node.type !== "text") {
          // Anything else the editor may produce: keep its text
          const children = (node as { children?: RichInline[] }).children;
          return children ? <Inline key={i} nodes={children} /> : null;
        }
        // A plain new line inside the text is a line break too
        let content: ReactNode = node.text.split("\n").map((part, j) => (
          <Fragment key={j}>
            {j > 0 && (
              <>
                {" "}
                <br />
              </>
            )}
            {part}
          </Fragment>
        ));
        if (node.size) content = <span className={`rich-${node.size}`}>{content}</span>;
        if (node.underline || node.highlight) content = <u className="rich-u">{content}</u>;
        if (node.italic) content = <em>{content}</em>;
        if (node.bold) content = <strong>{content}</strong>;
        return <Fragment key={i}>{content}</Fragment>;
      })}
    </>
  );
}

/** The text of a list item: wrapped in "lic" ("list item content"); a nested list is shown as more lines. */
function listItemInline(item: RichBlock): RichInline[] {
  return (item.children ?? []).flatMap((child, k): RichInline[] => {
    const node = child as RichBlock;
    if (node.type === "lic") return (node.children ?? []) as RichInline[];
    if (node.type === "ul" || node.type === "ol") {
      return (node.children as RichBlock[]).flatMap((sub) => [{ type: "break" } as RichInline, ...listItemInline(sub)]);
    }
    return k === 0 ? [child as RichInline] : [];
  });
}
