import { useParams } from "react-router";
import { sb, usePage } from "../content";
import HorizontalLogo from "../components/HorizontalLogo";
import LegalLinks from "../components/LegalLinks";
import RichText from "../components/RichText";
import { isEmptyRich } from "../lib/richText";
import styles from "./ContentPage.module.css";

/**
 * Generic page for every Storyblok story of type "Página" (route = its slug): the legal texts.
 * Plum background and white text; at the top, the horizontal logo (the way home) and the links to every legal
 * page. No vertical menu and no footer.
 */
export default function ContentPage() {
  const { slug = "" } = useParams();
  const page = usePage(slug);

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <HorizontalLogo className={styles.logo} />
        <LegalLinks className={styles.links} />
      </header>

      <main className={styles.content} {...sb(page)}>
        <h1 className={styles.title}>{page ? <RichText inline value={page.title} /> : "PÁGINA NO ENCONTRADA"}</h1>
        {page && !isEmptyRich(page.subtitle) && (
          <p className={styles.subtitle}>
            <RichText inline value={page.subtitle} />
          </p>
        )}
        {page && (
          <div className={styles.body}>
            <RichText value={page.body} />
          </div>
        )}
        {page?.image && (
          <figure className={styles.media}>
            <img src={page.image} alt={page.imageAlt ?? ""} loading="lazy" />
          </figure>
        )}
      </main>
    </div>
  );
}
