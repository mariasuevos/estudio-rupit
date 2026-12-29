import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Photo } from "../content";
import styles from "./Carousel.module.css";

/** Pixels the finger must travel sideways before it counts as a drag (not a tap or a vertical scroll) */
const DRAG_THRESHOLD = 8;
/** How quickly the push after letting go fades out (per millisecond) */
const FRICTION = 0.995;

/**
 * Row of photos that drifts slowly to the left in an endless loop.
 * The photo set is repeated enough times to always fill the screen; the position wraps
 * around after exactly one set, so the loop is seamless.
 * With a finger it can be dragged either way; when released it keeps the push for a moment,
 * then goes back to drifting. Vertical swipes still scroll the page.
 * Clicking (tapping) a photo calls onOpen(index) (used to show it full screen).
 */
export default function Carousel({
  photos,
  onOpen,
  offset = 0,
}: {
  photos: Photo[];
  onOpen: (index: number) => void;
  /** 0–1: how far into the loop this carousel starts, so rows are not in sync */
  offset?: number;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLDivElement>(null);
  const [setWidth, setSetWidth] = useState(0);
  const [copies, setCopies] = useState(2);

  // Motion state, kept in refs so the animation loop does not re-render
  const pos = useRef<number | null>(null); // px scrolled into the loop
  const velocity = useRef(0); // px/ms left over from a fling
  const drag = useRef<{ id: number; x: number; y: number; pos: number; active: boolean; lastX: number; lastT: number } | null>(null);
  const justDragged = useRef(false);

  useEffect(() => {
    const el = setRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth;
      setSetWidth(w);
      if (w > 0) setCopies(Math.max(2, Math.ceil(window.innerWidth / w) + 1));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || setWidth <= 0) return;
    if (pos.current === null) pos.current = offset * setWidth;

    const speed = (parseFloat(getComputedStyle(track).getPropertyValue("--carousel-speed")) || 40) / 1000; // px/ms
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const dt = Math.min(now - last, 100); // no jump after the tab was hidden
      last = now;
      if (!drag.current?.active) {
        const drift = reduced.matches ? 0 : speed;
        pos.current! += (drift + velocity.current) * dt;
        velocity.current *= FRICTION ** dt;
        if (Math.abs(velocity.current) < 0.001) velocity.current = 0;
      }
      pos.current = ((pos.current! % setWidth) + setWidth) % setWidth;
      track.style.transform = `translate3d(${-pos.current}px, 0, 0)`;
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [setWidth, offset]);

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse" || drag.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, pos: pos.current ?? 0, active: false, lastX: e.clientX, lastT: e.timeStamp };
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.active) {
      if (Math.abs(e.clientY - d.y) > Math.abs(dx)) return; // vertical: let the page scroll
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      d.active = true;
      velocity.current = 0;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) velocity.current = (d.lastX - e.clientX) / dt;
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
    pos.current = d.pos - dx;
  };

  const onPointerEnd = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.active) return;
    justDragged.current = true; // the tap that ends a drag must not open the photo
    setTimeout(() => (justDragged.current = false), 0);
    if (e.timeStamp - d.lastT > 80) velocity.current = 0; // finger stopped before lifting: no fling
    velocity.current = Math.max(-3, Math.min(3, velocity.current));
  };

  if (photos.length === 0) return null;

  return (
    <div
      className={styles.carousel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      <div ref={trackRef} className={styles.track}>
        {Array.from({ length: copies }, (_, copy) => (
          <div key={copy} ref={copy === 0 ? setRef : undefined} className={styles.set} aria-hidden={copy > 0 || undefined}>
            {photos.map((p, i) => (
              <button
                key={i}
                type="button"
                className={styles.photo}
                onClick={() => !justDragged.current && onOpen(i)}
                tabIndex={copy > 0 ? -1 : undefined}
                aria-label={`Ver foto ${i + 1} a pantalla completa`}
              >
                <img src={p.image} alt={copy > 0 ? "" : (p.alt ?? "")} draggable={false} />
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
