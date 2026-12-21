import { Link, useParams } from "react-router";
import { asset, useServices, type ServiceOption } from "../content";
import { slugify } from "../lib/text";
import { firstRich, isEmptyRich } from "../lib/richText";
import RichText from "../components/RichText";
import { resolveService } from "../lib/services";
import PhotoList from "../components/PhotoList";
import MediaLoop from "../components/MediaLoop";
import styles from "./ServicesPage.module.css";

/*
 * /servicios                         → general page: nothing selected, the general videos/photos
 * /servicios/:category               → that category's photos; if it has sub-options (Papelería, Escenografía),
 *                                      they unfold but none is selected and the general videos/photos stay
 * /servicios/:category/:sub          → a sub-option
 * Every category and sub-option has its own independent photo list (edited in TinaCMS → Servicios).
 * A category whose options are only informative (Escenografía, "Opciones solo informativas" in Tina) is a single
 * page with its own photos; its options are listed beside it as plain text, not links.
 * Computers: "estudio rupit" at the top-right with the chosen category's text under it; below, level with the end
 * of the vertical menu (or lower, if the text is long), the categories, options and photos (the general
 * videos/photos repeat until they reach the bottom of the screen). The page is always at least one screen tall,
 * so the footer is only seen after scrolling (and does not jump when a category unfolds).
 *
 * Phones: /servicios shows every category with all its options (beige page, see Layout); a category
 * with options is only a heading there (its options are the links; informative ones all go to the category);
 * any other page shows only that category's or option's text and photos — also a category with
 * sub-options, which on desktop unfolds them instead.
 */
export default function ServicesPage() {
  const params = useParams();
  const services = useServices();
  const { categories, category, subs, sub, selected, mobileSource, notFound, view } = resolveService(
    params.category,
    params.sub,
    services,
  );

  const catPath = (title: string) => `/servicios/${slugify(title)}`;
  // A sub-option's photos, or the category's (if it has no sub-options); with nothing selected, the general videos/photos
  const items = notFound ? [] : (selected?.items ?? []);
  const media = !notFound && !selected ? (services.media ?? []) : [];
  // Text at the top-right: the option's, else its category's, else the general one
  const text = notFound ? undefined : firstRich(sub?.description, category?.description, services.intro);
  const wordmark = `url(${asset("/brand/logo-texto-blanco.png")})`;

  return (
    <article className={`${styles.page} ${view === "list" ? styles.listView : styles.detailView}`}>
      <h1 className="visually-hidden">servicios{category ? ` · ${category.title}` : ""}{sub ? ` · ${sub.title}` : ""}</h1>

      {/* Phones only: every category and option, zigzagging around a vertical line */}
      <nav aria-label="Servicios" className={styles.mobileList}>
        <ul role="list">
          {categories.map((c) => (
            <li key={c.title} className={styles.mobileCategory}>
              {(c.subcategories?.length ?? 0) > 0 && !c.optionsInfoOnly ? (
                // With options: just a heading; its options are the links (informative options all link to the category)
                <h2 className={`t-name ${styles.mobileTitle}`}>{c.title}</h2>
              ) : (
                <Link to={catPath(c.title)} className={`t-name ${styles.mobileTitle}`}>
                  {c.title}
                </Link>
              )}
              {(c.subcategories?.length ?? 0) > 0 && (
                <ul role="list" className={styles.mobileSubs}>
                  {c.subcategories!.map((s) => (
                    <li key={s.title}>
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

      {/* Computers only: wordmark + the category's text, top-right */}
      <header className={styles.head}>
        <Link to="/" className={styles.wordmark} aria-label="estudio rupit — inicio">
          <span style={{ maskImage: wordmark, WebkitMaskImage: wordmark }} />
        </Link>
        {text && (
          <div className={`t-lead ${styles.intro}`}>
            <RichText value={text} />
          </div>
        )}
      </header>

      <div className={styles.grid}>
        <nav aria-label="Servicios" className={styles.categories}>
          <ul role="list">
            {categories.map((c) => (
              <li key={c.title}>
                <Link
                  to={catPath(c.title)}
                  className="t-name"
                  data-label={c.title}
                  aria-current={c === category ? "true" : undefined}
                >
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={category?.title ?? "Opciones"} className={styles.subcategories}>
          {category && subs.length > 0 && (
            <ul role="list">
              {subs.map((s) => (
                <li key={s.title}>
                  {category.optionsInfoOnly ? (
                    // Only informative: what the category includes, not a link
                    <span className={`t-lead ${styles.subLink}`}>{s.title}</span>
                  ) : (
                    <Link
                      to={`${catPath(category.title)}/${slugify(s.title)}`}
                      className={`t-lead ${styles.subLink}`}
                      data-label={s.title}
                      aria-current={s === sub ? "page" : undefined}
                    >
                      {s.title}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </nav>

        {/* Phones: a category with sub-options shows its own text and photos (desktop: the general videos/photos) */}
        {!notFound && !selected && mobileSource && (
          <div className={`${styles.photos} ${styles.mobileOnly}`}>
            <Description option={mobileSource} />
            <PhotoList key={params.category} items={mobileSource.items ?? []} />
          </div>
        )}

        <div className={`${styles.photos} ${mobileSource && !selected ? styles.desktopOnly : ""}`}>
          <Description option={selected} />
          {notFound ? (
            <p className="t-lead">No encontrado.</p>
          ) : media.length ? (
            <div className={styles.media}>
              <MediaLoop items={media} />
            </div>
          ) : (
            <PhotoList key={params.category + "/" + params.sub} items={items} />
          )}
        </div>
      </div>
    </article>
  );
}

/** Uppercase italic text above the photos (phones only, unless "Mostrar el texto también en móvil" is unticked). */
function Description({ option }: { option?: ServiceOption }) {
  const text = option?.description;
  if (isEmptyRich(text) || option?.descriptionOnPhones === false) return null; // unticked in Tina: computers only
  return (
    <div className={styles.description}>
      <RichText value={text} />
    </div>
  );
}
