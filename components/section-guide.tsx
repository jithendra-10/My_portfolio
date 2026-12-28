"use client";

import { useEffect, useRef } from "react";

type Stop = { id: string; label: string };

/** A column of small squares at the right edge of a wide screen: where you are on the page, and a way to jump. */
export function SectionGuide({ stops }: { stops: Stop[] }) {
  const guide = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = guide.current;
    if (!el) return;
    const links = [...el.querySelectorAll("a")];
    const sections = stops.flatMap(({ id }) => document.getElementById(id) ?? []);
    let waiting = 0;
    const update = () => {
      waiting = 0;
      const tops = sections.map((s) => s.getBoundingClientRect().top);
      const at = (y: number) => tops.findLastIndex((top) => top <= y);
      const here = at(window.innerHeight / 2);
      el.dataset.on = String(tops[0] < window.innerHeight * 0.3);
      links.forEach((a, i) => {
        if (i === here) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
        // Each square wears the colours of whatever is behind it.
        const { top, height } = a.getBoundingClientRect();
        const room = sections[Math.max(0, at(top + height / 2))]?.dataset.room;
        if (room && a.dataset.room !== room) a.dataset.room = room;
      });
    };
    const soon = () => {
      waiting ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(waiting);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [stops]);

  return (
    <nav ref={guide} aria-label="On this page" className="guide">
      <ul>
        {stops.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`}><span>{s.label}</span></a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
