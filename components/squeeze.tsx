"use client";

import { useCallback, useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { afterIntro } from "@/lib/intro";
import { useMotion } from "@/lib/motion";

const MIN = 50;
const MAX = 150;

/**
 * How far each letter of the name reaches, in em, at widths of 50, 75, 100, 125 and 150%. Measured from Anybody at
 * weight 900. Letters are placed with these numbers and moved with transforms, so the page never shifts:
 * not when the font arrives, and not when the letters change width.
 */
const REACH: Record<string, number[]> = {
  J: [0.369, 0.548, 0.728, 0.908, 1.087],
  ı: [0.188, 0.256, 0.324, 0.393, 0.461],
  t: [0.28, 0.424, 0.567, 0.711, 0.855],
  h: [0.37, 0.544, 0.719, 0.894, 1.068],
  e: [0.375, 0.55, 0.724, 0.899, 1.074],
  n: [0.37, 0.542, 0.715, 0.888, 1.06],
  d: [0.37, 0.551, 0.732, 0.914, 1.095],
  r: [0.37, 0.543, 0.716, 0.889, 1.062],
  a: [0.382, 0.556, 0.729, 0.903, 1.076],
  G: [0.373, 0.563, 0.753, 0.944, 1.134],
  u: [0.372, 0.543, 0.713, 0.884, 1.055],
  i: [0.19, 0.261, 0.332, 0.403, 0.474],
};
const TRACKING = -0.01;

function reach(letter: string, width: number) {
  const at = REACH[letter];
  const step = Math.min(3, Math.floor((width - MIN) / 25));
  return at[step] + (at[step + 1] - at[step]) * ((width - MIN) / 25 - step) + TRACKING;
}

/** Where each letter starts, in em, and where the word ends. */
function starts(letters: string[], widths: number[]) {
  let x = 0;
  const from = letters.map((l, i) => {
    const start = x;
    x += reach(l, widths[i]);
    return start;
  });
  return { from, end: x };
}
const place = (x: number) => `translateX(${x.toFixed(4)}em)`;

/** Narrow on the left, wide on the right: the word opens up as it passes the check. */
const ramp = (n: number) => Array.from({ length: n }, (_, i) => MIN + (MAX - MIN) * (i / (n - 1)) ** 2);
const sum = (widths: number[]) => widths.reduce((a, b) => a + b, 0);

/** Letters near the pointer widen and the others give way, so the word always fills its line. */
function around(at: number, n: number) {
  const widths = Array.from({ length: n }, (_, i) => MIN + (MAX - MIN) * Math.exp(-(((i + 0.5 - at) / 1.5) ** 2)));
  const total = sum(ramp(n));
  for (let pass = 0; pass < 6; pass++) {
    const spare = total - sum(widths);
    const free = widths.filter((w) => (spare > 0 ? w < MAX : w > MIN)).length;
    if (!free || Math.abs(spare) < 0.5) break;
    widths.forEach((w, i) => (widths[i] = Math.min(MAX, Math.max(MIN, w + spare / free))));
  }
  return widths;
}

/** Tells the 3D scene that the letters are moving, because one of them carries its first object. */
export const LETTERS_MOVE = "lettersmove";

/** `dot` replaces the dot of the first "i". */
export function Squeeze({ word, dot }: { word: string; dot?: ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  const moving = useMotion();
  /** A dotless letter waits for its own dot. */
  const letters = [...(dot ? word.replace("i", "ı") : word)];
  const rest = ramp(letters.length);
  const { from, end } = starts(letters, rest);
  const apply = useCallback((widths: number[]) => {
    const all = [...(box.current?.querySelectorAll<HTMLElement>("[data-letter]") ?? [])];
    const { from } = starts(all.map((el) => el.dataset.letter!), widths);
    all.forEach((el, i) => {
      el.style.setProperty("--w", `${widths[i]}%`);
      el.style.transform = place(from[i]);
    });
    window.dispatchEvent(new Event(LETTERS_MOVE));
  }, []);

  // Once the page has loaded and the opening scene is over, a wave runs through the word, as if a pointer had crossed it.
  useEffect(() => {
    if (!moving) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const n = word.length;
    const wave = () => {
      for (let step = 0; step <= n; step++)
        timers.push(setTimeout(() => apply(step < n ? around(step + 0.5, n) : ramp(n)), 500 + step * 110));
    };
    let unhook = () => {};
    const loaded = () => (unhook = afterIntro(wave));
    if (document.readyState === "complete") loaded();
    else window.addEventListener("load", loaded, { once: true });
    return () => {
      window.removeEventListener("load", loaded);
      unhook();
      timers.forEach(clearTimeout);
    };
  }, [apply, moving, word]);

  return (
    <span
      ref={box}
      className="squeeze"
      style={{ width: `${end.toFixed(4)}em` }}
      onPointerMove={(e: PointerEvent<HTMLSpanElement>) => {
        if (!moving) return;
        const r = e.currentTarget.getBoundingClientRect();
        apply(around(((e.clientX - r.left) / r.width) * letters.length, letters.length));
      }}
      onPointerLeave={() => apply(rest)}
    >
      <span className="sr-only">{word}</span>
      {letters.map((l, i) => (
        <span key={i} data-letter={l} aria-hidden="true" style={{ "--w": `${rest[i]}%`, transform: place(from[i]) } as CSSProperties}>
          {l}
          {l === "ı" && dot}
        </span>
      ))}
    </span>
  );
}
