import { useLayoutEffect, useRef, useState } from "react";
import type { MediaItem } from "../content";
import styles from "./PhotoList.module.css";

/** Most copies of the list ever shown (a guard in case the media has no height yet). */
const MAX_COPIES = 8;

const isVideo = (src: string) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(src);

/**
 * Vertical list of looping videos and photos (services, general page). If the list ends before the
 * bottom of the screen, it is repeated until it reaches it, so the column is always full.
 */
export default function MediaLoop({ items }: { items: MediaItem[] }) {
  const media = items.filter((m) => m.file);
  const firstSet = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(1);

  useLayoutEffect(() => {
    const set = firstSet.current;
    if (!set) return;
    const update = () => {
      const { top, height } = set.getBoundingClientRect();
      if (height < 1) return; // videos/photos not loaded yet: the observer calls again when they are
      const gap = parseFloat(getComputedStyle(set).rowGap) || 0;
      const setTop = top + window.scrollY;
      // Copies needed so the last one goes past the bottom of the screen
      const needed = Math.ceil((window.innerHeight - setTop) / (height + gap));
      setCopies(Math.min(MAX_COPIES, Math.max(1, needed)));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(set);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [media.length]);

  const renderSet = (copy: number) =>
    media.map((m, i) =>
      isVideo(m.file!) ? (
        <video
          key={`${copy}-${i}`}
          className={styles.media}
          src={m.file}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
        />
      ) : (
        <img
          key={`${copy}-${i}`}
          className={styles.media}
          src={m.file}
          alt={copy === 0 ? (m.alt ?? "") : ""}
          loading={copy === 0 && i < 2 ? "eager" : "lazy"}
        />
      ),
    );

  if (media.length === 0) return null;
  return (
    <div className={styles.list}>
      <div ref={firstSet} className={styles.list}>
        {renderSet(0)}
      </div>
      {/* Repeats: decorative, hidden from screen readers */}
      {Array.from({ length: copies - 1 }, (_, c) => (
        <div key={c} className={styles.list} aria-hidden="true">
          {renderSet(c + 1)}
        </div>
      ))}
    </div>
  );
}
