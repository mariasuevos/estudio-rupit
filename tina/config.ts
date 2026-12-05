import { defineConfig } from "tinacms";
import { focusField } from "./FocusField";

// Set by Tina Cloud in production; local mode needs none of them.
const branch =
  process.env.TINA_BRANCH ||
  process.env.GITHUB_BRANCH ||
  process.env.VERCEL_GIT_COMMIT_REF ||
  process.env.HEAD ||
  "main";

/**
 * Media folders: every image/video field uploads into its page's folder inside public/uploads
 * (inicio/, sobre-rupit/, servicios/, proyectos/, paginas/), so the media library stays organised.
 */
const uploadTo = (folder: string) => () => folder;

/** How the home photos are cropped: full screen on a computer and on a phone. */
const HERO_PREVIEWS = [
  { label: "Ordenador", ratio: "16 / 10" },
  { label: "Móvil", ratio: "9 / 19" },
];

/** A list of photos with a caption, reused by every service option. */
const photoListField = {
  type: "object" as const,
  name: "items",
  label: "Fotos",
  list: true,
  ui: { itemProps: (item: { caption?: string }) => ({ label: item?.caption || "Foto" }) },
  fields: [
    { type: "image" as const, name: "image", label: "Foto", required: true, uploadDir: uploadTo("servicios") },
    { type: "string" as const, name: "caption", label: "Pie de foto" },
    { type: "string" as const, name: "alt", label: "Descripción de la foto (accesibilidad)" },
  ],
};

/**
 * Formatted text: bold, italic, links and a size per paragraph (the editor's "Heading 2/3/4" are shown on the site
 * as large / medium / small text, never as titles). Saved as Markdown; the site renders it (src/lib/richText.ts).
 */
const RICH_HELP =
  "Selecciona palabras para ponerlas en negrita (B), cursiva (I) o convertirlas en enlace. Tamaño de un párrafo: en el menú de bloques, «Heading 2» = grande, «Heading 3» = mediana, «Heading 4» = pequeña («Paragraph» = normal). Intro = párrafo nuevo; Mayús + Intro = salto de línea.";
const richText = (name: string, label: string, description?: string, { lists = false } = {}) => ({
  type: "rich-text" as const,
  name,
  label,
  description: description ? `${description} ${RICH_HELP}` : RICH_HELP,
  overrides: {
    toolbar: ["heading" as const, "bold" as const, "italic" as const, "link" as const, ...(lists ? ["ul" as const] : [])],
    headingLevels: ["h2" as const, "h3" as const, "h4" as const],
  },
});

/** Text of a service category or option. */
const serviceDescriptionField = richText(
  "description",
  "Texto",
  "En ordenador, arriba a la derecha bajo «estudio rupit»; en móvil, encima de las fotos (en mayúsculas). Puede quedar vacío.",
);

