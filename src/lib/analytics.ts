/**
 * Visit statistics with Umami (https://umami.is): no cookies and no personal data, so no consent banner
 * is needed. It only loads in the production build and only when VITE_UMAMI_WEBSITE_ID is set.
 * Umami follows React Router page changes on its own (it listens to the browser history).
 */
const WEBSITE_ID = import.meta.env.VITE_UMAMI_WEBSITE_ID?.trim();
const SCRIPT_URL = import.meta.env.VITE_UMAMI_SCRIPT_URL?.trim() || "https://cloud.umami.is/script.js";

export function loadAnalytics() {
  if (!import.meta.env.PROD || !WEBSITE_ID) return;
  const s = document.createElement("script");
  s.defer = true;
  s.src = SCRIPT_URL;
  s.dataset.websiteId = WEBSITE_ID;
  // Honour the browser's "Do Not Track" setting.
  s.dataset.doNotTrack = "true";
  document.head.appendChild(s);
}
