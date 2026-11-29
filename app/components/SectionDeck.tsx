"use client";

import { Children, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

import { HeroMedia } from "./sections/HeroMedia";

const sections = [
  { id: "inicio", key: "home" },
  { id: "servicios", key: "services" },
  { id: "proyectos", key: "projects" },
  { id: "filosofia", key: "philosophy" },
  { id: "contacto", key: "contact" },
] as const;

export function SectionDeck({ children }: { children: ReactNode }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const [active, setActive] = useState<string | null>(null);
  const [introReady, setIntroReady] = useState(false);
  const [introLeaving, setIntroLeaving] = useState(false);
  const root = useRef<HTMLElement>(null);
  const transferFocus = useRef(false);
  const gesture = useRef({ lastWheel: 0, lockedUntil: 0, consumed: false });
  const panels = Children.toArray(children);
  const selectedIndex = sections.findIndex((item) => item.id === active);

  useEffect(() => {
    const element = root.current;
    if (!element || !active) return;
    const content = element.querySelector<HTMLElement>(`#deck-panel-${active}`);
    if (!content) return;
    let touch: { x: number; y: number } | null = null;

    const canScroll = (target: EventTarget | null, direction: number) => {
      let node: Element | null = target instanceof Element ? target : content;
      while (node && content.contains(node)) {
        if (node instanceof HTMLElement && /auto|scroll/.test(getComputedStyle(node).overflowY)) {
          const remaining = node.scrollHeight - node.clientHeight;
          if (direction > 0 ? node.scrollTop < remaining - 2 : node.scrollTop > 2) return true;
        }
        if (node === content) break;
        node = node.parentElement;
      }
      return false;
    };
    const advance = (direction: number) => {
      const now = performance.now();
      if (now < gesture.current.lockedUntil) return;
      gesture.current.lockedUntil = now + 950;
      // A section can consume navigation to advance its own sequence first.
      const section = content.querySelector(".snap-panel");
      if (section && !section.dispatchEvent(new CustomEvent("vhetra:section-step", {
        cancelable: true,
        detail: { direction },
      }))) return;
      const next = sections[selectedIndex + direction];
      if (!next) return;
      transferFocus.current = content.contains(document.activeElement);
      const destination = element.querySelector<HTMLElement>(`#deck-panel-${next.id}`);
      if (destination) destination.scrollTop = direction > 0 ? 0 : destination.scrollHeight;
      setActive(next.id);
      window.history.pushState(null, "", `#${next.id}`);
    };
    const blocked = (event: Event) => event.defaultPrevented || !!document.querySelector("dialog[open]");
    const wheel = (event: WheelEvent) => {
      if (blocked(event) || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const now = performance.now();
      if (now - gesture.current.lastWheel > 180) gesture.current.consumed = false;
      gesture.current.lastWheel = now;
      if (gesture.current.consumed || now < gesture.current.lockedUntil) {
        event.preventDefault();
        return;
      }
      const direction = event.deltaY > 0 ? 1 : -1;
      if (canScroll(event.target, direction)) return;
      event.preventDefault();
      gesture.current.consumed = true;
      advance(direction);
    };
    const start = (event: TouchEvent) => {
      touch = !blocked(event) && event.touches.length === 1
        ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    };
    const move = (event: TouchEvent) => {
      if (!touch || blocked(event) || event.touches.length !== 1) return;
      const deltaY = touch.y - event.touches[0].clientY;
      const deltaX = touch.x - event.touches[0].clientX;
      if (Math.abs(deltaX) >= Math.abs(deltaY)) return;
      const direction = deltaY > 0 ? 1 : -1;
      if (canScroll(event.target, direction)) {
        touch = { x: event.touches[0].clientX, y: event.touches[0].clientY };
        return;
      }
      event.preventDefault();
      if (Math.abs(deltaY) < 42) return;
      touch = null;
      advance(direction);
    };
    const end = () => { touch = null; };
    content.addEventListener("wheel", wheel, { passive: false });
    content.addEventListener("touchstart", start, { passive: true });
    content.addEventListener("touchmove", move, { passive: false });
    content.addEventListener("touchend", end);
    content.addEventListener("touchcancel", end);
    return () => {
      content.removeEventListener("wheel", wheel);
      content.removeEventListener("touchstart", start);
      content.removeEventListener("touchmove", move);
      content.removeEventListener("touchend", end);
      content.removeEventListener("touchcancel", end);
    };
  }, [active, selectedIndex]);

  useEffect(() => {
    const sync = () => {
      const id = window.location.hash.slice(1);
      setActive(sections.some((section) => section.id === id) ? id : null);
    };
    const navigate = (event: Event) => {
      const id = (event as CustomEvent<{ id: string }>).detail.id;
      if (sections.some((section) => section.id === id)) {
        event.preventDefault();
        transferFocus.current = !!document.activeElement?.closest(".deck-sheet-content");
        setActive(id);
      }
    };
    const initialFrame = window.requestAnimationFrame(() => { sync(); setIntroReady(true); });
    const element = root.current;
    element?.addEventListener("vhetra:section-navigate", navigate);
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.cancelAnimationFrame(initialFrame);
      element?.removeEventListener("vhetra:section-navigate", navigate);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  useEffect(() => {
    if (!active || !transferFocus.current) return;
    const timer = window.setTimeout(() => {
      root.current?.querySelector<HTMLElement>(`#deck-panel-${active}`)?.focus({ preventScroll: true });
      transferFocus.current = false;
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 620);
    return () => window.clearTimeout(timer);
  }, [active]);

  useEffect(() => {
    if (!introReady || active !== null) return;
    const timer = window.setTimeout(() => setIntroLeaving(true), 3000);
    return () => window.clearTimeout(timer);
  }, [active, introReady]);

  useEffect(() => {
    if (!introLeaving || active !== null) return;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800;
    const timer = window.setTimeout(() => {
      if (document.querySelector("dialog[open]")) return;
      setActive("inicio");
      setIntroLeaving(false);
      window.history.replaceState(null, "", "#inicio");
    }, duration);
    return () => window.clearTimeout(timer);
  }, [active, introLeaving]);

  function open(id: string | null) {
    if (document.querySelector("dialog[open]")) return;
    setIntroLeaving(false);
    transferFocus.current = false;
    setActive(id);
    window.history.pushState(null, "", id ? `#${id}` : window.location.pathname + window.location.search);
  }

  return (
    <main ref={root} className={`section-deck snap-page ${active ? "is-open" : "is-overview"} ${introLeaving ? "is-intro-leaving" : ""}`}>
      <div className="deck-tools">
        <button type="button" onClick={() => open(null)} aria-label={locale === "es" ? "Ver todas las fichas" : "View all sections"}>VH<span>.</span></button>
        <div><Link href={pathname} locale="es" aria-current={locale === "es" ? "page" : undefined}>ES</Link><span>/</span><Link href={pathname} locale="en" aria-current={locale === "en" ? "page" : undefined}>EN</Link></div>
      </div>
      <div className="deck-overlay-wordmark" aria-hidden="true"><span className="brand-desktop">VHETRA</span><span className="brand-mobile">VH</span><span>.</span></div>
      <div className="deck-panels">
        {sections.map((section, index) => {
          const depth = selectedIndex < 0 ? index : index === selectedIndex ? 0 : 1 + index - (index > selectedIndex ? 1 : 0);
          return (
            <div key={section.id} className={`deck-sheet ${index % 2 ? "is-dark" : "is-light"} ${active === section.id ? "is-active" : ""}`} style={{ "--sheet-index": index, "--sheet-depth": depth } as CSSProperties}>
              <div className="deck-folder-surface">
              {index === 0 && <div className="deck-hero-background" aria-hidden="true"><HeroMedia enabled={active === null || active === "inicio"} /><div className="deck-hero-wash" /></div>}
              <button type="button" id={`deck-tab-${section.id}`} className="deck-tab" onClick={() => open(section.id)} aria-controls={`deck-panel-${section.id}`} aria-expanded={active === section.id} aria-current={active === section.id ? "location" : undefined}
                onKeyDown={(event) => {
                  let next: number;
                  if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % sections.length;
                  else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index + sections.length - 1) % sections.length;
                  else if (event.key === "Home") next = 0;
                  else if (event.key === "End") next = sections.length - 1;
                  else return;
                  event.preventDefault();
                  root.current?.querySelector<HTMLElement>(`#deck-tab-${sections[next].id}`)?.focus({ preventScroll: true });
                }}>
                <span className="deck-tab-label">{t(section.key)}</span>
              </button>
              <div id={`deck-panel-${section.id}`} className="deck-sheet-content" role="region" aria-labelledby={`deck-tab-${section.id}`} inert={active !== section.id} aria-hidden={active !== section.id} tabIndex={-1}>
                {panels[index]}
              </div>
              </div>
            </div>
          );
        })}
      </div>

    </main>
  );
}
