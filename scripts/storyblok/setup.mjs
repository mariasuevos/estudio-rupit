/*
 * npm run storyblok:setup — prepares the Storyblok space and moves the old content into it (run once).
 *   1. Creates or updates the blocks and fields (scripts/storyblok/schema.mjs).
 *   2. Uploads every photo and video the old content uses (public/uploads) to Storyblok's media library.
 *   3. Creates (or overwrites) one story per page with the old texts (content/*.json) and publishes it.
 *   4. Downloads the result into content/storyblok.json (the copy bundled with the site).
 *
 * Steps 2–4 run only while the old content (content/site.json…) still exists, and they overwrite the stories:
 * only before editing in Storyblok. Already uploaded files are remembered in .storyblok-assets.json.
 * The migration is done and the old files were deleted (they are in git history, before commit "chore: remove
 * TinaCMS content"), so now it only updates the blocks and fields.
 *
 *   --schema-only  only step 1: after changing schema.mjs (adds or changes fields, keeps the content).
 *   --offline      only builds content/storyblok.json from the old content (local image paths), without Storyblok.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { toStoryblok } from "../../src/lib/richText.ts";
import { components } from "./schema.mjs";
import { fetchPublishedStories, mapi, writeSnapshot } from "./api.mjs";

const OFFLINE = process.argv.includes("--offline");
const SCHEMA_ONLY = process.argv.includes("--schema-only") || !existsSync(resolve("content/site.json"));
const read = (file) => JSON.parse(readFileSync(resolve("content", file), "utf8"));
const rich = (value) => toStoryblok(value ?? "");
const uid = () => randomUUID();
/** Like Promise.all(items.map(fn)), one at a time (uploads must not overlap). */
const seq = async (items, fn) => {
  const out = [];
  for (const item of items ?? []) out.push(await fn(item));
  return out;
};

/* ---------- media ---------- */

const CACHE_FILE = resolve(".storyblok-assets.json");
const cache = existsSync(CACHE_FILE) ? JSON.parse(readFileSync(CACHE_FILE, "utf8")) : {};

const CONTENT_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
};

/** Width × height of a photo (macOS `sips`); undefined for videos or if it cannot be read. */
function dimensions(file) {
  if (!/\.(jpe?g|png|webp|gif)$/i.test(file)) return undefined;
  try {
    const out = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", file], { encoding: "utf8" });
    const w = /pixelWidth: (\d+)/.exec(out)?.[1];
    const h = /pixelHeight: (\d+)/.exec(out)?.[1];
    return w && h ? { w: Number(w), h: Number(h) } : undefined;
  } catch {
    return undefined;
  }
}

