/** How the tool logos move about on a laptop: strolling, hopping, being thrown and climbing back. No drawing here. */

export type Mode = "wait" | "walk" | "peek" | "flip" | "leap" | "held" | "fly";
export type Player = {
  mode: Mode;
  /** Centre, in pixels from the left end of the laptop's top edge. Up is positive. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  roll: number;
  /** How fast it rolls, and the way it faces, from -1 to 1. */
  whirl: number;
  face: number;
  goal: number;
  /** Seconds in this mode, and seconds left to stand still. */
  t: number;
  pause: number;
  from: { x: number; y: number };
  delay: number;
  floor: number;
};
export type Stage = {
  /** Size of a logo, the length of the edge, how far down the ground is, and the sides of the screen. */
  big: number;
  width: number;
  ground: number;
  left: number;
  right: number;
  /** Where the pointer is along the edge, while it is just above it. */
  near: number | null;
  /** Nobody is there: finish the step, and start nothing new. */
  tired: boolean;
};

const GRAVITY = 2600;
const LEAP = 0.95;
/** Standing height, in logos. The feet are behind the edge, so that round and flat logos all touch it. */
const STAND = 0.36;
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

export const newPlayer = (): Player => ({
  mode: "wait", x: 0, y: 0, vx: 0, vy: 0, roll: 0, whirl: 0, face: 0, goal: 0, t: 0, pause: 0, from: { x: 0, y: 0 }, delay: 0, floor: 0,
});

/** A place on the edge that nobody else has or is going to. */
function freeSpot(p: Player, all: Player[], s: Stage) {
  const [lo, hi] = [s.big * 0.7, s.width - s.big * 0.7];
  let [best, room] = [p.goal, -1];
  for (let i = 0; i < 8; i++) {
    const at = between(lo, hi);
    const gap = Math.min(...all.map((o) => (o === p ? Infinity : Math.abs(o.goal - at))));
    if (gap > room) [best, room] = [at, gap];
    if (gap > s.big * 1.3) break;
  }
  return best;
}

export function leapTo(p: Player, goal: number, from: { x: number; y: number }, delay = 0) {
  Object.assign(p, { mode: "leap", t: 0, goal, from, delay, whirl: 0, x: from.x, y: from.y });
}

/** Everyone sets off for a new laptop, from wherever each was last seen. */
export function moveIn(all: Player[], starts: ({ x: number; y: number } | null)[], s: Stage) {
  const order = all.map((_, k) => k).sort(() => Math.random() - 0.5);
  all.forEach((p, k) => {
    const goal = s.width * ((order[k] + 0.5) / all.length);
    leapTo(p, goal, starts[k] ?? { x: goal, y: -s.big }, order[k] * 0.09);
  });
}

export function letGo(p: Player, tapped: boolean) {
  p.mode = "fly";
  p.t = p.floor = 0;
  if (tapped) [p.vx, p.vy] = [between(-90, 90), 880];
  p.vx = clamp(p.vx, -1900, 1900);
  p.vy = clamp(p.vy, -1900, 1900);
  p.whirl = tapped ? (Math.random() < 0.5 ? -9 : 9) : clamp(-p.vx / 90, -16, 16);
}

