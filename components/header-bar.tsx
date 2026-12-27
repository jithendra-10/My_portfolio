"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/** How long the bar stays after the page stops moving: long enough to reach for a link. */
const REST = 1200;

/**
 * The header. Once you have scrolled past it, it comes back as a small tag while the page moves and leaves when it stops.
 * CSS keeps it there while the pointer or keyboard focus is on it.
 */
export function HeaderBar({ children }: { children: ReactNode }) {
  const bar = useRef<HTMLElement>(null);
  const path = usePathname();

  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const rooms = [...document.querySelectorAll<HTMLElement>("main [data-room]")];

    /** Wear the colours of the section behind the bar. */
    const dress = () => {
      const y = el.offsetHeight / 2;
      const room = rooms.findLast((r) => {
        const { top, bottom } = r.getBoundingClientRect();
        return top <= y && bottom > y;
      })?.dataset.room;
      if (room) el.dataset.room = room;
      else delete el.dataset.room;
    };
    const place = () => {
      // On the home page the header starts below the name.
      const home = document.querySelector<HTMLElement>("[data-name-screen]")?.offsetHeight ?? 0;
      if (window.scrollY <= home) {
        delete el.dataset.bar;
        delete el.dataset.room;
      } else if (!el.dataset.bar && window.scrollY > home + el.offsetHeight) el.dataset.bar = "waiting";
    };
    const scrolled = () => {
      const following = Boolean(el.dataset.bar);
      place();
      clearTimeout(timer);
      if (!el.dataset.bar) return;
      dress();
      // The first time it only moves out of sight, so that it can slide in.
      if (following) el.dataset.bar = "shown";
      timer = setTimeout(() => {
        if (el.dataset.bar) el.dataset.bar = "hidden";
      }, REST);
    };
    place();
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", scrolled);
      delete el.dataset.bar;
      delete el.dataset.room;
    };
  }, [path]);

  return (
    <header ref={bar} className="print:hidden">
      {children}
    </header>
  );
}
