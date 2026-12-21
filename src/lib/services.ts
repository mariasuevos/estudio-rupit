import { services as bundledServices, type Services } from "../content";
import { slugify } from "./text";

/**
 * What /servicios[/:category[/:sub]] shows.
 *   selected     → desktop: the option whose photos are shown (a sub-option, a category without any, or a
 *                  category whose options are only informative: Escenografía);
 *                  undefined = the general videos/photos (also while a category's sub-options are unfolded).
 *   mobileSource → phones: the category or sub-option whose text and photos are shown.
 *   view         → phones: "list" (/servicios: beige page listing every category and option) or "detail".
 */
export function resolveService(categorySlug?: string, subSlug?: string, services: Services = bundledServices) {
  // Categories and options without a name (e.g. a block added in Storyblok and left empty) are ignored
  const categories = (services.categories ?? [])
    .filter((c) => c?.title)
    .map((c) => ({ ...c, subcategories: c.subcategories?.filter((s) => s?.title) }));
  const category = categorySlug ? categories.find((c) => slugify(c.title) === categorySlug) : undefined;
  const subs = category?.subcategories ?? [];
  // Informative options are plain text, not pages: the category is the only page
  const infoOnly = Boolean(category?.optionsInfoOnly);
  const sub = subSlug && !infoOnly ? subs.find((s) => slugify(s.title) === subSlug) : undefined;
  const notFound = Boolean((categorySlug && !category) || (subSlug && !sub));
  const selected = sub ?? (category && (subs.length === 0 || infoOnly) ? category : undefined);
  const mobileSource = sub ?? category;
  const view = notFound || category ? "detail" : "list";
  return { categories, category, subs, sub, selected, mobileSource, notFound, view } as const;
}

/** Same as above from a pathname ("/servicios/papeleria"); undefined if it is not a services page. */
export function serviceViewFromPath(pathname: string, services: Services = bundledServices) {
  const [first, cat, sub] = pathname.split("/").filter(Boolean);
  if (first !== "servicios") return undefined;
  return resolveService(cat, sub, services).view;
}
