import { Link, useParams } from "react-router";
import { sb, useServices, type MediaItem, type ServiceOption } from "../content";
import { slugify } from "../lib/text";
import { isEmptyRich, richToPlain } from "../lib/richText";
import RichText from "../components/RichText";
import { resolveService } from "../lib/services";
import PhotoList from "../components/PhotoList";
import styles from "./ServicesPage.module.css";

/*
 * Computers: every category in a column (its name, its options and, if it has one, its text, small and
 * right-aligned). A category with real options (Papelería) links each option; any other category is one link
 * as a whole (clicking anywhere in its column). Below the columns:
 *   /servicios                     → the general illustrations (Storyblok → Servicios → "Vídeos y fotos de la
 *                                    página general"), zigzagging
 *   /servicios/:category[/:sub]    → the chosen option's or category's photos instead, large, one under another
 *                                    and aligned with the columns; the chosen one is bold in the columns
 *
 * Phones:
 *   /servicios                  → every category with all its options, zigzagging around a vertical line
 *                                 (beige page, see Layout); a category with real options is only a heading
 *                                 (its options are the links; informative options all go to the category)
 *   /servicios/:category[/:sub] → that category's or option's text and photos
 */
export default function ServicesPage() {
  const params = useParams();
  const services = useServices();
  const { categories, category, sub, selected, mobileSource, notFound, view } = resolveService(
    params.category,
    params.sub,
    services,
  );
  const catPath = (title: string) => `/servicios/${slugify(title)}`;
  const media = (services.media ?? []).filter((m) => m.file);

  return (
    <article className={`${styles.page} ${view === "list" ? styles.listView : styles.detailView}`} {...sb(services)}>
      <h1 className="visually-hidden">servicios{category ? ` · ${category.title}` : ""}{sub ? ` · ${sub.title}` : ""}</h1>

      {/* Computers: the overview */}
      <section className={styles.overview} aria-label="Servicios">
        <div className={styles.columns}>
          {categories.map((c) => {
            // Real options (Papelería): each option is a link. Otherwise the whole column is one link.
            const optionPages = (c.subcategories?.length ?? 0) > 0 && !c.optionsInfoOnly;
            const isCurrent = category?.title === c.title;
            return (
              <div key={c.title} className={`${styles.column} ${optionPages ? "" : styles.columnLink}`} {...sb(c)}>
                <h2 className={styles.columnTitle}>
                  {optionPages ? (
                    c.title
                  ) : (
                    <Link to={catPath(c.title)} className={styles.stretched} aria-current={isCurrent ? "page" : undefined}>
                      {c.title}
                    </Link>
                  )}
                </h2>
                {(c.subcategories?.length ?? 0) > 0 && (
                  <ul role="list" className={styles.columnOptions}>
                    {c.subcategories!.map((s) => (
                      <li key={s.title}>
                        {optionPages ? (
                          <Link
                            to={`${catPath(c.title)}/${slugify(s.title)}`}
                            aria-current={isCurrent && sub?.title === s.title ? "page" : undefined}
                          >
                            {s.title}
                          </Link>
                        ) : (
                          s.title
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {!isEmptyRich(c.description) && (
                  <div className={styles.columnText}>
                    <RichText value={c.description} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {selected ? (
          <SelectedPhotos key={params.category + "/" + params.sub} option={selected} showText={selected === sub} />
        ) : (
          media.length > 0 && (
            <div className={styles.illustrations}>
              {media.map((m, i) => (
                <Media key={i} item={m} />
              ))}
            </div>
          )
        )}
      </section>

      {/* Phones: every category and option */}
      <nav aria-label="Servicios" className={styles.mobileList}>
        <ul role="list">
          {categories.map((c) => (
            <li key={c.title} className={styles.mobileCategory} {...sb(c)}>
              {(c.subcategories?.length ?? 0) > 0 && !c.optionsInfoOnly ? (
                <h2 className={`t-name ${styles.mobileTitle}`}>{c.title}</h2>
              ) : (
                <Link to={catPath(c.title)} className={`t-name ${styles.mobileTitle}`}>
                  {c.title}
                </Link>
              )}
              {(c.subcategories?.length ?? 0) > 0 && (
                <ul role="list" className={styles.mobileSubs}>
                  {c.subcategories!.map((s) => (
                    <li key={s.title} {...sb(s)}>
                      <Link
                        to={c.optionsInfoOnly ? catPath(c.title) : `${catPath(c.title)}/${slugify(s.title)}`}
                        className="t-lead"
                      >
                        {s.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>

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

/**
 * Computers: the chosen option's or category's photos with their captions, one under another, large.
 * `showText`: an option's text goes above them (a category's text is already in its column).
 */
function SelectedPhotos({ option, showText }: { option: ServiceOption; showText: boolean }) {
  const items = (option.items ?? []).filter((item) => item.image);
  return (
    <div className={styles.selected}>
      {showText && !isEmptyRich(option.description) && (
        <div className={`${styles.columnText} ${styles.selectedText}`}>
          <RichText value={option.description} />
        </div>
      )}
      <div className={styles.selectedPhotos}>
        {items.map((item, i) => (
          <figure key={i} className={styles.selectedPhoto} {...sb(item)}>
            <img src={item.image} alt={item.alt ?? richToPlain(item.caption)} loading={i < 2 ? "eager" : "lazy"} />
            {!isEmptyRich(item.caption) && (
              <figcaption className="t-caption">
                <RichText inline value={item.caption} />
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </div>
  );
}

/** Italic text above the photos (phones only, unless "Mostrar el texto también en móvil" is unticked). */
function Description({ option }: { option?: ServiceOption }) {
  const text = option?.description;
  if (isEmptyRich(text) || option?.descriptionOnPhones === false) return null; // unticked in Storyblok: computers only
  return (
    <div className={styles.description}>
      <RichText value={text} />
    </div>
  );
}
