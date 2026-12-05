import { Fragment, type ReactNode } from "react";
import { SIZES, toRichRoot, type RichInline, type RichTextValue } from "../lib/richText";

/**
 * Formatted text from TinaCMS (see lib/richText.ts). Every block is a <p> (a "size" is only a class:
 * rich-lg / rich-md / rich-sm, styled in typography.css); bold → <strong>, italic → <em>.
 * `blockClassName(i)` adds a class to the i-th paragraph (used by layouts that place paragraphs one by one).
 */
export default function RichText({
  value,
  blockClassName,
}: {
  value?: RichTextValue | null;
  blockClassName?: (index: number) => string | undefined;
}) {
  return (
    <>
      {toRichRoot(value).children.map((block, i) => {
        const classes = ["rich", SIZES[block.type] && `rich-${SIZES[block.type]}`, blockClassName?.(i)];
        return (
          <p key={i} className={classes.filter(Boolean).join(" ")}>
            <Inline nodes={block.children ?? []} />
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
        if (node.type === "break") return <br key={i} />;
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
        // A plain new line typed inside the text (Shift+Enter in the editor) is a line break too
        let content: ReactNode = node.text.split("\n").map((part, j) => (
          <Fragment key={j}>
            {j > 0 && <br />}
            {part}
          </Fragment>
        ));
        if (node.italic) content = <em>{content}</em>;
        if (node.bold) content = <strong>{content}</strong>;
        return <Fragment key={i}>{content}</Fragment>;
      })}
    </>
  );
}
