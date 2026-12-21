/*
 * Live content from Storyblok, in the browser (loaded on its own, after the page has shown, see src/content.ts).
 *
 * Public site: fetches the published stories once.
 * Visual editor (Storyblok opens the site with ?_storyblok=… in the URL): fetches the drafts and, through
 * Storyblok's "bridge" script, updates the page while typing; saving or publishing reloads it.
 */
import { StoryblokClient, loadStoryblokBridge } from "@storyblok/js";
import type { SbStory } from "./storyblok";

const TOKEN = import.meta.env.VITE_STORYBLOK_TOKEN;
/** Region of the Storyblok space: eu (default), us, ca, ap. */
const REGION = import.meta.env.VITE_STORYBLOK_REGION || "eu";

export const inEditor = () => new URLSearchParams(window.location.search).has("_storyblok");

/** Loads the live stories into `setStories`. Returns a clean-up function (nothing to undo for now). */
export async function loadLive(setStories: (update: (stories: SbStory[]) => SbStory[]) => void): Promise<() => void> {
  if (!TOKEN) return () => {};
  const editor = inEditor();
  const client = new StoryblokClient({ accessToken: TOKEN, region: REGION });
  const stories = (await client.getAll("cdn/stories", { version: editor ? "draft" : "published" })) as SbStory[];
  if (stories.length > 0) setStories(() => stories);
  if (!editor) return () => {};

  await loadStoryblokBridge();
  const bridge = new window.StoryblokBridge();
  // Every keystroke in the editor: the edited story replaces its saved version
  bridge.on("input", (event) => {
    const story = event?.story as SbStory | undefined;
    if (story) setStories((current) => current.map((s) => (s.id === story.id ? { ...s, content: story.content } : s)));
  });
  bridge.on(["published", "change"], () => window.location.reload());
  return () => {};
}
