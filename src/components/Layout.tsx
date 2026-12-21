import { Outlet, useLocation } from "react-router";
import { serviceViewFromPath } from "../lib/services";
import { useFitScreen } from "../lib/useFitScreen";
import LogoNav from "./LogoNav";
import Footer from "./Footer";
import styles from "./Layout.module.css";

/** Pages whose whole background (footer included) is beige instead of white. */
const BEIGE_PAGES = ["/contacto"];

/** Phones: pages that fit on one screen with their footer; their <main> fills the space above it (see CSS). */
const FIT_PAGES = ["/sobre-rupit", "/contacto"];

/**
 * Layout for inner pages: vertical menu + page + footer (the home page has none of them).
 * Phones: the way home is the logo in the footer; contacto (beige) keeps the contact details in its footer.
 * The services list is beige on phones.
 */
export default function Layout() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/$/, "");
  const beige = BEIGE_PAGES.includes(path);
  const fit = FIT_PAGES.includes(path);
  const beigeOnPhones = serviceViewFromPath(path) === "list";
  useFitScreen(pathname);

  return (
    <div
      className={`${styles.layout} ${beige ? styles.beige : beigeOnPhones ? styles.beigeMobile : ""} ${fit ? styles.fit : ""}`}
    >
      <header className={styles.menu}>
        <LogoNav variant="vertical" />
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>
      <Footer compactOnPhones={!beige} />
    </div>
  );
}
