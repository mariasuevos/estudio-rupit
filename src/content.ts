/*
 * Content is edited in Storyblok (app.storyblok.com): one story per page, see src/lib/storyblok.ts.
 *
 * How it reaches the page:
 *   1. A copy of the published content is bundled with the site (content/storyblok.json, refreshed on every
 *      deploy by `npm run content:pull`), so every page shows at once, with no loading.
 *   2. When the page opens, the latest published content is fetched from Storyblok and replaces the copy,
 *      so whatever is published shows up straight away, without waiting for a new deploy.
 *   3. Inside Storyblok's visual editor, the drafts are loaded instead and update live while typing.
 *
 * Pages read their content through the use…() hooks below.
 */
import { createContext, createElement, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { RichTextValue } from "./lib/richText";
import {
  SLUGS,
  toAbout,
  toContact,
  toHome,
  toPage,
  toProjects,
  toServices,
  toSettings,
  type Editable,
  type SbBlok,
  type SbStory,
} from "./lib/storyblok";
import snapshot from "../content/storyblok.json";

/** "/brand/logo.png" → "/estudio-rupit/brand/logo.png" when the site is in a sub-folder (GitHub Pages). */
export const asset = (path: string) => import.meta.env.BASE_URL + path.replace(/^\//, "");

export type { Editable };
/** Click-to-edit attributes for Storyblok's visual editor: <div {...sb(block)}>. */
export { sb } from "./lib/storyblok";
export type NavItem = Editable & { label: RichTextValue; href: string };
/** focus: the point of the photo that always stays visible where it is cropped (CSS object-position, "x% y%") */
export type Photo = { image: string; alt?: string; focus?: string };
export type PhotoItem = Editable & Partial<Photo> & { caption?: RichTextValue };
/** A video (.mp4, .mov…) or a photo. */
export type MediaItem = { file?: string; alt?: string };
/** descriptionOnPhones: false = the text is shown on computers only */
export type ServiceOption = Editable & {
  title: string;
  description?: RichTextValue;
  descriptionOnPhones?: boolean;
  items?: PhotoItem[];
};

export type SiteSettings = Editable & {
  title: string;
  description?: string;
  nav?: NavItem[];
  footer?: { instagram?: string; email?: string; tagline?: RichTextValue; legalLinks?: NavItem[] };
};
export type Page = Editable & {
  title: RichTextValue;
  subtitle?: RichTextValue;
  body?: RichTextValue;
  image?: string;
  imageAlt?: string;
};
export type Home = Editable & {
  heroImage?: string;
  heroAlt?: string;
  heroFocus?: string;
  heroHoverImage?: string;
  heroHoverAlt?: string;
  heroHoverFocus?: string;
};
export type About = Editable & {
  heading?: RichTextValue;
  intro?: RichTextValue;
  closing?: RichTextValue;
  /** Interlineado chosen in Storyblok for the whole text (undefined = the usual one) */
  lineHeight?: number;
  gallery?: Photo[];
};
export type Services = Editable & {
  media?: MediaItem[]; // general page (/servicios, nothing selected): videos and photos, one under another
  /** optionsInfoOnly: its options are only a list of what it includes (no links, no pages of their own) */
  categories?: (ServiceOption & { subcategories?: ServiceOption[]; optionsInfoOnly?: boolean })[];
};
export type Projects = Editable & {
  intro?: RichTextValue;
  projects?: (Editable & { title?: RichTextValue; photos?: Photo[] })[];
};
export type Contact = Editable & {
  text?: RichTextValue;
  submitLabel?: RichTextValue;
  successMessage?: RichTextValue;
  duplicateMessage?: RichTextValue;
  captchaMessage?: RichTextValue;
  errorMessage?: RichTextValue;
  fields?: Record<string, { label?: RichTextValue; hint?: RichTextValue; placeholder?: string } | undefined>;
};

const bundled = (snapshot as { stories: SbStory[] }).stories;

/** Bundled services, for code that runs outside React (the live version is useServices). */
export const services: Services = toServices(find(bundled, SLUGS.services));

function find(stories: SbStory[], slug: string): SbBlok {
  return stories.find((s) => s.full_slug === slug)?.content ?? {};
}

/* ---------- live content ---------- */

const StoriesContext = createContext<SbStory[]>(bundled);

/** Holds every story; starts with the bundled copy and swaps in the live one (see the top of this file). */
export function ContentProvider({ children }: { children: ReactNode }) {
  const [stories, setStories] = useState(bundled);
  useEffect(() => {
    let stop = () => {};
    let cancelled = false;
    import("./lib/storyblokLive")
      .then(({ loadLive }) => loadLive(setStories))
      .then((cleanup) => (cancelled ? cleanup() : (stop = cleanup)))
      .catch((err) => console.warn("Storyblok: se muestra el contenido incluido en la web.", err));
    return () => {
      cancelled = true;
      stop();
    };
  }, []);
  return createElement(StoriesContext.Provider, { value: stories }, children);
}

/** One story's content, converted with `map`; the result keeps its identity while the story does not change. */
function useStory<T>(slug: string, map: (content: SbBlok) => T): T {
  const content = find(useContext(StoriesContext), slug);
  return useMemo(() => map(content), [content, map]);
}

export const useSiteSettings = (): SiteSettings => useStory(SLUGS.settings, toSettings);
export const useHome = (): Home => useStory(SLUGS.home, toHome);
export const useAbout = (): About => useStory(SLUGS.about, toAbout);
export const useServices = (): Services => useStory(SLUGS.services, toServices);
export const useProjects = (): Projects => useStory(SLUGS.projects, toProjects);
export const useContact = (): Contact => useStory(SLUGS.contact, toContact);

/** A legal page (a story of type "Página"; its slug is the URL). undefined if there is none. */
export function usePage(slug: string): Page | undefined {
  const story = useContext(StoriesContext).find((s) => s.slug === slug && s.content.component === "page");
  const content = story?.content;
  return useMemo(() => (content ? toPage(content) : undefined), [content]);
}
