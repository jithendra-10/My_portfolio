"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { draw } from "@/lib/draw";
import { getForm } from "@/lib/forms";
import { INTRO_END } from "@/lib/intro";
import { drawIntro, LANDED, mixPaint, OVER, scattered, stem, STEM_UP, type Stage } from "@/lib/intro-scene";

const one = draw([getForm("whole")[0]]);
/** A letter shoots up, overshoots and settles. */
const SPRING: Keyframe[] = [
  { scale: "1 0", easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
  { scale: "1 1.2", offset: 0.4, easing: "ease-in-out" },
  { scale: "1 0.92", offset: 0.65, easing: "ease-in-out" },
  { scale: "1 1.03", offset: 0.85, easing: "ease-in-out" },
  { scale: "1 1" },
];

/** Reads where the name is. The letters keep their places while they are flat. */
function measure(dot: HTMLElement): Stage | null {
  const letter = dot.closest<HTMLElement>("[data-letter]")!;
  const matrix = dot.querySelector("svg")?.getScreenCTM();
  if (!matrix) return null;
  const box = letter.getBoundingClientRect();
  return {
    width: window.innerWidth,
    height: window.innerHeight,
    floor: box.bottom,
    dot: { x: matrix.e, y: matrix.f, unit: matrix.a, stem: box.bottom - dot.getBoundingClientRect().bottom },
  };
}

/** Small cubes gather into one, which rolls in, hops onto the "i" and makes the name spring up. Any scroll, tap or key skips it. */
export function Intro() {
  const box = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    // The code is here, so the page need not give up on the scene.
    root.dataset.introReady = "";
    const canvas = box.current?.querySelector("canvas");
    const dot = document.querySelector<HTMLElement>("[data-dot]");
    let frame = 0;
    let animations: Animation[] = [];
    const letters = [...document.querySelectorAll<HTMLElement>("[data-letter]")];
    const i = dot?.closest<HTMLElement>("[data-letter]");
    const inputs = ["wheel", "touchmove", "keydown", "pointerdown", "scroll", "resize"];

    const finish = () => {
      cancelAnimationFrame(frame);
      inputs.forEach((e) => window.removeEventListener(e, skip));
      i?.style.removeProperty("scale");
      const playing = root.dataset.intro;
      delete root.dataset.intro;
      if (playing) window.dispatchEvent(new Event(INTRO_END));
    };
    const skip = () => {
      animations.forEach((a) => a.cancel());
      finish();
      setOver(true);
    };

    const start = () => {
      const ctx = root.dataset.intro === "wait" && window.scrollY < 2 ? canvas?.getContext("2d") : null;
      const stage = ctx && dot && measure(dot);
      if (!canvas || !ctx || !stage || !i) {
        finish();
        // Nothing to play: take the hidden scene out of the page.
        queueMicrotask(() => setOver(true));
        return;
      }

      const paint = mixPaint(getComputedStyle(box.current!));
      const density = Math.min(2, window.devicePixelRatio);
      canvas.width = stage.width * density;
      canvas.height = stage.height * density;
      canvas.style.width = `${stage.width}px`;
      canvas.style.height = `${stage.height}px`;
      ctx.scale(density, density);
      drawIntro(ctx, 0, stage, paint);
      root.dataset.intro = "play";
      inputs.forEach((e) => window.addEventListener(e, skip, { passive: true }));

      let time = 0;
      let before = 0;
      const next = (now: number) => {
        // A hidden tab or a busy moment pauses the scene instead of cutting it short.
        time += before ? Math.min(0.05, (now - before) / 1000) : 0;
        before = now;
        drawIntro(ctx, time, stage, paint);
        if (time > STEM_UP) i.style.scale = `1 ${stem(time).toFixed(4)}`;
        if (time >= LANDED && !animations.length) {
          const home = letters.indexOf(i);
          animations = letters.flatMap((l, k) =>
            l === i ? [] : l.animate(SPRING, { duration: 620, delay: 30 + Math.abs(k - home) * 22, fill: "both" }),
          );
        }
        if (time < OVER) {
          frame = requestAnimationFrame(next);
          return;
        }
        animations.forEach((a) => a.cancel());
        finish();
        setOver(true);
      };
      frame = requestAnimationFrame(next);
    };

    // The still cubes wait until the page has finished starting up, so the first moves are smooth.
    const idle = "requestIdleCallback" in window;
    const waiting = idle ? requestIdleCallback(start, { timeout: 600 }) : setTimeout(start, 120);
    return () => {
      if (idle) cancelIdleCallback(waiting as number);
      else clearTimeout(waiting);
      animations.forEach((a) => a.cancel());
      finish();
    };
  }, []);

  if (over) return null;
  return (
    <div ref={box} aria-hidden="true" data-room="wine" className="intro">
      {/* Shown until the code arrives. The canvas starts from the same picture. */}
      <svg className="blocks absolute size-0">
        <defs>
          <symbol id="cube" viewBox={one.viewBox} overflow="visible">
            {one.blocks[0].faces.map((f) => <polygon key={f.side} className={`cube-${f.side}`} points={f.points} />)}
          </symbol>
        </defs>
      </svg>
      {scattered.map((s, k) => (
        <svg
          key={k}
          className={`blocks t-${s.tone}`}
          style={{ left: `${(s.x * 100).toFixed(2)}%`, top: `${(s.y * 100).toFixed(2)}%`, "--size": s.size.toFixed(3) } as CSSProperties}
        >
          <use href="#cube" />
        </svg>
      ))}
      <canvas />
    </div>
  );
}
