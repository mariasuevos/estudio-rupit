/*
 * Storyblok content → the shapes the pages use (types in src/content.ts).
 *
 * Every page of the site is one Storyblok "story" (see scripts/storyblok/schema.mjs for the fields):
 *   ajustes → settings (menu, footer)          home → Inicio
 *   sobre-rupit, servicios, proyectos, contacto → those pages
 *   any other story of type "page"             → a legal page, its slug is the URL (/aviso-legal …)
 *
 * Pure functions (no browser APIs): also used by vite.config.ts at build time.
 */
import type { RichTextValue, SbRichDoc } from "./richText";

/** A story as the Content Delivery API returns it (only what the site uses). */
export type SbStory = { id: number; slug: string; full_slug: string; content: SbBlok };
/** A block: its fields, plus Storyblok's technical ones. */
export type SbBlok = { _uid?: string; component?: string; _editable?: string; [field: string]: unknown };
/** An image or video chosen in an asset field. */
export type SbAsset = { id?: number | null; filename?: string | null; alt?: string | null; focus?: string | null };

/** Fields the site passes on to the page so the visual editor can select that block when clicked. */
export type Editable = { _editable?: string };

const rich = (v: unknown): RichTextValue | undefined => (v && typeof v === "object" ? (v as SbRichDoc) : undefined);
const text = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v : undefined);
const bloks = (v: unknown): SbBlok[] => (Array.isArray(v) ? (v as SbBlok[]) : []);
const assets = (v: unknown): SbAsset[] => (Array.isArray(v) ? (v as SbAsset[]).filter((a) => a?.filename) : []);
const asset = (v: unknown): SbAsset | undefined => {
  const a = v as SbAsset | undefined;
  return a?.filename ? a : undefined;
};
const editable = (b: SbBlok): Editable => (b._editable ? { _editable: b._editable } : {});

/**
 * Attributes for the element that shows a block: inside Storyblok's visual editor, clicking it opens that
 * block's fields. Outside the editor (no `_editable`, the published content has none) it adds nothing.
 * Same as storyblokEditable() from @storyblok/js, without loading the SDK on every page.
 */