/** Uploads one file (sign → S3 → finish) and returns its Storyblok asset. */
async function upload(localPath) {
  if (cache[localPath]) return cache[localPath];
  const file = resolve("public", decodeURIComponent(localPath).replace(/^\//, ""));
  const name = basename(file);
  const size = dimensions(file);
  const signed = await mapi("POST", "/assets/", {
    filename: name,
    ...(size ? { size: `${size.w}x${size.h}` } : {}),
    validate_upload: 1,
  });
  const form = new FormData();
  for (const [key, value] of Object.entries(signed.fields)) form.append(key, value);
  const type = signed.fields["Content-Type"] ?? CONTENT_TYPES[extname(name).toLowerCase()] ?? "application/octet-stream";
  form.append("file", new File([readFileSync(file)], name, { type }));
  const s3 = await fetch(signed.post_url, { method: "POST", body: form });
  if (!s3.ok) throw new Error(`Subida de ${localPath} → ${s3.status} ${await s3.text()}`);
  await mapi("GET", `/assets/${signed.id}/finish_upload`);
  const url = signed.pretty_url ?? signed.public_url;
  const asset = { id: Number(signed.id), filename: url?.startsWith("//") ? `https:${url}` : url, size };
  if (!asset.filename) throw new Error(`Storyblok no devolvió la dirección de ${localPath}: ${JSON.stringify(signed)}`);
  cache[localPath] = asset;
  writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
  console.log(`  ↑ ${localPath}`);
  return asset;
}

/** Files Storyblok refused (e.g. videos need a credit card on the space): reported at the end. */
const skipped = [];

/** "51% 43%" → Storyblok's focus point in pixels ("816x645:817x646"). */
function focusPoint(focus, size) {
  const m = /^([\d.]+)%\s+([\d.]+)%$/.exec(focus ?? "");
  if (!m || !size) return null;
  const x = Math.round((Number(m[1]) / 100) * size.w);
  const y = Math.round((Number(m[2]) / 100) * size.h);
  return `${x}x${y}:${x + 1}x${y + 1}`;
}

/** An asset field value from an old "/uploads/…" path (+ its alt text and crop point). */
async function asset(path, { alt, focus } = {}) {
  if (!path) return { fieldtype: "asset", id: null, filename: "", alt: "", focus: "" };
  if (OFFLINE) return { fieldtype: "asset", id: null, filename: path, alt: alt ?? "", focus: "" };
  let a;
  try {
    a = await upload(path);
  } catch (err) {
    if (!err.code) throw err;
    skipped.push(`${path} (${err.code})`);
    return { fieldtype: "asset", id: null, filename: "", alt: "", focus: "" };
  }
  return { fieldtype: "asset", id: a.id, filename: a.filename, alt: alt ?? "", focus: focusPoint(focus, a.size) ?? "", name: "", title: "", copyright: "" };
}
const assetList = async (items, get) => {
  const out = [];
  for (const item of items ?? []) {
    if (!get(item).path) continue;
    const a = await asset(get(item).path, get(item));
    if (a.filename) out.push(a);
  }
  return out;
};

/* ---------- stories from the old content ---------- */

async function buildStories() {
  const site = read("site.json");
  const home = read("home.json");
  const about = read("sobre-rupit.json");
  const services = read("servicios.json");
  const projects = read("proyectos.json");
  const contact = read("contacto.json");

  const navLink = (l) => ({ _uid: uid(), component: "nav_link", label: rich(l.label), href: l.href ?? "" });
  const photo = async (p) => ({ _uid: uid(), component: "photo", image: await asset(p.image, p), caption: rich(p.caption) });
  const serviceFields = async (o) => ({
    title: o.title ?? "",
    description: rich(o.description),
    description_on_phones: o.descriptionOnPhones !== false,
    photos: await seq((o.items ?? []).filter((p) => p.image), photo),
  });

  const stories = [
    {
      name: "Ajustes del sitio",
      slug: "ajustes",
      path: "/",
      content: {
        component: "settings",
        title: site.title ?? "",
        description: site.description ?? "",
        nav: (site.nav ?? []).map(navLink),
        footer_instagram: site.footer?.instagram ?? "",
        footer_email: site.footer?.email ?? "",
        footer_tagline: rich(site.footer?.tagline),
        legal_links: (site.footer?.legalLinks ?? []).map(navLink),
      },
    },
    {
      name: "Inicio",
      slug: "home",
      path: "/",
      content: {
        component: "home",
        hero_image: await asset(home.heroImage, { alt: home.heroAlt, focus: home.heroFocus }),
        hero_hover_image: await asset(home.heroHoverImage, { alt: home.heroHoverAlt, focus: home.heroHoverFocus }),
      },
    },
    {
      name: "Sobre rupit",
      slug: "sobre-rupit",
      content: {
        component: "about",
        heading: rich(about.heading),
        intro: rich(about.intro),
        closing: rich(about.closing),
        name_left: rich(about.nameLeft),
        name_right: rich(about.nameRight),
        gallery: await assetList(about.gallery, (p) => ({ path: p.image, alt: p.alt, focus: p.focus })),
      },
    },
    {
      name: "Servicios",
      slug: "servicios",
      content: {
        component: "services",
        media: await assetList(services.media, (m) => ({ path: m.file, alt: m.alt })),
        categories: await seq(services.categories, async (c) => ({
            _uid: uid(),
            component: "service_category",
            ...(await serviceFields(c)),
            options_info_only: Boolean(c.optionsInfoOnly),
            options: await seq(c.subcategories, async (s) => ({ _uid: uid(), component: "service_option", ...(await serviceFields(s)) })),
          })),
      },
    },
    {
      name: "Proyectos",
      slug: "proyectos",
      content: {
        component: "projects",
        intro: rich(projects.intro),
        projects: await seq(projects.projects, async (p) => ({
          _uid: uid(),
          component: "project",
          title: rich(p.title),
          photos: await assetList(p.photos, (f) => ({ path: f.image, alt: f.alt })),
        })),
      },
    },
    {
      name: "Contacto",
      slug: "contacto",
      content: {
        component: "contact",
        text: rich(contact.text),
        submit_label: rich(contact.submitLabel),
        success_message: rich(contact.successMessage),
        duplicate_message: rich(contact.duplicateMessage),
        captcha_message: rich(contact.captchaMessage),
        error_message: rich(contact.errorMessage),
        ...Object.fromEntries(
          Object.entries(contact.fields ?? {}).flatMap(([name, f]) => [
            [`${name}_label`, rich(f?.label)],
            [`${name}_hint`, rich(f?.hint)],
            [`${name}_placeholder`, f?.placeholder ?? ""],
          ]),
        ),
      },
    },
  ];

  for (const file of readdirSync(resolve("content/pages")).filter((f) => f.endsWith(".json")).sort()) {
    const page = read(`pages/${file}`);
    stories.push({
      name: String(page.title ?? file).replace(/[*_#\\]/g, "").trim(),
      slug: file.replace(/\.json$/, ""),
      content: {
        component: "page",
        title: rich(page.title),
        subtitle: rich(page.subtitle),
        body: rich(page.body),
        image: await asset(page.image, { alt: page.imageAlt }),
      },
    });
  }

  // Storyblok needs an id for every block
  for (const s of stories) s.content._uid = uid();
  return stories;
}

/* ---------- run ---------- */

if (OFFLINE) {
  const stories = (await buildStories()).map((s, i) => ({ id: i + 1, slug: s.slug, full_slug: s.slug, content: s.content }));
  console.log(`Copia local creada sin Storyblok: ${writeSnapshot(stories)}`);
  process.exit(0);
}

console.log("1/4 Bloques y campos…");
const existing = Object.fromEntries((await mapi("GET", "/components/")).components.map((c) => [c.name, c.id]));
for (const component of components) {
  if (existing[component.name]) await mapi("PUT", `/components/${existing[component.name]}`, { component });
  else await mapi("POST", "/components/", { component });
  console.log(`  ✓ ${component.display_name}`);
}

if (SCHEMA_ONLY) {
  console.log("Listo: solo se han actualizado los bloques y campos (el contenido no se ha tocado).");
  process.exit(0);
}

console.log("2/4 Fotos y vídeos (puede tardar unos minutos)…");
const stories = await buildStories();

console.log("3/4 Páginas…");
const current = Object.fromEntries(
  (await mapi("GET", "/stories/?per_page=100")).stories.map((s) => [s.full_slug, s.id]),
);
for (const story of stories) {
  const body = { story: { ...story, parent_id: 0 }, publish: 1 };
  if (current[story.slug]) await mapi("PUT", `/stories/${current[story.slug]}`, { ...body, force_update: 1 });
  else await mapi("POST", "/stories/", body);
  console.log(`  ✓ ${story.name}`);
}

console.log("4/4 Copia para la web…");
// Storyblok takes a few seconds to serve what was just published
await new Promise((r) => setTimeout(r, 5000));
const published = await fetchPublishedStories();
console.log(`  ${published.length} historias → ${writeSnapshot(published)}`);
console.log("Listo.");
if (skipped.length) console.warn(`\nNo se han podido subir (añádelos a mano en Storyblok):\n  ${skipped.join("\n  ")}`);

