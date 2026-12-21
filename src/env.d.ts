/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STORYBLOK_TOKEN?: string;
  readonly VITE_STORYBLOK_REGION?: string;
  readonly VITE_EMAILJS_SERVICE_ID?: string;
  readonly VITE_EMAILJS_TEMPLATE_ID?: string;
  readonly VITE_EMAILJS_TEMPLATE_ID_NO_COPY?: string;
  readonly VITE_EMAILJS_PUBLIC_KEY?: string;
  readonly VITE_EMAILJS_SEND_COPY?: string;
  readonly VITE_RECAPTCHA_SITE_KEY?: string;
  readonly VITE_UMAMI_WEBSITE_ID?: string;
  readonly VITE_UMAMI_SCRIPT_URL?: string;
}
