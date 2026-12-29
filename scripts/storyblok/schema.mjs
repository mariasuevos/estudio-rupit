/*
 * The blocks ("components") of the Storyblok space: what can be edited and how each field is shown to the editor.
 * Applied by `npm run storyblok:setup` (scripts/storyblok/setup.mjs), which creates or updates them.
 * The site reads these same field names in src/lib/storyblok.ts: keep both in sync.
 *
 * Content types (one story each): settings, home, about, services, projects, contact, page.
 * Nestable blocks (inside lists): nav_link, photo, service_category, service_option, project.
 */

/**
 * Font sizes for any selected words (the "Style" menu of the rich-text toolbar) → CSS class "rich-size-N"
 * (typography.css). Same list as FONT_SIZES in src/lib/richText.ts.
 */
const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72];
const STYLE_OPTIONS = FONT_SIZES.map((n) => ({ _uid: `size-${n}`, name: String(n), value: `rich-size-${n}` }));

const RICH_HELP =
  "Se ve tal cual lo escribes: mayúsculas y minúsculas incluidas. Selecciona palabras para ponerlas en negrita, cursiva, subrayado o enlace. Tamaño de letra: selecciona las palabras y elige el número en el menú de estilos (sin elegir nada, el tamaño de siempre). Alineación (izquierda, centro, derecha, justificado): por párrafo, con los botones de la barra; sin elegir, la de siempre. Intro = párrafo nuevo; Mayús + Intro = salto de línea.";

const rich = (display_name, description = "", { lists = false } = {}) => ({
  type: "richtext",
  display_name,
  description: [description, RICH_HELP].filter(Boolean).join(" "),
  customize_toolbar: true,
  toolbar: [
    "bold",
    "italic",
    "underline",
    "link",
    ...(lists ? ["list"] : []),
    "align-left",
    "align-center",
    "align-right",
    "align-justify",
    "unset",
    "undo",
    "redo",
  ],
  style_options: STYLE_OPTIONS,
});
const text = (display_name, description = "", extra = {}) => ({ type: "text", display_name, description, ...extra });
const image = (display_name, description = "") => ({
  type: "asset",
  display_name,
  description: [description, "Al elegir la foto puedes escribir su descripción (Alt) y marcar el punto que nunca se recorta (Focus point)."]
    .filter(Boolean)
    .join(" "),
  filetypes: ["images"],
});
const images = (display_name, description = "", filetypes = ["images"]) => ({
  type: "multiasset",
  display_name,
  description: [description, "Arrastra las fotos para cambiar el orden. En cada foto puedes escribir su descripción (Alt) y marcar el punto que nunca se recorta (Focus point)."]
    .filter(Boolean)
    .join(" "),
  filetypes,
});
const list = (display_name, components, description = "") => ({
  type: "bloks",
  display_name,
  description,
  restrict_components: true,
  restrict_type: "",
  component_whitelist: components,
});
const checkbox = (display_name, description = "", default_value = false) => ({
  type: "boolean",
  display_name,
  description,
  default_value,
});

/** Adds the position of each field (the order the editor shows them in). */
const fields = (schema) =>
  Object.fromEntries(Object.entries(schema).map(([name, field], pos) => [name, { pos, ...field }]));

const serviceFields = {
  title: text("Nombre", "Aparece en el menú de servicios y forma la dirección de su página.", { required: true }),
  description: rich("Texto", "En ordenador, arriba a la derecha bajo «estudio rupit»; en móvil, encima de las fotos. Puede quedar vacío."),
  description_on_phones: checkbox("Mostrar el texto también en móvil", "Marcado: el texto se ve en ordenador y en móvil. Sin marcar: solo en ordenador.", true),
  photos: list("Fotos", ["photo"], "Cada foto con su pie de foto."),
};

const CONTACT_FIELDS = [
  ["nombres", "Nombres"],
  ["email", "E-mail"],
  ["fecha", "Fecha prevista"],
  ["lugar", "Lugar"],
  ["necesidad", "¿Para qué nos necesitáis?"],
  ["dudas", "Cualquier otra duda"],
];