/** Moves one logo on by `step` seconds. Returns true while it still has something to finish. */
export function play(p: Player, k: number, all: Player[], s: Stage, step: number): boolean {
  const stand = s.big * STAND;
  p.t += step;

  if (p.mode === "held") {
    p.roll += (clamp(-p.vx / 1500, -0.5, 0.5) - p.roll) * Math.min(1, step * 10);
    return true;
  }

  if (p.mode === "leap") {
    const t = clamp((p.t - p.delay) / LEAP);
    const arc = 4 * t * (1 - t) * (s.big * 1.6 + Math.abs(p.from.x - p.goal) * 0.12);
    p.x = p.from.x + (p.goal - p.from.x) * t;
    p.y = p.from.y + (stand - p.from.y) * t * t * (3 - 2 * t) + arc;
    p.roll = (p.goal < p.from.x ? 1 : -1) * Math.PI * 2 * t;
    if (t === 1) Object.assign(p, { mode: "walk", roll: 0, t: 0, pause: between(0.3, 1.4) });
    return true;
  }

  if (p.mode === "fly") {
    const before = p.y;
    p.vy -= GRAVITY * step;
    p.x += p.vx * step;
    p.y += p.vy * step;
    p.roll += p.whirl * step;
    if (p.x < s.left + s.big / 2 || p.x > s.right - s.big / 2) {
      p.x = clamp(p.x, s.left + s.big / 2, s.right - s.big / 2);
      p.vx *= -0.7;
      p.whirl *= -0.7;
    }
    const onEdge = before >= stand && p.y < stand && p.x > 0 && p.x < s.width;
    const ground = -s.ground + stand;
    if (onEdge || p.y < ground) {
      p.y = onEdge ? stand : ground;
      p.vy *= -0.52;
      p.vx *= 0.78;
      // From here it rolls as far as it travels.
      p.whirl = -p.vx / (s.big / 2);
      p.floor++;
      if (Math.abs(p.vy) < 150 || p.floor > 5) {
        if (onEdge) Object.assign(p, { mode: "walk", t: 0, y: stand, goal: clamp(p.x, s.big * 0.7, s.width - s.big * 0.7), pause: 0.5, roll: Math.atan2(Math.sin(p.roll), Math.cos(p.roll)) });
        else leapTo(p, freeSpot(p, all, s), { x: p.x, y: p.y }, 0.25);
      }
    }
    if (p.mode === "fly" && p.t > 5) leapTo(p, freeSpot(p, all, s), { x: p.x, y: p.y });
    return true;
  }

  if (p.mode === "peek") {
    // Ducks behind the laptop, looks over the edge, and comes back up.
    const t = clamp(p.t / 2.1);
    const down = clamp(t * 6) * (1 - clamp((t - 0.82) * 6));
    const look = Math.max(0, Math.sin((t - 0.25) * Math.PI * 3.6)) * 0.45;
    p.y = stand - s.big * 0.95 * down * (1 - look);
    if (t === 1) Object.assign(p, { mode: "walk", t: 0, y: stand, pause: between(0.2, 0.9) });
    return true;
  }

  if (p.mode === "flip") {
    const t = clamp(p.t / 0.75);
    p.y = stand + s.big * 0.85 * 4 * t * (1 - t);
    p.roll = p.whirl * Math.PI * 2 * t * t * (3 - 2 * t);
    if (t === 1) Object.assign(p, { mode: "walk", t: 0, y: stand, roll: 0, whirl: 0, pause: between(0.4, 1.2) });
    return true;
  }

  if (p.mode !== "walk") return false;

  // They come to a pointer above the edge, and stand in line under it in the order they already have.
  if (s.near !== null) {
    const line = all.filter((o) => o.mode === "walk").sort((a, b) => a.x - b.x);
    const wide = (line.length - 1) * s.big * 1.06;
    const start = clamp(s.near - wide / 2, s.big * 0.7, Math.max(s.big * 0.7, s.width - s.big * 0.7 - wide));
    p.goal = start + line.indexOf(p) * s.big * 1.06;
    p.pause = 0.4;
  }
  p.goal = clamp(p.goal, s.big * 0.7, s.width - s.big * 0.7);
  const left = p.goal - p.x;
  const walking = Math.abs(left) > 2;
  if (walking) {
    const pace = s.big * (s.near === null ? 1.7 : 4);
    p.x += Math.sign(left) * Math.min(Math.abs(left), pace * step);
    p.face += (Math.sign(left) - p.face) * Math.min(1, step * 8);
    // Little steps, and a jump over anyone in the way.
    const stride = Math.sin(p.t * (s.near === null ? 11 : 19));
    p.roll = stride * 0.13;
    let hop = 0;
    all.forEach((o, i) => {
      if (o === p || o.mode !== "walk") return;
      const gap = Math.abs(o.x - p.x) / (s.big * 1.25);
      if (gap < 1 && (Math.abs(o.goal - o.x) <= 2 || i < k)) hop = Math.max(hop, Math.cos((gap * Math.PI) / 2) ** 2);
    });
    p.y += (stand + s.big * (0.1 * Math.abs(stride) + 0.8 * hop) - p.y) * Math.min(1, step * 24);
    return true;
  }
  p.face -= p.face * Math.min(1, step * 5);
  p.roll -= p.roll * Math.min(1, step * 9);
  p.y += (stand + s.big * 0.02 * Math.sin(p.t * 2.4 + k) - p.y) * Math.min(1, step * 14);
  p.pause -= step;
  if (p.pause > 0 || s.tired || s.near !== null) return false;
  const next = Math.random();
  p.t = 0;
  if (next < 0.55) p.goal = freeSpot(p, all, s);
  else if (next < 0.72) p.mode = "peek";
  else if (next < 0.88) Object.assign(p, { mode: "flip", whirl: Math.random() < 0.5 ? -1 : 1 });
  p.pause = between(0.6, 2.2);
  return true;
}
