import { sb, type PhotoItem } from "../content";
import { isEmptyRich, richToPlain } from "../lib/richText";
import RichText from "./RichText";
import styles from "./PhotoList.module.css";

/** Vertical list of photos, each with a small uppercase caption underneath. */
export default function PhotoList({ items }: { items: PhotoItem[] }) {
  return (
    <div className={styles.list}>
      {items.map((item, i) =>
        item.image ? (
          <figure key={i} className={styles.item} {...sb(item)}>
            <img src={item.image} alt={item.alt ?? richToPlain(item.caption)} loading={i < 2 ? "eager" : "lazy"} />
            {!isEmptyRich(item.caption) && (
              <figcaption className="t-caption">
                <RichText inline value={item.caption} />
              </figcaption>
            )}
          </figure>
        ) : null,
      )}
    </div>
  );
}
