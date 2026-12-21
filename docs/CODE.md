# Code guide

How the estudio rupit website is built, where everything lives, and how to run it.
For the external services (Storyblok, EmailJS, GitHub Pages, reCAPTCHA) see [SERVICES.md](SERVICES.md).

## Overview

- **Stack:** React 19 + TypeScript, bundled with Vite, routed with React Router, styled with CSS Modules.
- **Content:** edited in [Storyblok](https://app.storyblok.com) (one story per page). A copy of the published
  content is bundled with the site ([`content/storyblok.json`](../content/storyblok.json)) and the browser then loads
  the latest published version from Storyblok's API, so a publish shows up on the site at once, without a deploy.
- **Output:** a static site (`dist/`). The browser calls Storyblok's content API (read-only), the contact form
  (EmailJS) and reCAPTCHA.
- **Hosting:** GitHub Pages, deployed by a GitHub Actions workflow on every push to `main` and once a day (to refresh
  the bundled copy of the content).

```
Editor publishes in Storyblok ──► visitors' browsers load it from Storyblok's API (immediately)
Daily / on push ──► GitHub Actions: npm run content:pull + build ──► GitHub Pages (refreshed bundled copy)
```

## Running it

### Requirements

- Node.js **26** (the version used by the deploy workflow) and npm.

### First time

```bash
npm install
cp .env.example .env   # then fill in the values you need (see below)
```

`.env` is git-ignored. You only need the variables for the parts you want to use:

| To use… | You need |
|---|---|
| The site with the bundled content | nothing |
| The live content and the Storyblok visual editor | `VITE_STORYBLOK_TOKEN` (+ `VITE_STORYBLOK_REGION` if the space is not in the EU) |
| Moving the old content into a Storyblok space (`npm run storyblok:setup`) | `STORYBLOK_SPACE_ID`, `STORYBLOK_PERSONAL_TOKEN` |
| The contact form | `VITE_EMAILJS_*` |
| The "I'm not a robot" checkbox | `VITE_RECAPTCHA_SITE_KEY` |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Site at http://localhost:5173 |
| `npm run build` | Downloads the published content (`content:pull`) and builds the static site into `dist/` |
| `npm run preview` | Serves the contents of `dist/` locally to check a build |
| `npm run typecheck` | Type-checks the project with TypeScript |
| `npm run content:pull` | Downloads the published Storyblok content into `content/storyblok.json` (does nothing without `VITE_STORYBLOK_TOKEN`) |
| `npm run storyblok:setup` | Creates the blocks and fields in the Storyblok space ([`scripts/storyblok/schema.mjs`](../scripts/storyblok/schema.mjs)) and, the first time, moves the old content and photos into it. See [SERVICES.md](SERVICES.md#storyblok) |

To test the build as it runs on GitHub Pages (in a sub-folder):

```bash
BASE_PATH=/estudio-rupit/ npm run build && npm run preview
```

## Project structure

```
.github/workflows/deploy.yml   Build + deploy to GitHub Pages (see SERVICES.md)
content/storyblok.json         Copy of the published Storyblok content, bundled with the site (npm run content:pull)
scripts/storyblok/             schema.mjs (blocks and fields of the Storyblok space), setup.mjs (create them +
                               move old content), pull.mjs (content:pull), api.mjs (API helpers)
public/
  brand/                       Web-sized logos used by the site
src/
  main.tsx                     Entry point: mounts <App /> inside the router and the content provider
  App.tsx                      Route table
  content.ts                   Content hooks (useHome, useAbout…) and their types; loads the live content
  env.d.ts                     Types for the VITE_* environment variables
  assets/                      Files bundled by Vite: fonts, logo marks used by the menu
  components/                  Reusable UI pieces
  lib/                         Logic with no UI
  pages/                       One component per route
  styles/                      Global CSS: tokens, fonts, typography, reset
index.html                     HTML shell; title and description are injected at build time
vite.config.ts                 Vite config + two small build plugins
.env.example                   Template for .env
```

The original brand files (full-size logos, fonts, style guide) are kept outside the repo, in
`../web-mar-brand-assets`.

### Routes

Defined in [`src/App.tsx`](../src/App.tsx). Every page except the home page is wrapped in `Layout`.

| URL | Page component | Storyblok story (type) |
|---|---|---|
| `/` | [`Home`](../src/pages/Home.tsx) | `home` (Inicio) |
| `/sobre-rupit` | [`AboutPage`](../src/pages/AboutPage.tsx) | `sobre-rupit` (Sobre rupit) |
| `/servicios`, `/servicios/:category`, `/servicios/:category/:sub` | [`ServicesPage`](../src/pages/ServicesPage.tsx) | `servicios` (Servicios) |
| `/proyectos` | [`ProjectsPage`](../src/pages/ProjectsPage.tsx) | `proyectos` (Proyectos) |
| `/contacto` | [`ContactPage`](../src/pages/ContactPage.tsx) | `contacto` (Contacto) |
| `/:slug` (e.g. `/aviso-legal`) | [`ContentPage`](../src/pages/ContentPage.tsx) — legal pages: plum, logo + legal links at the top, no menu or footer (outside `Layout`) | any story of type *Página*; **its slug is the URL** |

Menu and footer texts for every page come from the `ajustes` story (Ajustes del sitio).

### Content (Storyblok)

The blocks and fields are defined in [`scripts/storyblok/schema.mjs`](../scripts/storyblok/schema.mjs) (applied with
`npm run storyblok:setup`) and read in [`src/lib/storyblok.ts`](../src/lib/storyblok.ts), which turns each story into
the shape the pages use. Components read content only through the hooks in [`src/content.ts`](../src/content.ts)
(`useSiteSettings`, `useHome`, `useAbout`, `useServices`, `useProjects`, `useContact`, `usePage`).

How content reaches the page ([`src/content.ts`](../src/content.ts), [`src/lib/storyblokLive.ts`](../src/lib/storyblokLive.ts)):

1. The bundled copy (`content/storyblok.json`) is shown at once.
2. The latest published content is fetched from Storyblok and replaces it (normally identical).
3. Inside Storyblok's visual editor (URL with `?_storyblok=…`) the drafts are loaded instead and the page updates
   while typing, through Storyblok's bridge script. Elements carry `{...sb(block)}` attributes so clicking them in
   the preview opens that block's fields.

Service URLs are generated from the names with `slugify` ([`src/lib/text.ts`](../src/lib/text.ts)):
"Detalles para invitados" → `/servicios/detalles-para-invitados`. Renaming a category changes its URL.

Every text shown on the site is a **rich-text** field: bold, italic, underline, links, lists (legal pages) and a font
size in numbers for any selected words (the editor's *Style* menu, which applies the classes `rich-size-8` …
`rich-size-72` from `typography.css`: pixels on a computer, ×0.75 on phones; the list is `FONT_SIZES` in
`src/lib/richText.ts` and `scripts/storyblok/schema.mjs`). **No CSS changes upper/lower case**: texts show exactly as
written in Storyblok (what looks like capitals is typed in capitals). Short texts (menu names, titles, buttons, captions…) are rendered with `<RichText inline>`.
Plain-text fields left: links, Instagram, e-mail, form placeholders, the site name/description and the service names
(their URLs come from them). [`src/lib/richText.ts`](../src/lib/richText.ts) turns Storyblok's JSON (or Markdown, the
old format, used by the migration) into one tree that `RichText` renders.

Photos come from Storyblok's media library. The alt text and the **focus point** (the part of the photo that must stay
visible when it is cropped) are set on the photo itself in Storyblok; the site applies the focus as `object-position`.
Photos are served through Storyblok's image service (`/m/`), as WebP where supported.