export default defineConfig({
  branch,
  clientId: process.env.TINA_CLIENT_ID || null,
  token: process.env.TINA_TOKEN || null,

  // Collections with a `router` open in the visual editor: the page on the right, updating live as you type
  // (the site reads its content through useTina, see src/content.ts). Routes are relative to build.basePath.
  build: {
    outputFolder: "admin", // admin UI served at /admin
    basePath: (process.env.BASE_PATH || "").replace(/^\/|\/$/g, ""), // "estudio-rupit" on GitHub Pages
    publicFolder: "public",
  },
  media: {
    tina: {
      mediaRoot: "uploads",
      publicFolder: "public",
    },
  },

  schema: {
    collections: [
      {
        name: "settings",
        label: "Ajustes del sitio",
        path: "content",
        format: "json",
        match: { include: "site" },
        ui: { allowedActions: { create: false, delete: false } },
        fields: [
          { type: "string", name: "title", label: "Nombre del sitio", isTitle: true, required: true },
          { type: "string", name: "description", label: "Descripción", ui: { component: "textarea" } },
          {
            type: "object",
            name: "nav",
            label: "Navegación",
            description:
              "4 enlaces. Inicio: media luna, punto, punto, punto (izq. → dcha.). Páginas interiores: punto, punto, punto, media luna (arriba → abajo).",
            list: true,
            ui: { itemProps: (item) => ({ label: item?.label }) },
            fields: [
              { type: "string", name: "label", label: "Texto", required: true },
              { type: "string", name: "href", label: "Enlace", required: true },
            ],
          },
          {
            type: "object",
            name: "footer",
            label: "Pie de página",
            fields: [
              { type: "string", name: "instagram", label: "Instagram", description: "Usuario, p. ej. @estudio.rupit" },
              { type: "string", name: "email", label: "Email" },
              {
                type: "string",
                name: "tagline",
                label: "Descripción",
                description: "Los saltos de línea se respetan.",
                ui: { component: "textarea" },
              },
              {
                type: "object",
                name: "legalLinks",
                label: "Enlaces legales",
                list: true,
                ui: { itemProps: (item) => ({ label: item?.label }) },
                fields: [
                  { type: "string", name: "label", label: "Texto", required: true },
                  {
                    type: "string",
                    name: "href",
                    label: "Enlace",
                    description: "Las páginas legales están en Páginas (p. ej. /aviso-legal).",
                    required: true,
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        name: "home",
        label: "Inicio",
        path: "content",
        format: "json",
        match: { include: "home" },
        ui: { allowedActions: { create: false, delete: false } },
        fields: [
          { type: "image", name: "heroImage", label: "Foto de portada", uploadDir: uploadTo("inicio") },
          {
            type: "string",
            name: "heroFocus",
            label: "Encuadre de la foto de portada",
            ui: { component: focusField({ image: "heroImage", fallback: "50% 0%", previews: HERO_PREVIEWS }) },
          },
          { type: "string", name: "heroAlt", label: "Descripción de la foto (accesibilidad)" },
          {
            type: "image",
            name: "heroHoverImage",
            uploadDir: uploadTo("inicio"),
            label: "Foto al pasar el ratón por el menú",
            description: "Sustituye a la foto de portada mientras el ratón está sobre la media luna o un punto del logo.",
          },
          {
            type: "string",
            name: "heroHoverFocus",
            label: "Encuadre de la foto al pasar el ratón",
            ui: { component: focusField({ image: "heroHoverImage", fallback: "50% 0%", previews: HERO_PREVIEWS }) },
          },
          { type: "string", name: "heroHoverAlt", label: "Descripción de la foto al pasar el ratón (accesibilidad)" },
        ],
      },
      {
        name: "about",
        label: "Sobre rupit",
        path: "content",
        format: "json",
        match: { include: "sobre-rupit" },
        ui: { allowedActions: { create: false, delete: false }, router: () => "sobre-rupit" },
        fields: [
          { type: "string", name: "heading", label: "Titular (cursiva, en mayúsculas)", ui: { component: "textarea" } },
          richText("intro", "Texto (cursiva)"),
          richText("closing", "Frase final (sobre los nombres)"),
          { type: "string", name: "nameLeft", label: "Nombre izquierda" },
          { type: "string", name: "nameRight", label: "Nombre derecha" },
          {
            type: "object",
            name: "gallery",
            label: "Fotos (van pasando solas)",
            description: "Se muestran en este orden, una tras otra, cada pocos segundos. Puedes añadir todas las que quieras.",
            list: true,
            ui: { itemProps: (item) => ({ label: item?.alt || item?.image }) },
            fields: [
              { type: "image", name: "image", label: "Foto", required: true, uploadDir: uploadTo("sobre-rupit") },
              {
                type: "string",
                name: "focus",
                label: "Encuadre",
                ui: {
                  component: focusField({
                    image: "image",
                    fallback: "50% 50%",
                    previews: [
                      { label: "Ordenador", ratio: "1 / 1" },
                      { label: "Móvil", ratio: "5 / 3" },
                    ],
                  }),
                },
              },
              { type: "string", name: "alt", label: "Descripción de la foto (accesibilidad)" },
            ],
          },
        ],
      },
      {
        name: "services",
        label: "Servicios",
        path: "content",
        format: "json",
        match: { include: "servicios" },
        ui: { allowedActions: { create: false, delete: false }, router: () => "servicios" },
        fields: [
          richText("intro", "Texto de la página general (arriba a la derecha, antes de elegir categoría)"),
          {
            type: "object",
            name: "media",
            label: "Vídeos y fotos de la página general",
            description:
              "Se ven al entrar en servicios, antes de elegir ninguna categoría, uno debajo de otro a la derecha del menú. Si no llegan al final de la pantalla, se repiten.",
            list: true,
            ui: { itemProps: (item) => ({ label: item?.file?.split("/").pop() || "Vídeo o foto" }) },
            fields: [
              { type: "image", name: "file", label: "Vídeo (.mp4) o foto", required: true, uploadDir: uploadTo("servicios") },
              { type: "string", name: "alt", label: "Descripción de la foto (accesibilidad)" },
            ],
          },
          {
            type: "object",
            name: "categories",
            label: "Categorías (menú de la izquierda)",
            description:
              "Cada categoría tiene su propia lista de fotos. Si tiene opciones desplegables, al pulsarla se despliegan a su derecha y se siguen viendo los vídeos y fotos de la página general hasta elegir una opción.",
            list: true,
            ui: { itemProps: (item) => ({ label: item?.title }) },
            fields: [
              { type: "string", name: "title", label: "Nombre", required: true },
              serviceDescriptionField,
              photoListField,
              {
                type: "boolean",
                name: "optionsInfoOnly",
                label: "Opciones solo informativas",
                description:
                  "Activado: las opciones se ven en el lateral como lista, pero no se pueden pulsar. La categoría es una sola página con sus propias fotos (las de las opciones no se usan).",
              },
              {
                type: "object",
                name: "subcategories",
                label: "Opciones desplegables (p. ej. las de Papelería o Escenografía)",
                list: true,
                ui: { itemProps: (item) => ({ label: item?.title }) },
                fields: [
                  { type: "string", name: "title", label: "Nombre", required: true },
                  serviceDescriptionField,
                  photoListField,
                ],
              },
            ],
          },
        ],
      },
      {
        name: "projects",
        label: "Proyectos",
        path: "content",
        format: "json",
        match: { include: "proyectos" },
        ui: { allowedActions: { create: false, delete: false }, router: () => "proyectos" },
        fields: [
          richText("intro", "Texto de entrada (cursiva, arriba a la derecha)", "Puede quedar vacío."),
          {
            type: "object",
            name: "projects",
            label: "Proyectos (un carrusel cada uno)",
            list: true,
            ui: { itemProps: (item) => ({ label: item?.title }) },
            fields: [
              { type: "string", name: "title", label: "Nombre (pie del carrusel)" },
              {
                type: "object",
                name: "photos",
                label: "Fotos del carrusel",
                list: true,
                ui: { itemProps: (item) => ({ label: item?.alt || item?.image?.split("/").pop() }) },
                fields: [
                  { type: "image", name: "image", label: "Foto", required: true, uploadDir: uploadTo("proyectos") },
                  { type: "string", name: "alt", label: "Descripción de la foto (accesibilidad)" },
                ],
              },
            ],
          },
        ],
      },
      {
        name: "contact",
        label: "Contacto",
        path: "content",
        format: "json",
        match: { include: "contacto" },
        ui: { allowedActions: { create: false, delete: false }, router: () => "contacto" },
        fields: [
          richText("text", "Texto (debajo del formulario, mayúsculas en cursiva)"),
          { type: "string", name: "submitLabel", label: "Texto del botón" },
          { type: "string", name: "successMessage", label: "Mensaje al enviar correctamente" },
          { type: "string", name: "duplicateMessage", label: "Mensaje si se envía otra vez lo mismo" },
          { type: "string", name: "captchaMessage", label: "Mensaje si no se marca «No soy un robot»" },
          { type: "string", name: "errorMessage", label: "Mensaje si falla el envío" },
          {
            type: "object",
            name: "fields",
            label: "Campos del formulario",
            description: "Textos de cada campo. Los campos en sí no se pueden añadir ni quitar (los usa el e-mail).",
            fields: [
              ["nombres", "Nombres"],
              ["email", "E-mail"],
              ["fecha", "Fecha prevista"],
              ["lugar", "Lugar"],
              ["necesidad", "¿Para qué nos necesitáis?"],
              ["dudas", "Cualquier otra duda"],
            ].map(([name, label]) => ({
              type: "object" as const,
              name,
              label,
              fields: [
                { type: "string" as const, name: "label", label: "Título" },
                { type: "string" as const, name: "hint", label: "Aclaración (pequeña, junto al título)" },
                { type: "string" as const, name: "placeholder", label: "Texto de ejemplo dentro del campo" },
              ],
            })),
          },
        ],
      },
      {
        name: "page",
        label: "Páginas",
        path: "content/pages",
        format: "json",
        ui: {
          // The file name is the page URL: content/pages/aviso-legal.json → /aviso-legal
          router: ({ document }) => document._sys.filename,
        },
        fields: [
          { type: "string", name: "title", label: "Título (nombre)", isTitle: true, required: true },
          { type: "string", name: "subtitle", label: "Subtítulo (cursiva)" },
          richText("body", "Texto", "Lista con viñetas: botón de lista, o empieza la línea con «- ».", { lists: true }),
          { type: "image", name: "image", label: "Imagen", uploadDir: uploadTo("paginas") },
          { type: "string", name: "imageAlt", label: "Descripción de la imagen (accesibilidad)" },
        ],
      },
    ],
  },
});
