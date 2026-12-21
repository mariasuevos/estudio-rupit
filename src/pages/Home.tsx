import { sb, useHome, useSiteSettings } from "../content";
import LogoNav from "../components/LogoNav";
import { useFitScreen } from "../lib/useFitScreen";
import styles from "./Home.module.css";

export default function Home() {
  const home = useHome();
  const siteSettings = useSiteSettings();
  useFitScreen("home"); // exact screen height, no scrolling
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
