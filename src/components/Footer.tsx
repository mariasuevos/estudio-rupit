import { Fragment } from "react";
import { Link } from "react-router";
import { asset, useSiteSettings } from "../content";
import { LogoSymbol } from "./LogoNav";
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
  const wordmarkSrc = asset("/brand/logo-texto-blanco.png"); // used as a mask, painted in the text colour

  return (
    <footer className={`${styles.footer} ${compactOnPhones ? styles.compact : ""}`}>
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
          <a href={`https://www.instagram.com/${handle}/`} target="_blank" rel="noreferrer">
            @{handle}
          </a>
        )}
        {f.email && <a href={`mailto:${f.email}`}>{f.email}</a>}
        {f.tagline && <p className={styles.tagline}>{f.tagline}</p>}
      </div>

      {/* Phones only: horizontal logo, the way home */}
      <Link to="/" className={styles.logoRow} aria-label={`${siteSettings.title} — inicio`}>
        <span
          className={styles.logoWord}
          style={{ maskImage: `url(${wordmarkSrc})`, WebkitMaskImage: `url(${wordmarkSrc})` }}
        />
        <LogoSymbol className={styles.logoSymbol} />
      </Link>

      {f.legalLinks && f.legalLinks.length > 0 && (
        <nav aria-label="Legal" className={`${styles.legal} t-legal`}>
          {f.legalLinks.map((l, i) => (
            <Fragment key={l.href}>
              {i > 0 && <span aria-hidden="true"> · </span>}
              <Link to={l.href}>{l.label}</Link>
            </Fragment>
          ))}
        </nav>
      )}
    </footer>
  );
}