### Components (`src/components/`)

| Component | Purpose |
|---|---|
| `LogoNav` | **The logo is the menu.** Each mark (moon + 3 dots) is a link. `variant="hero"`: horizontal, white, with wordmark (home). `variant="vertical"`: symbol rotated, plum, current section solid and the rest faded (inner pages). Mark positions are measured in pixels of the original logo file. |
| `Layout` | Shell of the inner pages: vertical menu + page + footer. On phones the way home is the horizontal logo in the footer; the footer keeps only that logo and the legal links, except on contacto (beige), where the contact details are shown too. Pages listed in `BEIGE_PAGES` get a beige background; on phones, pages in `FIT_PAGES` (sobre rupit, contacto) fit one screen with their footer (their `<main>` fills the space above it). On computers the footer always comes after the page. |
| `HorizontalLogo` | "estudio rupit" + moon and dots, a link home (footer on phones, top of the legal pages). Size: `--logo-width`. |
| `LegalLinks` | The legal pages in one line (footer, top of the legal pages). |
| `Footer` | Computers: vertical wordmark, contact and legal links. Phones: centred horizontal logo (link home) and legal links, plus the contact details on contacto. Not on the home page. |
| `PageIntro` | Italic intro text at the top-right (servicios, proyectos). |
| `Slideshow` | Photos that cross-fade one after another (sobre rupit). |
| `PhotoList` | Vertical list of photos with captions (servicios). |
| `Carousel` | Endless row of photos drifting left (proyectos). |
| `Lightbox` | Full-screen photo viewer with previous/next, Esc and arrow keys. |
| `RichText` | Renders a rich-text field (see `lib/richText.ts`). |
| `Recaptcha` | Google reCAPTCHA v2 checkbox. Renders nothing if no site key is set. |

### Logic (`src/lib/`)

