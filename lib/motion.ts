import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

function subscribe(notify: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

/** Everything moves, unless the visitor's device asks for less motion. */
export const useMotion = () => useSyncExternalStore(subscribe, () => !window.matchMedia(query).matches, () => false);
