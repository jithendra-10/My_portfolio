"use client";

import { useMotion } from "@/lib/motion";
import { toggleTheme, useLight } from "@/lib/theme";

export function ThemeSwitch() {
  const light = useLight();
  const moving = useMotion();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={light}
      aria-label="Light theme"
      className="-m-2 grid size-10 cursor-pointer place-items-center hover:text-accent"
      onClick={() => {
        if (moving && document.startViewTransition) document.startViewTransition(toggleTheme);
        else toggleTheme();
      }}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
        <g className="sun">
          <rect x="7" y="7" width="10" height="10" />
          <path d="M10.5 1h3v3.5h-3zM10.5 19.5h3V23h-3zM1 10.5h3.5v3H1zM19.5 10.5H23v3h-3.5z" />
        </g>
        <path className="moon" d="M9 3a9.5 9.5 0 1 0 12 12A10 10 0 0 1 9 3z" />
      </svg>
    </button>
  );
}