| File | Purpose |
|---|---|
| `text.ts` | `slugify()` (names → URLs) |
| `storyblok.ts` | Storyblok stories → page content (one mapper per story type), photo URL and focus, `sb()` click-to-edit attributes |
| `storyblokLive.ts` | Loads the live content in the browser and connects the visual editor (loaded separately, after the page shows) |
| `richText.ts` | Formatted text: Storyblok JSON / Markdown → tree, `isEmptyRich()`, `firstRich()` |
| `services.ts` | `resolveService()`: works out what `/servicios/...` shows on desktop and on phones (selected option, list vs. detail view, not found) |
| `email.ts` | Sends the contact form through EmailJS; picks the template with or without copy to the sender |
| `useFitScreen.ts` | Pages that fit on one screen get exactly the visible height and no scrolling at all (fixes Chrome on Android drawing under the navigation bar). Sets `--app-height` and the `html.fits-screen` class. |

### Pages (`src/pages/`)

Each page has a `.tsx` file and a `.module.css` file next to it. Some notes:

- **ServicesPage**: on computers, a column per category (name, options and its text). Papelería's options are links,
  and each other category is one link as a whole (its whole column is clickable). Below the columns go the general
  illustrations or, once something is chosen, its photos (large, one under another, aligned with the columns); the chosen one is bold. On phones `/servicios`
  is a beige list of every category and option (links), and each other URL shows only that category's or option's
  text and photos ("Opciones solo
  informativas": its options all link to the category). The comment at the top of the file describes every case.
- **ProjectsPage / `projectLayouts/`**: there are two phone layouts being compared (`option1`, `option2`). The first
  is the default; `/proyectos?opcion=2` shows the other, and a button switches between them. To keep only one,
  delete the other `.module.css` file and its line in [`projectLayouts/index.ts`](../src/pages/projectLayouts/index.ts);
  the button disappears by itself.
- **ContactPage**: the form fields are fixed in code (`FIELDS`), because their names are the variables used in the
  e-mail template. Their texts come from the *Contacto* story. Anti-spam measures are described in
  [SERVICES.md](SERVICES.md#anti-spam-measures).

### Styles (`src/styles/`)

| File | Purpose |
|---|---|
| `tokens.css` | **Single source of truth for the look**: brand colors, fonts, type scale, spacing, sizes. Change values here. |
| `fonts.css` | `@font-face` declarations (self-hosted Josefin Sans; instructions to add Agenda One) |
| `typography.css` | Text styles from the style guide: `.t-name`, `.t-accent`, `.t-body`, `.t-nav`, `.t-lead`, `.t-caption`… |
| `global.css` | Base styles and utilities (`.measure`, `.visually-hidden`, `fits-screen` scroll lock) |
| `reset.css` | CSS reset |

Rules: components only use CSS variables from `tokens.css` and the `.t-*` classes, never hard-coded colors, fonts
or sizes. Component styles use CSS Modules (`styles.xxx`), so class names never clash.

### Brand rules

- Colors: plum `#4d4045` (text) and beige `#e8debc` (accents) on white.
- Josefin Sans regular → navigation and names (names typed in capitals, tracking 60 = `0.06em`).
- Agenda One italic → subtitles; Agenda One light → body text. Until the Agenda One files are added, Josefin Sans
  italic / light is used ("plan b"). See the steps at the top of `src/styles/fonts.css`.

## Build details (`vite.config.ts`)

Two small plugins run during the build:

- **`staticRoutes`**: the site is a single-page app, so after building it copies `index.html` into one folder per
  page (`dist/sobre-rupit/index.html`, `dist/servicios/papeleria/index.html`, …) and to `dist/404.html`. Every URL
  then works when opened directly on any static host, without rewrite rules. The list of pages is read from the bundled
  content: the menu links, the *Página* stories and the service categories.
- **`siteMeta`**: writes the site title and description (Storyblok → *Ajustes del sitio*) into `<head>`, for search
  engines and link previews.

### Base path (sub-folder)

On GitHub Pages the site is served from `/estudio-rupit/`, not from `/`. The `BASE_PATH` environment variable
(set in the deploy workflow) tells every part about it:

- Vite (`base`) and the router (`basename` in `main.tsx`). Photos come from Storyblok with full URLs, so they need nothing.
- **In code, files in `public/` must be referenced with `asset("/…")`**, e.g. `asset("/brand/logo.png")`, never as
  a bare `"/brand/logo.png"`.

Without `BASE_PATH` (local development) the base is `/`.

## Common tasks

| I want to… | Where |
|---|---|
| Change a text or photo | Storyblok (publish to make it live) |
| Add a legal / generic page | Storyblok → new story of type *Página* (its slug is the URL); link it from the footer in *Ajustes del sitio* |
| Add an editable field | `scripts/storyblok/schema.mjs` (then `npm run storyblok:setup` — see the warning in SERVICES.md), the mapper in `src/lib/storyblok.ts`, the type in `src/content.ts`, then use it in the page |
| Change a color, font or size | `src/styles/tokens.css` |
| Add a new route | `src/App.tsx` + a component in `src/pages/` (and a menu link in *Ajustes del sitio* so the build creates its folder) |
| Change the form fields | `FIELDS` in `ContactPage.tsx`, `ContactMessage` in `src/lib/email.ts`, `CONTACT_FIELDS` in `src/lib/storyblok.ts` and `scripts/storyblok/schema.mjs`, and the EmailJS template |
