import React, { useEffect, useState } from "react";
import { wrapFieldsWithMeta } from "tinacms";

/**
 * "Encuadre" field for photos the site crops: shows the photo of the same item, and clicking on it picks
 * the point that must always stay visible. Saved as "x% y%" (CSS object-position); empty = the default.
 * Below, previews of how the photo is cropped on the site (one per `previews` entry: label + aspect ratio).
 */
type Preview = { label: string; ratio: string };
type Options = {
  /** Name of the image field next to this one (same object) */
  image: string;
  /** Point used when nothing is chosen, e.g. "50% 0%" (top centre) */
  fallback: string;
  previews: Preview[];
};

/** Value at a dotted path ("gallery.2.image") inside the form values. */
function valueAt(values: unknown, path: string[]): unknown {
  return path.reduce<unknown>((v, key) => (v == null ? undefined : (v as Record<string, unknown>)[key]), values);
}

/** Admin runs at <base>/admin/; media paths saved by Tina start at the site root ("/uploads/…"). */
function mediaUrl(src: string) {
  if (!src.startsWith("/")) return src;
  const base = window.location.pathname.split("/admin")[0];
  return base + src;
}

/*
 * Tina passes `form` (and more) to custom field components, but the schema's type for `ui.component` only
 * declares `field`, `input` and `meta`, hence the loose props type of the returned component.
 */
type SchemaComponent = (props: any) => React.JSX.Element;

export const focusField = ({ image, fallback, previews }: Options): SchemaComponent =>
  wrapFieldsWithMeta(({ input, form }) => {
    // The sibling image: same path, last part replaced by the image field's name
    const imagePath = [...String(input.name).split(".").slice(0, -1), image];
    const [src, setSrc] = useState(() => valueAt(form.getState().values, imagePath) as string | undefined);
    useEffect(
      () => form.subscribe(({ values }: { values: unknown }) => setSrc(valueAt(values, imagePath) as string | undefined), { values: true }),
      [form, input.name],
    );

    const value: string = input.value || "";
    const point = value || fallback;
    const [x, y] = point.split(" ").map((n) => parseFloat(n));

    if (!src) {
      return <p style={{ fontSize: 13, opacity: 0.7 }}>Elige primero una foto para poder ajustar su encuadre.</p>;
    }

    const pick = (e: React.MouseEvent<HTMLDivElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      const px = Math.round(((e.clientX - r.left) / r.width) * 100);
      const py = Math.round(((e.clientY - r.top) / r.height) * 100);
      input.onChange(`${Math.min(100, Math.max(0, px))}% ${Math.min(100, Math.max(0, py))}%`);
    };

    return (
      <div style={{ display: "grid", gap: 10 }}>
        <p style={{ fontSize: 13, margin: 0, opacity: 0.8 }}>
          Haz clic en la parte de la foto que debe verse siempre: al recortarla, la web la mantiene a la vista.
        </p>
        <div
          onClick={pick}
          style={{ position: "relative", cursor: "crosshair", lineHeight: 0, borderRadius: 4, overflow: "hidden", maxWidth: 420 }}
        >
          <img src={mediaUrl(src)} alt="" style={{ width: "100%", height: "auto", display: "block" }} draggable={false} />
          <span
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: 22,
              height: 22,
              marginLeft: -11,
              marginTop: -11,
              borderRadius: "50%",
              border: "2px solid white",
              boxShadow: "0 0 0 2px rgba(0,0,0,0.6)",
              pointerEvents: "none",
            }}
          />
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
          {previews.map((p) => (
            <figure key={p.label} style={{ margin: 0, display: "grid", gap: 4 }}>
              <img
                src={mediaUrl(src)}
                alt=""
                style={{ height: 90, aspectRatio: p.ratio, objectFit: "cover", objectPosition: point, borderRadius: 3 }}
              />
              <figcaption style={{ fontSize: 11, opacity: 0.7 }}>{p.label}</figcaption>
            </figure>
          ))}
        </div>

        {value && (
          <button
            type="button"
            onClick={() => input.onChange("")}
            style={{ justifySelf: "start", fontSize: 12, textDecoration: "underline", background: "none", border: 0, padding: 0, cursor: "pointer" }}
          >
            Volver al encuadre por defecto
          </button>
        )}
      </div>
    );
  });
