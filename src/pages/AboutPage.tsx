import type { CSSProperties } from "react";
import { sb, useAbout } from "../content";
import Slideshow from "../components/Slideshow";
import { isEmptyRich } from "../lib/richText";
import RichText from "../components/RichText";
import styles from "./AboutPage.module.css";

/**
 * "sobre rupit": one text column on the left (heading + paragraphs at the top, closing line at the bottom),
 * square photo on the right that changes every few seconds.
 * Phones: wide photo on top, then the same single text column, centred.
 */
export default function AboutPage() {
  const about = useAbout();
  return (
    <article className={styles.about} {...sb(about)}>
      <h1 className="visually-hidden">sobre rupit</h1>

      <div
        className={styles.text}
        style={about.lineHeight ? ({ "--about-leading": about.lineHeight } as CSSProperties) : undefined}
      >
        <div className={`t-lead ${styles.intro}`}>
          {!isEmptyRich(about.heading) && (
            <h2 className={styles.heading}>
              <RichText inline value={about.heading} />
            </h2>
          )}
          <RichText value={about.intro} />
        </div>

        <div className={styles.bottom}>
          {!isEmptyRich(about.closing) && <RichText value={about.closing} blockClassName={() => styles.closing} />}
        </div>
      </div>

      <Slideshow images={about.gallery ?? []} className={styles.photo} />
    </article>
  );
}
