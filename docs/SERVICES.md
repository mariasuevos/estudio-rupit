# External services

The site is static, so everything that is not plain HTML/CSS/JS is handled by four external services.
This document explains what each one does, how it is configured, and where its keys live.
For the code itself see [CODE.md](CODE.md).

| Service | Used for | Cost | Dashboard |
|---|---|---|---|
| [Storyblok](#storyblok) | Content editor (visual) and photo library | Free *Starter* plan | https://app.storyblok.com |
| [GitHub Pages + Actions](#github-pages--github-actions) | Hosting and automatic deploys | Free | Repo → Settings / Actions |
| [EmailJS](#emailjs) | Sending the contact form by e-mail | Free plan: 200 e-mails/month | https://dashboard.emailjs.com |
| [Google reCAPTCHA v2](#google-recaptcha-v2) | "No soy un robot" checkbox on the form | Free | https://www.google.com/recaptcha/admin |

Live site: https://mariasuevos.github.io/estudio-rupit/ · Editor: https://app.storyblok.com

## Where the keys live

The same variables are set in two places: `.env` for local development (git-ignored, template in
[`.env.example`](../.env.example)) and GitHub for production (**repo → Settings → Secrets and variables → Actions**).
The deploy workflow passes them to the build.

| Variable | Service | In GitHub as | Public in the built site? |
|---|---|---|---|
| `VITE_STORYBLOK_TOKEN` | Storyblok (*Preview* access token) | Secret | Yes (the browser reads the content with it) |
| `VITE_STORYBLOK_REGION` | Storyblok (`eu`, `us`, `ca`, `ap`; empty = `eu`) | **Variable** | Yes |
| `STORYBLOK_SPACE_ID`, `STORYBLOK_PERSONAL_TOKEN` | Storyblok (only for `npm run storyblok:setup`) | **Not in GitHub**: `.env` only | No |
| `VITE_EMAILJS_SERVICE_ID` | EmailJS | Secret | Yes |
| `VITE_EMAILJS_TEMPLATE_ID` | EmailJS (template with copy to sender) | Secret | Yes |
| `VITE_EMAILJS_TEMPLATE_ID_NO_COPY` | EmailJS (template without copy) | Secret | Yes |
| `VITE_EMAILJS_PUBLIC_KEY` | EmailJS | Secret | Yes |
| `VITE_EMAILJS_SEND_COPY` | EmailJS (`true` / `false`) | **Variable** (not secret) | Yes |
| `VITE_RECAPTCHA_SITE_KEY` | reCAPTCHA | Secret | Yes |
| `BASE_PATH` | Vite | Set to `/estudio-rupit/` in the workflow | — |

Anything starting with `VITE_` is embedded in the JavaScript sent to visitors, so it is **not secret** by design:
EmailJS public key, template IDs and the reCAPTCHA site key are meant to be public. They are stored as GitHub
secrets only for tidiness. Real protection comes from the domain restrictions and the reCAPTCHA check described
below. Never put the **reCAPTCHA secret key** in `.env` or GitHub: it belongs only in EmailJS.
The Storyblok *Preview* token is public too: it can only **read** content (including unpublished drafts, which is
acceptable here). The **personal access token** can change everything in Storyblok: keep it only in `.env`.

`VITE_*` values are read at **build time**. After changing one in GitHub, re-run the deploy workflow.

---

## Storyblok

Storyblok is where the content is edited: texts (with bold, italic, underline, links and three sizes), photos and
videos. Editors log in at https://app.storyblok.com with e-mail and password (no GitHub account) and work in the
**visual editor**: the real site on the right, the fields on the left; clicking a part of the page opens its fields.

**Publishing** makes the change live at once: the site loads the published content from Storyblok's API when it
opens (see [CODE.md → Content](CODE.md#content-storyblok)). *Save* alone keeps a draft that only the editor sees.

### How it is configured

- **One story per page**: *Ajustes del sitio* (`ajustes`: menu, footer, site name), *Inicio* (`home`), *Sobre
  rupit*, *Servicios*, *Proyectos*, *Contacto*, and one *Página* story per legal page (its slug is the URL).
- **Blocks and fields**: [`scripts/storyblok/schema.mjs`](../scripts/storyblok/schema.mjs), applied with
  `npm run storyblok:setup`. Field names and help texts are in Spanish for the editors. Rich-text fields have a
  reduced toolbar (bold, italic, underline, link, alignment) and a *Style* menu with font sizes in numbers. *Sobre rupit* also has an *Interlineado* (line height) option. Texts show exactly as typed (capitals included).
- **Photos**: in Storyblok's media library. The alt text and the focus point (what never gets cropped) are set on
  each photo when choosing it. Free plan: up to 2,000 files.
- **Visual editor**: Space → Settings → *Visual Editor* → preview URL `https://mariasuevos.github.io/estudio-rupit/`
  (and `https://localhost:5173/` as a second one for development, see below). *Inicio* and *Ajustes del sitio* have
  real path `/`.

### Setup (once)

1. Create a free account and a space at https://app.storyblok.com (region: EU).
2. Space → Settings → **Access Tokens**: copy the *Preview* token → `VITE_STORYBLOK_TOKEN` (in `.env` and as a GitHub
   secret). If the space is not in the EU, set `VITE_STORYBLOK_REGION` (GitHub: variable).
3. Space → Settings → General: the **Space ID** → `STORYBLOK_SPACE_ID` in `.env`. My account → **Personal access
   tokens** → generate one → `STORYBLOK_PERSONAL_TOKEN` in `.env`.
4. `npm run storyblok:setup`: creates the blocks and fields, uploads the old photos, creates and publishes one story
   per page with the old texts, and downloads the result into `content/storyblok.json`. Commit that file.
5. Settings → **Visual Editor**: set the preview URL (above).
6. Settings → **Users**: invite the editors.

### Changing the fields

Edit `schema.mjs` and run `npm run storyblok:setup -- --schema-only` (only updates blocks and fields, never the
content). Then update the mapper in [`src/lib/storyblok.ts`](../src/lib/storyblok.ts).

### Local development with the visual editor

The editor only loads HTTPS pages. Run the dev server with HTTPS (e.g. `npx vite --https` with a local certificate,
or a tunnel) and add that address as a second preview URL. Otherwise, edit against the live site.

### Notes

- Free plan limits: 1–2 users, 2,000 files, 100,000 API calls a month (each visit uses one or two).
- If the API cannot be reached, the site keeps showing the bundled copy of the content.
- The bundled copy is refreshed on every deploy (daily and on every push). If a page was deleted in Storyblok, its
  direct URL keeps working until the next deploy.

## GitHub Pages + GitHub Actions

### How it is configured

- **Repo settings → Pages → Source: "GitHub Actions".**
- Workflow: [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml). It runs on every push to `main`,
  every day at 04:17 UTC, and from the *Run workflow* button in the Actions tab:
  1. checks out the repo and installs Node 26 + dependencies (`npm ci`);
  2. runs `npm run build` (which first downloads the published Storyblok content) with `BASE_PATH=/estudio-rupit/`
     and all `VITE_*` variables;
  3. uploads `dist/` and publishes it to GitHub Pages.
- Only one deploy runs at a time; a newer push cancels the one in progress.
- Direct links to inner pages work because the build creates one `index.html` per page plus a `404.html`
  (see [CODE.md → Build details](CODE.md#build-details-viteconfigts)).

### Redeploy manually

GitHub → repo → **Actions → "Deploy to GitHub Pages" → Run workflow**. Needed after changing a secret or variable.

### Moving to a custom domain (e.g. estudiorupit.com)

1. GitHub → Settings → Pages → *Custom domain*, and set the DNS records GitHub asks for.
2. In `deploy.yml`, change `BASE_PATH` from `/estudio-rupit/` to `/`.
3. In Storyblok, update the Visual Editor preview URL.
4. In EmailJS and reCAPTCHA, add the new domain to the allowed domains.

---

## EmailJS

The contact form (`/contacto`) sends e-mails straight from the browser through EmailJS, so no server is needed.
Code: [`src/lib/email.ts`](../src/lib/email.ts) and [`src/pages/ContactPage.tsx`](../src/pages/ContactPage.tsx).

### How it is configured

1. **Email Services**: a Gmail (or other) service connected to the account that sends the e-mails →
   `VITE_EMAILJS_SERVICE_ID`.
2. **Email Templates**: the main template → `VITE_EMAILJS_TEMPLATE_ID`.
   - **To Email**: the studio address that receives the requests (the recipient is set here, not in the code).
   - **Reply To**: `{{email}}`, so replying answers the person who wrote.
   - **Subject**: `Nueva solicitud: {{nombres}}`
   - **Content**: uses the form variables `{{nombres}}`, `{{email}}`, `{{fecha}}`, `{{lugar}}`, `{{necesidad}}`,
     `{{dudas}}`.
   - **Settings → reCAPTCHA V2 verification**: enabled, with the reCAPTCHA *secret* key.
3. **Account → General**: the *Public Key* → `VITE_EMAILJS_PUBLIC_KEY`.
4. **Account → Security**: allowed domains (`mariasuevos.github.io`, `localhost`), rate limit enabled, and
   *"Allow EmailJS API for non-browser applications"* kept **disabled**.

### Copy to the sender (two templates)

EmailJS sends a copy to the person who fills in the form through its **Auto-Reply** feature, which is attached to a
template. So there are two identical templates:

| Template | Auto-Reply | Variable | Selected when |
|---|---|---|---|
| Main | On | `VITE_EMAILJS_TEMPLATE_ID` | `VITE_EMAILJS_SEND_COPY=true` (default) |
| Twin | Off | `VITE_EMAILJS_TEMPLATE_ID_NO_COPY` | `VITE_EMAILJS_SEND_COPY=false` |

Both must keep reCAPTCHA enabled. If `SEND_COPY=false` and the twin ID is missing, the form will not send (a warning
appears in the browser console). If any of the three main variables is missing, the form shows the error message.

> **Known issue:** with `VITE_EMAILJS_SEND_COPY=true` the Auto-Reply copy currently arrives at the studio inbox
> (a duplicate) instead of at the sender. EmailJS sends the Auto-Reply to the address configured in the
> templates, and the sender's address is only set in *Reply To*, not in *From* / *To*. Keep `SEND_COPY=false` until
> the Auto-Reply template is fixed to send to `{{email}}`, then test it with a personal address.

### Changing the form fields

The field names are the template variables, so a new field needs changes in the code (`FIELDS` in `ContactPage.tsx`,
`ContactMessage` in `email.ts`, `CONTACT_FIELDS` in `src/lib/storyblok.ts` and `scripts/storyblok/schema.mjs`) **and** in both EmailJS templates.

---

## Google reCAPTCHA v2

The "No soy un robot" checkbox on the contact form. Code: [`src/components/Recaptcha.tsx`](../src/components/Recaptcha.tsx).

### How it is configured

- Key type: **reCAPTCHA v2 → "I'm not a robot" Checkbox**, created at https://www.google.com/recaptcha/admin.
- Domains: `mariasuevos.github.io` and `localhost` (add the custom domain if there is one).
- **Site key** → `VITE_RECAPTCHA_SITE_KEY` (public, used by the browser).
- **Secret key** → only in EmailJS (each template → *Settings* → *Enable reCAPTCHA V2 verification*).

### How it works

1. The component loads Google's script only on the contact page, in Spanish (`hl=es`).
2. When the visitor ticks the box, Google returns a one-time token.
3. The token is sent to EmailJS as `g-recaptcha-response`; EmailJS verifies it with the secret key and refuses to send
   otherwise. So even someone who copies the public EmailJS keys cannot send e-mails without solving the captcha.
4. After each attempt the checkbox is reset, because a token can only be used once.

Without `VITE_RECAPTCHA_SITE_KEY` the checkbox is not shown and the form sends without it. **If the site key is
removed, also disable reCAPTCHA in the EmailJS templates**, or every submission will be rejected.

---

## Anti-spam measures

Besides reCAPTCHA and the EmailJS security settings, the form itself ([`ContactPage.tsx`](../src/pages/ContactPage.tsx)):

- **Honeypot**: a hidden `website` field that only bots fill in; those submissions are silently ignored.
- **Minimum time**: submissions less than 3 seconds after opening the page are ignored.
- **Maximum length** per field (120 characters for name and e-mail, up to 3000 for the text areas).
- **Duplicate blocking**: an identical request already sent from the same browser is not sent again (stored in
  `localStorage`, last 20 requests); the visitor sees the *duplicate* message instead.
- **Double-click protection** while a request is being sent.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Form always shows the error message | Missing `VITE_EMAILJS_*` variable in the build, wrong ID, domain not allowed in EmailJS, or reCAPTCHA enabled in EmailJS but no site key on the site. Check the browser console. |
| Captcha box does not appear | `VITE_RECAPTCHA_SITE_KEY` missing in the build, or the current domain is not in the reCAPTCHA key's domains |
| Changes in Storyblok do not appear on the site | They were saved but not **published**, or the browser shows a cached page: reload. Check the console for Storyblok errors (token, region) |
| The visual editor shows a blank page or "not found" | Wrong preview URL (Settings → Visual Editor), or the page is not HTTPS |
| Deploy fails in the "build" step | Usually `content:pull`: wrong `VITE_STORYBLOK_TOKEN` / region in GitHub. Read the workflow log |
| Changed a secret but nothing changed | `VITE_*` values are read at build time: re-run the workflow |
| E-mails stop arriving mid-month | EmailJS free plan limit (200/month) reached |