export function sb(block?: Editable | null): Record<string, string> {
  if (!block?._editable) return {};
  try {
    const data = JSON.parse(block._editable.replace(/^<!--#storyblok#/, "").replace(/-->$/, ""));
    return { "data-blok-c": JSON.stringify(data), "data-blok-uid": `${data.id}-${data.uid}` };
  } catch {
    return {};
  }
}

const isImage = (url: string) => /storyblok\.com\/.*\.(jpe?g|png|webp)$/i.test(url);

/**
 * URL to show an asset. Photos go through Storyblok's image service ("/m/"), which serves them
 * as WebP when the browser supports it (much lighter than the original PNG/JPEG); videos as they are.
 */
export function assetUrl(a?: SbAsset | null): string | undefined {
  if (!a?.filename) return undefined;
  const url = a.filename.startsWith("//") ? `https:${a.filename}` : a.filename; // some come without "https:"
  return isImage(url) ? `${url}/m/` : url;
}

/**
 * The focal point chosen in Storyblok ("Focus point" in the image editor) as CSS object-position.
 * Storyblok saves it in pixels ("612x404:613x405"); the photo's size is in its URL (…/f/123/1600x1200/…).
 */
export function assetFocus(a?: SbAsset | null): string | undefined {
  const point = /^(\d+)x(\d+):/.exec(a?.focus ?? "");
  const size = /\/(\d+)x(\d+)\//.exec(a?.filename ?? "");
  if (!point || !size) return undefined;
  const pct = (p: string, total: string) => `${Math.round((Number(p) / Number(total)) * 1000) / 10}%`;
  return `${pct(point[1], size[1])} ${pct(point[2], size[2])}`;
}

const photo = (a: SbAsset) => ({ image: assetUrl(a)!, alt: a.alt ?? undefined, focus: assetFocus(a) });

/* ---------- one mapper per story type ---------- */

export function toSettings(c: SbBlok) {
  const link = (b: SbBlok) => ({ ...editable(b), label: rich(b.label) ?? "", href: text(b.href) ?? "/" });
  return {
    ...editable(c),
    title: text(c.title) ?? "estudio rupit",
    description: text(c.description),
    nav: bloks(c.nav).map(link),
    footer: {
      instagram: text(c.footer_instagram),
      email: text(c.footer_email),
      tagline: rich(c.footer_tagline),
      legalLinks: bloks(c.legal_links).map(link),
    },
  };
}

export function toHome(c: SbBlok) {
  const hero = asset(c.hero_image);
  const hover = asset(c.hero_hover_image);
  return {
    ...editable(c),
    heroImage: assetUrl(hero),
    heroAlt: hero?.alt ?? undefined,
    heroFocus: assetFocus(hero),
    heroHoverImage: assetUrl(hover),
    heroHoverAlt: hover?.alt ?? undefined,
    heroHoverFocus: assetFocus(hover),
  };
}

export function toAbout(c: SbBlok) {
  return {
    ...editable(c),
    heading: rich(c.heading),
    intro: rich(c.intro),
    closing: rich(c.closing),
    lineHeight: Number(c.line_height) > 0 ? Number(c.line_height) : undefined,
    gallery: assets(c.gallery).map(photo),
  };
}

function serviceOption(b: SbBlok) {
  return {
    ...editable(b),
    title: text(b.title) ?? "",
    description: rich(b.description),
    descriptionOnPhones: b.description_on_phones !== false,
    items: bloks(b.photos)
      .filter((p) => asset(p.image))
      .map((p) => ({ ...editable(p), ...photo(asset(p.image)!), caption: rich(p.caption) })),
  };
}

export function toServices(c: SbBlok) {
  return {
    ...editable(c),
    media: assets(c.media).map((a) => ({ file: assetUrl(a), alt: a.alt ?? undefined })),
    categories: bloks(c.categories).map((b) => ({
      ...serviceOption(b),
      optionsInfoOnly: b.options_info_only === true,
      subcategories: bloks(b.options).map(serviceOption),
    })),
  };
}

export function toProjects(c: SbBlok) {
  return {
    ...editable(c),
    intro: rich(c.intro),
    projects: bloks(c.projects).map((b) => ({ ...editable(b), title: rich(b.title), photos: assets(b.photos).map(photo) })),
  };
}

/** The contact form's fields, in order (the e-mail uses these names, so they are fixed). */
export const CONTACT_FIELDS = ["nombres", "email", "fecha", "lugar", "necesidad", "dudas"] as const;

export function toContact(c: SbBlok) {
  return {
    ...editable(c),
    text: rich(c.text),
    submitLabel: rich(c.submit_label),
    successMessage: rich(c.success_message),
    duplicateMessage: rich(c.duplicate_message),
    captchaMessage: rich(c.captcha_message),
    errorMessage: rich(c.error_message),
    fields: Object.fromEntries(
      CONTACT_FIELDS.map((f) => [
        f,
        { label: rich(c[`${f}_label`]), hint: rich(c[`${f}_hint`]), placeholder: text(c[`${f}_placeholder`]) },
      ]),
    ),
  };
}

export function toPage(c: SbBlok) {
  const image = asset(c.image);
  return {
    ...editable(c),
    title: rich(c.title) ?? "",
    subtitle: rich(c.subtitle),
    body: rich(c.body),
    image: assetUrl(image),
    imageAlt: image?.alt ?? undefined,
  };
}

/** Slugs of the stories with a fixed role; every other "page" story is a legal page. */
export const SLUGS = {
  settings: "ajustes",
  home: "home",
  about: "sobre-rupit",
  services: "servicios",
  projects: "proyectos",
  contact: "contacto",
} as const;

/** The legal pages: slug → story content. */
export const legalPages = (stories: SbStory[]) =>
  Object.fromEntries(stories.filter((s) => s.content.component === "page").map((s) => [s.slug, s.content]));

/** URL of every page that needs its own folder in the build (see vite.config.ts). */
export function staticPaths(stories: SbStory[], slugify: (t: string) => string): string[] {
  const find = (slug: string) => stories.find((s) => s.full_slug === slug)?.content ?? {};
  const settings = toSettings(find(SLUGS.settings));
  const services = toServices(find(SLUGS.services));
  const nav = settings.nav.map((n) => n.href).filter((h) => h.startsWith("/") && h.length > 1).map((h) => h.slice(1));
  const services_ = services.categories
    .filter((c) => c.title)
    .flatMap((c) => [
      `servicios/${slugify(c.title)}`,
      ...c.subcategories.filter((s) => s.title).map((s) => `servicios/${slugify(c.title)}/${slugify(s.title)}`),
    ]);
  return [...new Set([...nav, ...Object.keys(legalPages(stories)), ...services_])];
}
