import { useEffect } from "react";
import { sb, useHome, useSiteSettings } from "../content";
import LogoNav from "../components/LogoNav";
import { useFitScreen } from "../lib/useFitScreen";
import styles from "./Home.module.css";

export default function Home() {
  const home = useHome();
  const siteSettings = useSiteSettings();
  useFitScreen("home"); // exact screen height, no scrolling
  useSkyThemeColor();
  return (
    <main className={styles.hero} {...sb(home)}>
      {home.heroImage && (
        <img
          className={styles.image}
          src={home.heroImage}
          alt={home.heroAlt ?? ""}
          style={{ objectPosition: home.heroFocus || undefined }}
        />
      )}
      {home.heroHoverImage && (
        <img
          className={`${styles.image} ${styles.hoverImage}`}
          src={home.heroHoverImage}
          alt={home.heroHoverAlt ?? ""}
          style={{ objectPosition: home.heroHoverFocus || undefined }}
        />
      )}
      <h1 className="visually-hidden">{siteSettings.title}</h1>
      <div className={styles.logo}>
        <LogoNav variant="hero" />
      </div>
    </main>
  );
}

/**
 * Phones: the browser paints its bars (status bar, address bar) with <meta name="theme-color">, plum on the rest
 * of the site. On the home page they take the photo's sky colour (--hero-sky-top), so the photo seems to go on.
 */
function useSkyThemeColor() {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) return;
    const previous = meta.content;
    const sky = getComputedStyle(document.documentElement).getPropertyValue("--hero-sky-top").trim();
    if (sky) meta.content = sky;
    return () => {
      meta.content = previous;
    };
  }, []);
}
