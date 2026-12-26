import type { FormName } from "./forms";

export const WIDE = "(min-width: 64rem)";

export type FormStop = {
  name: FormName;
  svg: SVGSVGElement;
  /** A line of text beside the drawing, in the way of the blocks. */
  note: HTMLElement | null;
  /** Centre of the drawing on the page. */
  x: number;
  y: number;
  /** Where the drawing's 0,0 sits, and its pixels per block. */
  originX: number;
  originY: number;
  scale: number;
  /** Top of the section it is in. Blocks change sides here, where there is no text. */
  row: number;
};
export type Route = { stops: FormStop[]; wide: boolean };

/** Reads the page: every drawing the blocks visit. The first is the dot of the "i" in the name. */
export function measureRoute(host: HTMLElement): Route {
  const base = host.getBoundingClientRect();
  const stops: FormStop[] = [];
  for (const el of host.querySelectorAll<HTMLElement>("[data-stop]")) {
    const svg = el.querySelector<SVGSVGElement>("svg.blocks");
    if (!svg) continue;
    const row = (el.closest("[data-room]") ?? el).getBoundingClientRect().top - base.top;
    const stop = { name: el.dataset.stop as FormName, svg, note: el.querySelector<HTMLElement>("[data-note]"), x: 0, y: 0, originX: 0, originY: 0, scale: 0, row };
    if (locate(stop, base)) stops.push(stop);
  }
  return { stops, wide: window.matchMedia(WIDE).matches };
}

/** Finds a drawing again, after its letter or its row has moved. */
export function locate(stop: FormStop, base: DOMRect) {
  const matrix = stop.svg.getScreenCTM();
  if (!matrix) return false;
  const r = stop.svg.getBoundingClientRect();
  stop.x = r.left - base.left + r.width / 2;
  stop.y = r.top - base.top + r.height / 2;
  stop.originX = matrix.e - base.left;
  stop.originY = matrix.f - base.top;
  stop.scale = matrix.a;
  return true;
}
