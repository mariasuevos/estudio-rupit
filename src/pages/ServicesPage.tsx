import { useParams } from "react-router";
import { sb, useServices, type MediaItem, type ServiceOption } from "../content";
import { isEmptyRich } from "../lib/richText";
import RichText from "../components/RichText";
import { resolveService } from "../lib/services";
import PhotoList from "../components/PhotoList";
import flowerVideo from "../assets/video/flor-servicios.mp4";
import styles from "./ServicesPage.module.css";

/*
 * Computers: one overview page, nothing to click. Every category in a column (its name, its options and,
 * if it has one, its text, small and right-aligned); below, the general illustrations (Storyblok → Servicios →
 * "Vídeos y fotos de la página general"), zigzagging; at the bottom, the flower animation across the whole width
 * (in the code, not in Storyblok). Every /servicios/… URL shows this same overview.
 *
 * Phones:
 *   /servicios                  → every category with all its options, zigzagging around a vertical line
 *                                 (beige page, see Layout); plain text, nothing to click
 *   /servicios/:category[/:sub] → that category's or option's text and photos
 */
export default function ServicesPage() {
  const params = useParams();
  const services = useServices();
  const { categories, category, sub, mobileSource, notFound, view } = resolveService(
    params.category,
    params.sub,
    services,
  );
  const media = (services.media ?? []).filter((m) => m.file);

  return (
    <article className={`${styles.page} ${view === "list" ? styles.listView : styles.detailView}`} {...sb(services)}>
      <h1 className="visually-hidden">servicios{category ? ` · ${category.title}` : ""}{sub ? ` · ${sub.title}` : ""}</h1>

      {/* Computers: the overview */}
      <section className={styles.overview} aria-label="Servicios">
        <div className={styles.columns}>
          {categories.map((c) => (
            <div key={c.title} className={styles.column} {...sb(c)}>
              <h2 className={styles.columnTitle}>{c.title}</h2>
              {(c.subcategories?.length ?? 0) > 0 && (
                <ul role="list" className={styles.columnOptions}>
                  {c.subcategories!.map((s) => (
                    <li key={s.title}>{s.title}</li>
                  ))}
                </ul>
              )}
              {!isEmptyRich(c.description) && (
                <div className={styles.columnText}>
                  <RichText value={c.description} />
                </div>
              )}
            </div>
          ))}
        </div>

        {media.length > 0 && (
          <div className={styles.illustrations}>
            {media.map((m, i) => (
              <Media key={i} item={m} />
            ))}
          </div>
        )}

        {/* media: phones never download it (the overview is hidden there) */}
        <video className={styles.flower} autoPlay muted loop playsInline aria-hidden="true">
          <source src={flowerVideo} type="video/mp4" media="(min-width: 48rem)" />
        </video>
      </section>

      {/* Phones: every category and option (plain text, nothing to click) */}
      <section aria-label="Servicios" className={styles.mobileList}>
        <ul role="list">
          {categories.map((c) => (
            <li key={c.title} className={styles.mobileCategory} {...sb(c)}>
              <h2 className={`t-name ${styles.mobileTitle}`}>{c.title}</h2>
              {(c.subcategories?.length ?? 0) > 0 && (
                <ul role="list" className={styles.mobileSubs}>
                  {c.subcategories!.map((s) => (
                    <li key={s.title} {...sb(s)}>
                      <span className="t-lead">{s.title}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Phones: the chosen category's or option's text and photos */}
      {view === "detail" && (
        <div className={styles.detail} {...sb(mobileSource)}>
          {notFound ? (
            <p className="t-lead">No encontrado.</p>
          ) : (
            <>
              <Description option={mobileSource} />
              <PhotoList key={params.category + "/" + params.sub} items={mobileSource?.items ?? []} />
            </>
          )}
        </div>
      )}
    </article>
  );
}

const isVideo = (src: string) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(src);

/** An illustration of the overview: a photo, or a looping silent video. */
function Media({ item }: { item: MediaItem }) {
  return isVideo(item.file!) ? (
    <video className={styles.illustration} src={item.file} autoPlay muted loop playsInline aria-hidden="true" />
  ) : (
    <img className={styles.illustration} src={item.file} alt={item.alt ?? ""} loading="lazy" />
  );
}

/** Uppercase italic text above the photos (phones only, unless "Mostrar el texto también en móvil" is unticked). */
function Description({ option }: { option?: ServiceOption }) {
  const text = option?.description;
  if (isEmptyRich(text) || option?.descriptionOnPhones === false) return null; // unticked in Storyblok: computers only
  return (
    <div className={styles.description}>
      <RichText value={text} />
    </div>
  );
}
