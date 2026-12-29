import { sb, useSiteSettings } from "../content";
import { isEmptyRich } from "../lib/richText";
import HorizontalLogo from "./HorizontalLogo";
import RichText from "./RichText";
import LegalLinks from "./LegalLinks";
import styles from "./Footer.module.css";

/**
 * Footer for every page except the home page.
 * Computers: contact and legal links, stacked on the left (the link home is "estudio rupit" top-right, in Layout).
 * Phones: centred; the horizontal logo ("estudio rupit" + moon and dots, the link home) and the legal links.
 * `compactOnPhones` = false: the contact details above the logo too.
 * `showContact` = false (contacto, which shows them on the page): no contact details at all, only the legal links.
 */
export default function Footer({
  compactOnPhones = false,
  showContact = true,
}: {
  compactOnPhones?: boolean;
  showContact?: boolean;
}) {
  const siteSettings = useSiteSettings();
  const f = siteSettings.footer ?? {};
  const handle = f.instagram?.replace(/^@/, "");
  // Shown as written in Storyblok (e.g. in capitals); links always lower case

  return (
    <footer
      className={`${styles.footer} ${compactOnPhones ? styles.compact : ""}`}
      {...sb(siteSettings)}
    >
      {showContact && (
        <div className={`${styles.contact} t-contact`}>
          {handle && (
            <a
              href={`https://www.instagram.com/${handle.toLowerCase()}/`}
              target="_blank"
              rel="noreferrer"
            >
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
      )}

      {/* Phones only: horizontal logo, the way home */}
      <HorizontalLogo className={styles.logoRow} />

      <LegalLinks
        className={`${styles.legal} ${showContact ? "" : styles.legalOnly}`}
      />
    </footer>
  );
}
