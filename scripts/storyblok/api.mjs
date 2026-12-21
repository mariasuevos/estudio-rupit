/*
 * Small helpers for Storyblok's APIs, used by the scripts in this folder (Node, no SDK needed).
 * Settings come from .env (see .env.example).
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const HOSTS = {
  eu: { cdn: "https://api.storyblok.com/v2/cdn", mapi: "https://mapi.storyblok.com/v1" },
  us: { cdn: "https://api-us.storyblok.com/v2/cdn", mapi: "https://api-us.storyblok.com/v1" },
  ca: { cdn: "https://api-ca.storyblok.com/v2/cdn", mapi: "https://api-ca.storyblok.com/v1" },
  ap: { cdn: "https://api-ap.storyblok.com/v2/cdn", mapi: "https://api-ap.storyblok.com/v1" },
};

export const region = () => {
  const r = process.env.VITE_STORYBLOK_REGION || "eu";
  if (!HOSTS[r]) throw new Error(`VITE_STORYBLOK_REGION desconocida: ${r} (usa eu, us, ca o ap)`);
  return r;
};

export function need(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Falta ${name} en el archivo .env (mira .env.example).`);
  return value;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Management API call (personal access token). Free plan: 3 calls per second, so calls are spaced out. */
export async function mapi(method, path, body) {
  const url = `${HOSTS[region()].mapi}/spaces/${need("STORYBLOK_SPACE_ID")}${path}`;
  for (let attempt = 0; ; attempt++) {
    await sleep(350);
    const res = await fetch(url, {
      method,
      headers: { Authorization: need("STORYBLOK_PERSONAL_TOKEN"), "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    // 429 = too many calls (wait and retry), unless Storyblok refuses for another reason (it then sends an error_code)
    if (res.status === 429 && !data.error_code && attempt < 5) {
      await sleep(1000 * 2 ** attempt);
      continue;
    }
    if (!res.ok) throw Object.assign(new Error(`${method} ${path} → ${res.status} ${JSON.stringify(data)}`), { code: data.error_code });
    return data;
  }
}

/** Every published story, as the site reads them (Content Delivery API, public token). */
export async function fetchPublishedStories(token = need("VITE_STORYBLOK_TOKEN")) {
  const cdn = HOSTS[region()].cdn;
  const space = await fetch(`${cdn}/spaces/me?token=${token}`).then((r) => r.json());
  const cv = space?.space?.version;
  const stories = [];
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({ token, version: "published", per_page: "100", page: String(page) });
    if (cv) params.set("cv", String(cv));
    const res = await fetch(`${cdn}/stories?${params}`);
    if (!res.ok) throw new Error(`Storyblok ${res.status}: ${await res.text()}`);
    const { stories: batch } = await res.json();
    stories.push(...batch);
    if (batch.length < 100) break;
  }
  return stories;
}

/** Saves the stories the site bundles (only the fields it uses), sorted so the file only changes with the content. */
export function writeSnapshot(stories) {
  const slim = stories
    .map(({ id, slug, full_slug, content }) => ({ id, slug, full_slug, content }))
    .sort((a, b) => a.full_slug.localeCompare(b.full_slug));
  const file = resolve("content/storyblok.json");
  writeFileSync(file, JSON.stringify({ stories: slim }, null, 2) + "\n");
  return file;
}
