import { sb, useAbout } from "../content";
import Slideshow from "../components/Slideshow";
import { isEmptyRich } from "../lib/richText";
import RichText from "../components/RichText";
import styles from "./AboutPage.module.css";

/**
 * "sobre rupit": text column on the left (heading + paragraphs at the top,
 * closing line + the two names at the bottom), square photo on the right
 * that changes every few seconds.
 * Phones: wide photo on top, then the text centred, with the two names side by side.
 */
export default function AboutPage() {
  const about = useAbout();
  return (
    <article className={styles.about} {...sb(about)}>
      <h1 className="visually-hidden">sobre rupit</h1>

      <div className={styles.text}>
        <div className={`t-lead ${styles.intro}`}>
          {!isEmptyRich(about.heading) && (
            <h2 className={styles.heading}>
              <RichText inline value={about.heading} />
            </h2>
          )}
          {/* Phones: the 1st and 2nd paragraphs go under the left and right names */}
          <RichText
            value={about.intro}
            blockClassName={(i) => (i === 0 ? styles.underLeft : i === 1 ? styles.underRight : undefined)}
          />
        </div>

        <div className={styles.bottom}>
          {!isEmptyRich(about.closing) && <RichText value={about.closing} blockClassName={() => styles.closing} />}
          {(!isEmptyRich(about.nameLeft) || !isEmptyRich(about.nameRight)) && (
            <div className={styles.names}>
              {!isEmptyRich(about.nameLeft) && (
                <p className={`t-name ${styles.name} ${styles.nameLeft}`}>
                  <RichText inline value={about.nameLeft} />
                </p>
              )}
              {!isEmptyRich(about.nameRight) && (
                <p className={`t-name ${styles.name} ${styles.nameRight}`}>
                  <RichText inline value={about.nameRight} />
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <Slideshow images={about.gallery ?? []} className={styles.photo} />
    </article>
  );
}
