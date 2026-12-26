import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./theme-script";

/** Sent after the colours change, for the line and the 3D blocks, which copy them. */
export const THEME_CHANGE = "themechange";

const isLight = () => document.documentElement.dataset.theme === "light";

function subscribe(notify: () => void) {
  window.addEventListener(THEME_CHANGE, notify);
  return () => window.removeEventListener(THEME_CHANGE, notify);
}

export const useLight = () => useSyncExternalStore(subscribe, isLight, () => false);

export function toggleTheme() {
  const theme = isLight() ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {} // Storage is blocked: it still works for this visit.
  window.dispatchEvent(new Event(THEME_CHANGE));
}
