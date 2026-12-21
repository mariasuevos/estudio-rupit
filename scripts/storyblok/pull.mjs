/*
 * npm run content:pull — downloads the published content from Storyblok into content/storyblok.json,
 * the copy bundled with the site (see src/content.ts). Runs before every build on GitHub.
 * Without VITE_STORYBLOK_TOKEN it does nothing and the existing copy is used.
 */
import { fetchPublishedStories, writeSnapshot } from "./api.mjs";

if (!process.env.VITE_STORYBLOK_TOKEN) {
  console.log("content:pull: no hay VITE_STORYBLOK_TOKEN, se usa content/storyblok.json tal cual.");
} else {
  const stories = await fetchPublishedStories();
  if (stories.length === 0) throw new Error("Storyblok no ha devuelto ninguna historia publicada.");
  const file = writeSnapshot(stories);
  console.log(`content:pull: ${stories.length} historias → ${file}`);
}
