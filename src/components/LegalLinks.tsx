import { Fragment } from "react";
import { NavLink } from "react-router";
import { useSiteSettings } from "../content";
import RichText from "./RichText";

/** The legal pages, in one line separated by dots (Ajustes del sitio → Pie de página → enlaces legales). The current one gets aria-current="page". */
export default function LegalLinks({ className = "" }: { className?: string }) {
  const links = useSiteSettings().footer?.legalLinks ?? [];
  if (links.length === 0) return null;
  return (
    <nav aria-label="Legal" className={`t-legal ${className}`}>
      {links.map((l, i) => (
        <Fragment key={l.href}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          <NavLink to={l.href}>
            <RichText inline value={l.label} />
          </NavLink>
        </Fragment>
      ))}
    </nav>
  );
}
