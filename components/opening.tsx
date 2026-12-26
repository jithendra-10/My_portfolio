"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useMotion } from "@/lib/motion";

const GROW = 560;
const EASE = "cubic-bezier(0.7, 0, 0.2, 1)";
/** If a page never arrives, take the picture away. */
const GIVE_UP = 5000;

const at = (r: { left: number; top: number; width: number; height: number }, radius: number): Keyframe => ({
  left: `${r.left}px`,
  top: `${r.top}px`,
  width: `${r.width}px`,
  height: `${r.height}px`,
  borderRadius: `${radius}px`,
});
const full = () => at({ left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }, 0);

/** Puts the picture of a project on top of everything. */
function show(el: HTMLElement, t: Trip) {
  el.getAnimations().forEach((a) => a.cancel());
  el.querySelector("img")!.src = t.src;
  el.dataset.room = t.slug;
  el.hidden = false;
}

type Trip = { slug: string; from: string; to: string; src: string; back?: boolean };

/**
 * A click on a project's screen grows it until it fills the window, then it lifts off the project's page.
 * The browser's back button plays it the other way, into the laptop it came from.
 */
export function Opening() {
  const router = useRouter();
  const path = usePathname();
  const moving = useMotion();
  const box = useRef<HTMLDivElement>(null);
  const trip = useRef<Trip | null>(null);
  const last = useRef<Trip | null>(null);
  const here = useRef(path);

  useEffect(() => {
    const el = box.current;
    if (!moving || !el) return;
    let timer: ReturnType<typeof setTimeout>;
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!link) return;
      const screen = link.dataset.open && link.querySelector("img");
      // Any other link leaves the usual way, so there is no laptop to go back into.
      if (!screen) return void (last.current = null);
      e.preventDefault(); // Next's own link handler then stands back.
      if (trip.current) return;
      const to = new URL(link.href).pathname;
      const t = { slug: link.dataset.open!, from: location.pathname, to, src: screen.currentSrc || screen.src };
      router.prefetch(to);
      const start = at(screen.getBoundingClientRect(), 4);
      show(el, t);
      trip.current = last.current = t;
      timer = setTimeout(() => {
        if (trip.current !== t) return;
        el.hidden = true;
        trip.current = null;
      }, GIVE_UP);
      el.animate([start, full()], { duration: GROW, easing: EASE, fill: "forwards" }).finished.then(
        () => router.push(to),
        () => {},
      );
    };
    document.addEventListener("click", click, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", click, true);
    };
  }, [moving, router]);

  // The new page is here, but not painted yet: uncover it, or cover it first if this is the way back.
  useLayoutEffect(() => {
    const before = here.current;
    here.current = path;
    const el = box.current;
    const l = last.current;
    if (el && l && before === l.to && path === l.from) {
      trip.current = { ...l, back: true };
      show(el, trip.current);
      el.animate([full(), full()], { duration: 1, fill: "forwards" });
    }
    const t = trip.current;
    if (!el || !t || path !== (t.back ? t.from : t.to)) return;
    let gone = false;
    const leave = (frames: Keyframe[], duration: number) =>
      el.animate(frames, { duration, easing: EASE, fill: "forwards" }).finished.then(
        () => {
          if (gone) return;
          el.hidden = true;
          trip.current = null;
        },
        () => {},
      );
    // Wait until the page is drawn and the browser has scrolled back to its old place.
    const timer = setTimeout(() => {
      if (!t.back) return void leave([full(), { ...full(), top: `${-window.innerHeight * 1.02}px` }], GROW);
      const screen = document.querySelector(`a[data-open="${t.slug}"] img`)?.getBoundingClientRect();
      const seen = screen && screen.bottom > 0 && screen.top < window.innerHeight;
      leave(seen ? [full(), at(screen, 4)] : [{ ...full(), opacity: 1 }, { ...full(), opacity: 0 }], GROW);
    }, t.back ? 160 : 60);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [path]);

  return (
    <div ref={box} hidden aria-hidden="true" className="opening print:hidden">
      {/* A copy of a picture that is already loaded, so next/image has nothing to add. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" />
    </div>
  );
}