export const components = [
  /* ---------- nestable blocks ---------- */
  {
    name: "nav_link",
    display_name: "Enlace",
    is_nestable: true,
    is_root: false,
    preview_field: "href",
    schema: fields({
      label: rich("Texto"),
      href: text("Enlace", "Dirección dentro de la web, p. ej. /sobre-rupit o /aviso-legal.", { required: true }),
    }),
  },
  {
    name: "photo",
    display_name: "Foto con pie",
    is_nestable: true,
    is_root: false,
    schema: fields({
      image: image("Foto"),
      caption: rich("Pie de foto"),
    }),
  },
  {
    name: "service_option",
    display_name: "Opción de servicio",
    is_nestable: true,
    is_root: false,
    preview_field: "title",
    schema: fields(serviceFields),
  },
  {
    name: "service_category",
    display_name: "Categoría de servicio",
    is_nestable: true,
    is_root: false,
    preview_field: "title",
    schema: fields({
      ...serviceFields,
      options_info_only: checkbox(
        "Opciones solo informativas",
        "Activado: las opciones se ven como lista, pero no se pueden pulsar. La categoría es una sola página con sus propias fotos (las de las opciones no se usan).",
      ),
      options: list("Opciones desplegables", ["service_option"], "P. ej. las de Papelería o Escenografía."),
    }),
  },
  {
    name: "project",
    display_name: "Proyecto",
    is_nestable: true,
    is_root: false,
    schema: fields({
      title: rich("Nombre (pie del carrusel)"),
      photos: images("Fotos del carrusel"),
    }),
  },

  /* ---------- content types (one story each) ---------- */
  {
    name: "settings",
    display_name: "Ajustes del sitio",
    is_root: true,
    is_nestable: false,
    schema: fields({
      title: text("Nombre del sitio", "Lo que aparece en la pestaña del navegador y en Google.", { required: true }),
      description: { type: "textarea", display_name: "Descripción", description: "Para Google y al compartir la web." },
      nav: list(
        "Menú",
        ["nav_link"],
        "4 enlaces. Inicio: media luna, punto, punto, punto (izq. → dcha.). Páginas interiores: punto, punto, punto, media luna (arriba → abajo).",
      ),
      footer_instagram: text("Instagram", "Usuario, p. ej. @estudio.rupit"),
      footer_email: text("Email"),
      footer_tagline: rich("Descripción del pie de página"),
      legal_links: list("Enlaces legales", ["nav_link"], "Las páginas legales son las historias de tipo «Página» (p. ej. /aviso-legal)."),
    }),
  },
  {
    name: "home",
    display_name: "Inicio",
    is_root: true,
    is_nestable: false,
    schema: fields({
      hero_image: image("Foto de portada"),
      hero_hover_image: image(
        "Foto al pasar el ratón por el menú",
        "Sustituye a la foto de portada mientras el ratón está sobre la media luna o un punto del logo.",
      ),
    }),
  },
  {
    name: "about",
    display_name: "Sobre rupit",
    is_root: true,
    is_nestable: false,
    schema: fields({
      heading: rich("Titular (cursiva)"),
      intro: rich("Texto (cursiva)"),
      closing: rich("Frase final (abajo)"),
      line_height: {
        type: "option",
        display_name: "Interlineado del texto",
        description:
          "Espacio entre las líneas de todo el texto de la página. Más bajo = líneas más juntas. Vacío = el de siempre (1,05 en ordenador; 1,15 en móvil).",
        options: ["0.8", "0.85", "0.9", "0.95", "1", "1.05", "1.1", "1.15", "1.2", "1.3", "1.4", "1.5"].map((v) => ({
          name: v.replace(".", ","),
          value: v,
        })),
      },
      gallery: images("Fotos (van pasando solas)", "Se muestran en este orden, una tras otra, cada pocos segundos."),
    }),
  },
  {
    name: "services",
    display_name: "Servicios",
    is_root: true,
    is_nestable: false,
    schema: fields({
      media: images(
        "Vídeos y fotos de la página general",
        "Se ven al entrar en servicios, uno debajo de otro. Si no llegan al final de la pantalla, se repiten.",
        ["images", "videos"],
      ),
      categories: list("Categorías", ["service_category"], "Cada categoría tiene su propia lista de fotos y, si quiere, opciones desplegables."),
    }),
  },
  {
    name: "projects",
    display_name: "Proyectos",
    is_root: true,
    is_nestable: false,
    schema: fields({
      intro: rich("Texto de entrada (cursiva, arriba a la derecha)", "Puede quedar vacío."),
      projects: list("Proyectos (un carrusel cada uno)", ["project"]),
    }),
  },
  {
    name: "contact",
    display_name: "Contacto",
    is_root: true,
    is_nestable: false,
    schema: fields({
      text: rich("Texto (debajo del formulario, en cursiva)"),
      submit_label: rich("Texto del botón"),
      success_message: rich("Mensaje al enviar correctamente"),
      duplicate_message: rich("Mensaje si se envía otra vez lo mismo"),
      captcha_message: rich("Mensaje si no se marca «No soy un robot»"),
      error_message: rich("Mensaje si falla el envío"),
      ...Object.fromEntries(
        CONTACT_FIELDS.flatMap(([name, label]) => [
          [`${name}_label`, rich(`${label}: título`)],
          [`${name}_hint`, rich(`${label}: aclaración (pequeña, junto al título)`)],
          [`${name}_placeholder`, text(`${label}: texto de ejemplo dentro del campo`, "Sin formato: el navegador lo muestra siempre como texto simple.")],
        ]),
      ),
    }),
  },
  {
    name: "page",
    display_name: "Página",
    is_root: true,
    is_nestable: false,
    schema: fields({
      title: rich("Título"),
      subtitle: rich("Subtítulo (cursiva)"),
      body: rich("Texto", "Lista con viñetas: botón de lista.", { lists: true }),
      image: image("Imagen"),
    }),
  },
];
