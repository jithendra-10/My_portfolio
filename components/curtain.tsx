"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { notes } from "@/content/notes";
import { projects } from "@/content/projects";
import { useMotion } from "@/lib/motion";

const COLUMNS = 8;
/** Must match .curtain in globals.css: one column's trip plus the last column's delay. */
const COVER = 460;
const REVEAL = 620;

function destination(path: string) {
  const project = projects.find((p) => path === `/work/${p.slug}`);
  if (project) return { room: project.slug, label: project.name };
  const note = path.startsWith("/notes/") && notes.find((n) => path === `/notes/${n.slug}`);
  if (note) return { room: note.project, label: "Notes" };
  return { room: "persimmon", label: { "/": "Jithendra", "/work": "Work", "/resume": "Resume", "/notes": "Notes" }[path] ?? "" };
}

type Trip = { from: string; covered: boolean; room: string; label: string };

/** A wall of blocks in the next page's colour rises, the page changes behind it, and it leaves. */
export function Curtain() {
  const router = useRouter();
  const path = usePathname();
  const moving = useMotion();
  const [trip, setTrip] = useState<Trip | null>(null);
  const leaving = trip !== null && trip.covered && path !== trip.from;
  const busy = trip !== null;

  useEffect(() => {
    if (!moving) return;
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.("a");
      if (!link || link.dataset.open || link.target || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault(); // Next's own link handler then stands back.
      if (busy) return;
      const href = url.pathname + url.search + url.hash;
      router.prefetch(href);
      setTrip({ from: location.pathname, covered: false, ...destination(url.pathname) });
      setTimeout(() => {
        router.push(href);
        setTrip((t) => t && { ...t, covered: true });
      }, COVER);
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, [busy, moving, router]);

  // Take the wall away once it has left, or if a page never arrives.
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setTrip(null), leaving ? REVEAL : 5000);
    return () => clearTimeout(timer);
  }, [busy, leaving]);

  if (!trip) return null;
  return (
    <div aria-hidden="true" data-room={trip.room} data-leaving={leaving || undefined} className="curtain print:hidden">
      {Array.from({ length: COLUMNS }, (_, i) => (
        <i key={i} style={{ "--i": i } as CSSProperties} />
      ))}
      <b>{trip.label}</b>
    </div>
  );
}
