import type { RichTextValue } from "../lib/richText";
import RichText from "./RichText";
import styles from "./PageIntro.module.css";

/** Italic intro text at the top-right of a page (servicios, proyectos). */
export default function PageIntro({ text }: { text?: RichTextValue }) {
  return (
    <header className={`t-lead ${styles.intro}`}>
      <RichText value={text} />
    </header>
  );
}
