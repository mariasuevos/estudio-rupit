import { useRef } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { asset, useServices, useSiteSettings } from "../content";
import { serviceViewFromPath } from "../lib/services";
import { useFitScreen } from "../lib/useFitScreen";
import { useFitContent } from "../lib/useFitContent";
import LogoNav from "./LogoNav";
import Footer from "./Footer";
import styles from "./Layout.module.css";

/** Pages whose whole background (footer included) is beige instead of white. */
const BEIGE_PAGES = ["/contacto"];

/**
 * Phones: pages that never scroll. Exactly one screen tall with their footer; their <main> fills the space
 * above it and, if needed, the page is scaled down to fit (useFitContent).
 * None at the moment: contacto scrolls, so its form keeps its size under the menu (and the reCAPTCHA box stays
 * see-through: iPhone Safari stops blending it with the page when the page is scaled).
 */
const FIT_PAGES: string[] = [];

/**
 * Layout for inner pages: vertical menu + page + footer (the home page has none of them).
 * Computers: "estudio rupit" top-right is the link home.
 * Phones: the way home is the logo in the footer.
 * contacto (beige) shows the contact details on the page itself (under the flower), not in the footer.
 * The services list is beige on phones.
 */
export default function Layout() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/$/, "");
  const beige = BEIGE_PAGES.includes(path);
  const fit = FIT_PAGES.includes(path);
  const beigeOnPhones = serviceViewFromPath(path, useServices()) === "list";
  useFitScreen(pathname);
  const main = useRef<HTMLElement>(null);
  const { title } = useSiteSettings();
  const wordmark = `url(${asset("/brand/logo-texto-blanco.png")})`; // used as a mask, painted in the text colour
  useFitContent(main, fit);

  return (
    <div
      className={`${styles.layout} ${beige ? styles.beige : beigeOnPhones ? styles.beigeMobile : ""} ${fit ? styles.fit : ""}`}
    >
      <header className={styles.menu}>
        <LogoNav variant="vertical" />
      </header>

      {/* Computers only: "estudio rupit", top-right, the way home (not on contacto: the flower goes there) */}
      {!beige && (
        <Link to="/" className={styles.homeLink} aria-label={`${title} — inicio`}>
          <span style={{ maskImage: wordmark, WebkitMaskImage: wordmark }} />
        </Link>
      )}

      <main ref={main} className={styles.main}>
        <Outlet />
      </main>
      <Footer compactOnPhones showContact={!beige} />
    </div>
  );
}
