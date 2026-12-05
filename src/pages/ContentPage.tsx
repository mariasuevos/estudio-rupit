import { useParams } from "react-router";
import { usePage } from "../content";
import HorizontalLogo from "../components/HorizontalLogo";
import LegalLinks from "../components/LegalLinks";
import RichText from "../components/RichText";
import styles from "./ContentPage.module.css";

/**
 * Generic page for every file in content/pages (route = file name): the legal texts.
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

      <main className={styles.content}>
        <h1 className={styles.title}>{page ? page.title : "Página no encontrada"}</h1>
        {page?.subtitle && <p className={styles.subtitle}>{page.subtitle}</p>}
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
