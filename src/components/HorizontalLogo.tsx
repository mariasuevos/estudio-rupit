import { Link } from "react-router";
import { asset, useSiteSettings } from "../content";
import { LogoSymbol } from "./LogoNav";
import styles from "./HorizontalLogo.module.css";

/**
 * The full horizontal logo, "estudio rupit" + moon and dots, in the current text colour; a link home.
 * Width of "estudio rupit": --logo-width (the symbol and the gap follow the original logo's proportions).
 * Used by the footer on phones and at the top of the legal pages.
 */
export default function HorizontalLogo({ className = "" }: { className?: string }) {
  const { title } = useSiteSettings();
  const wordmark = `url(${asset("/brand/logo-texto-blanco.png")})`; // used as a mask, painted in the text colour
  return (
    <Link to="/" className={`${styles.logo} ${className}`} aria-label={`${title} — inicio`}>
      <span className={styles.word} style={{ maskImage: wordmark, WebkitMaskImage: wordmark }} />
      <LogoSymbol className={styles.symbol} />
    </Link>
  );
}
