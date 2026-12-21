import { useLayoutEffect, type RefObject } from "react";

const PHONES = "(max-width: 47.99rem)";

/**
 * Phones: keeps a page that must not scroll (sobre rupit, contacto) inside the screen. Its <main> has a fixed
 * height (see Layout.module.css); if the page is still taller than that (short phones, the iPhone's bottom bar…),
 * the whole page is scaled down (CSS zoom) just enough to fit, instead of being cut or scrolling.
 * `main` holds a single page element, which fills it (flex: 1).
 */
export function useFitContent(main: RefObject<HTMLElement | null>, enabled: boolean) {
  useLayoutEffect(() => {
    const el = main.current;
    if (!el || !enabled) return;
    const phones = window.matchMedia(PHONES);
    const update = () => {
      const page = el.firstElementChild as HTMLElement | null;
      if (!page) return;
      page.style.zoom = "";
      if (!phones.matches) return;
      const needed = page.scrollHeight;
      const available = page.clientHeight;
      if (needed > available + 1) page.style.zoom = String(Math.floor((available / needed) * 1000) / 1000);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    phones.addEventListener("change", update);
    document.fonts?.ready.then(update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
      phones.removeEventListener("change", update);
      const page = el.firstElementChild as HTMLElement | null;
      if (page) page.style.zoom = "";
    };
  }, [main, enabled]);
}
