let spare: HTMLCanvasElement | null = null;

function create() {
  const canvas = document.createElement("canvas");
  // Must match what Three.js asks for, because a canvas keeps its first settings.
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    depth: true,
    premultipliedAlpha: true,
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: true,
  });
  return gl ? canvas : null;
}

/** Checks for real WebGL support and keeps the canvas, because making a second one is slow. */
export function hasGraphics() {
  spare ??= create();
  return spare !== null;
}

/** Hands over the checked canvas once; after that, makes a new one. */
export function takeCanvas() {
  const canvas = spare ?? create();
  spare = null;
  return canvas;
}
