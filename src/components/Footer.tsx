import { Link } from "react-router";
import { asset, sb, useSiteSettings } from "../content";
import { isEmptyRich } from "../lib/richText";
import HorizontalLogo from "./HorizontalLogo";
import RichText from "./RichText";
import LegalLinks from "./LegalLinks";
import styles from "./Footer.module.css";

/**
 * Footer for every page except the home page.
 * Computers: vertical wordmark, contact and legal links, stacked on the left.
 * Phones: centred; the horizontal logo ("estudio rupit" + moon and dots, the link home) and the legal links.
 * `compactOnPhones` = false (contacto): the contact details above the logo too.
 */
export default function Footer({ compactOnPhones = false }: { compactOnPhones?: boolean }) {
  const siteSettings = useSiteSettings();
  const f = siteSettings.footer ?? {};
  const handle = f.instagram?.replace(/^@/, "");
  // Shown as written in Storyblok (e.g. in capitals); links always lower case

  return (
    <footer className={`${styles.footer} ${compactOnPhones ? styles.compact : ""}`} {...sb(siteSettings)}>
      <Link to="/" className={styles.wordmarkLink} aria-label={`${siteSettings.title} — inicio`}>
        <img
          className={styles.wordmark}
          src={asset("/brand/logo-texto-morado-vertical.png")}
          alt=""
          width={119}
          height={800}
        />
      </Link>

      <div className={`${styles.contact} t-contact`}>
        {handle && (
          <a href={`https://www.instagram.com/${handle.toLowerCase()}/`} target="_blank" rel="noreferrer">
            @{handle}
          </a>
        )}
        {f.email && <a href={`mailto:${f.email.toLowerCase()}`}>{f.email}</a>}
        {!isEmptyRich(f.tagline) && (
          <p className={styles.tagline}>
            <RichText inline value={f.tagline} />
          </p>
        )}
      </div>

      {/* Phones only: horizontal logo, the way home */}
      <HorizontalLogo className={styles.logoRow} />

      <LegalLinks className={styles.legal} />
    </footer>
  );
}
