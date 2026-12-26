import { centre } from "./draw";
import { getForm, type Tone } from "./forms";
import { PITCH, START_YAW } from "./turn";

/**
 * The opening scene: 64 blocks gather into one cube, it drops, rolls and hops like something alive, and lands on the
 * "i" of the name, where it stays as the dot. Everything here is worked out from the time alone, so any moment can be drawn.
 */

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};
const span = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
/** A knock that rings and dies away. */
const ring = (since: number, speed: number, fade: number) => (since < 0 ? 0 : Math.sin(since * speed) * Math.exp(-since * fade));

const blocks = getForm("whole");
const middle = centre(blocks);
/** Blocks along one side, less the gap at the edges. */
const SIDE = 3.92;

/** Where each block waits, as shares of the screen, and how large it is next to its place in the cube. The page shows these before any code runs. */
export const scattered = blocks.map((b, k) => ({
  x: -0.02 + 1.04 * ((0.5 + (k + 1) * 0.7548777) % 1),
  y: -0.02 + 1.04 * ((0.5 + (k + 1) * 0.5698403) % 1),
  size: 0.45 + 1.15 * ((0.5 + (k + 1) * 0.381966) % 1) ** 2,
  tone: b.tone,
}));
/** The cube's side while it is on stage. The same sum is in globals.css, as --cube. */
export const cubeSide = (width: number, height: number) => Math.min(width * 0.145, height * 0.2);

/** Seconds. */
const GATHER = 0.12;
const JOINED = 1.08;
const FALL = 1.16;
const FLOOR = 1.36;
const ROLL = 1.46;
/** The last roll nearly stops on its edge before it tips over. */
const ROLLS = [0.26, 0.24, 0.4];
const CROUCH = 0.13;
const HOPS = [
  [3.12, 3.38],
  [3.51, 3.77],
];
export const STEM_UP = 2.82;
const LEAP = 3.95;
export const LANDED = 4.42;
export const OVER = 5.3;

export type Stage = {
  width: number;
  height: number;
  /** Where the letters of the first line stand. */
  floor: number;
  /** The finished dot: its middle, its pixels per block, and how far it sinks if its letter is squashed flat. */
  dot: { x: number; y: number; unit: number; stem: number };
};

/** Every last shiver is gone when the page takes over. */
const settle = (t: number) => 1 - smooth(span(t, OVER - 0.4, OVER - 0.05));

/** How tall the "i" is, from 0 to 1. It springs up, then gives under the cube. */
export function stem(t: number) {
  if (t < STEM_UP) return 0;
  const up = t - STEM_UP;
  return Math.max(0.05, 1 - Math.exp(-up * 9) * Math.cos(up * 17) - 0.95 * ring(t - LANDED, 15, 6.5) * settle(t));
}

type Cube = {
  /** Middle of the cube on the screen. */
  x: number;
  y: number;
  /** Middle of the cube over the floor, for its shadow. */
  ground?: { x: number; y: number; z: number };
  unit: number;
  yaw: number;
  /** Turned over its edge, in radians, and leaning towards the visitor. */
  roll: number;
  lean: number;
  /** Taller above 1, flatter below. */
  stretch: number;
  /** Blocks pushed apart by a landing. */
  loose: number;
};

const WALK_YAW = 0.36;
const [SIN, COS] = [Math.sin(PITCH), Math.cos(PITCH)];

function cubeAt(t: number, { width, height, floor, dot }: Stage): Cube {
  const side = cubeSide(width, height);
  const unit = side / SIDE;
  const rolls = width < height ? ROLLS.slice(1) : ROLLS;
  const [along, away] = [Math.cos(WALK_YAW) * side, Math.sin(WALK_YAW) * side];
  // From right to left: rolls, two hops, then the leap onto the letter.
  const start = width * (width < height ? 0.84 : 0.8);
  const rolled = start - rolls.length * along;
  const last = Math.max(dot.x + side * 1.15, mix(dot.x, rolled, 0.48));
  const spots = [rolled, mix(rolled, last, 0.52), last];
  const depth = 0.75 * side;

  let [x, z, up, lift] = [start, depth + rolls.length * away, 0, side / 2];
  let [roll, yaw, lean, stretch] = [0, WALK_YAW, 0, 1];
  let loose = 0;

  // Joined in the air, a breath, then the drop.
  const height0 = side * 0.95;
  if (t < FLOOR) {
    up = height0 * (1 - span(t, FALL, FLOOR) ** 2);
    stretch = 1 + 0.14 * span(t, FALL, FLOOR);
  }
  loose += 0.1 * ring(t - JOINED + 0.1, 16, 7);
  const land = (at: number, force: number) => {
    stretch -= force * ring(t - at, 21, 9);
    loose += force * 0.3 * Math.max(0, ring(t - at, 13, 8));
  };
  if (t >= FLOOR) land(FLOOR, 0.5);

  // Rolling over its edges. The turns already behind it are counted from the end, so it finishes the right way up.
  let from = ROLL + (ROLLS.length - rolls.length) * 0.1;
  let done = 0;
  let turn = 0;
  for (const [i, time] of rolls.entries()) {
    const p = span(t, from, from + time);
    const final = i === rolls.length - 1;
    if (p >= 1) done++;
    // Slow up to the edge, quick down from it; the last one hesitates there.
    else if (p > 0) turn = final ? (p < 0.66 ? 0.5 * (1 - (1 - p / 0.66) ** 2.4) + 0.02 * p : 0.5133 + 0.4867 * ((p - 0.66) / 0.34) ** 2) : mix(p, p * p, i ? 0.35 : 0.8);
    from += time;
    if (p >= 1) land(from, final ? 0.34 : 0.1);
  }
  const angle = (turn * Math.PI) / 2;
  const reach = side * Math.SQRT1_2;
  if (turn > 0) lift = reach * Math.sin(Math.PI / 4 + angle);
  const travelled = done * side + (turn > 0 ? side / 2 - reach * Math.cos(Math.PI / 4 + angle) : 0);
  x -= travelled * Math.cos(WALK_YAW);
  z -= travelled * Math.sin(WALK_YAW);
  roll = angle - ((rolls.length - done) * Math.PI) / 2;

  // It turns to you, tips its head, then notices the letter.
  const look = smooth(span(t, from + 0.1, from + 0.28)) - smooth(span(t, STEM_UP + 0.06, STEM_UP + 0.24));
  yaw = mix(yaw, -0.42, look);
  yaw = mix(yaw, 0.95, smooth(span(t, STEM_UP + 0.06, STEM_UP + 0.24)));
  lean = 0.34 * look;

  const jump = (a: number, b: number, tall: number, force: number) => {
    const p = span(t, a, b);
    if (t > a - CROUCH && t <= a) stretch -= 0.32 * smooth((t - a + CROUCH) / CROUCH);
    if (p > 0 && p < 1) {
      up = 4 * p * (1 - p) * tall;
      stretch = p < 0.16 ? mix(0.68, 1.2, p / 0.16) : p > 0.9 ? mix(1.12, 1, (p - 0.9) / 0.1) : 1 + 0.2 * Math.abs(1 - 2 * p);
      lean = -0.16 * Math.sin(p * Math.PI * 2);
    }
    if (p >= 1) land(b, force);
    return p;
  };
  for (const [i, [a, b]] of HOPS.entries()) {
    const p = jump(a, b, side * (0.6 + i * 0.25), 0.36);
    if (p > 0) x = mix(spots[i], spots[i + 1], p);
  }

  const spot = (unitNow: number) => {
    const y = up + lift * (turn > 0 ? 1 : stretch);
    return { x, y: floor + z * SIN - y * COS, ground: { x, y, z }, unit: unitNow, yaw, roll, lean, stretch, loose };
  };
  if (t < LEAP) {
    if (t > LEAP - CROUCH) stretch -= 0.42 * smooth((t - LEAP + CROUCH) / CROUCH);
    return spot(unit);
  }

  // The leap: one somersault, shrinking with distance, down onto the letter.
  const p = span(t, LEAP, LANDED);
  const [x0, y0] = [spots[2], floor + z * SIN - (side / 2) * COS];
  const peak = Math.max(side * 0.6, dot.y - side * 0.9);
  // A throw that passes through the start, the peak and the dot.
  const [rise, drop] = [Math.sqrt(Math.max(1, y0 - peak)), Math.sqrt(Math.max(1, dot.y - peak))];
  const at = p * (rise + drop) - rise;
  const since = t - LANDED;
  const flat = p < 1 ? (p < 0.12 ? mix(0.6, 1.24, p / 0.12) : 1 + 0.18 * Math.abs(1 - 2 * p)) : 1 - 0.42 * ring(since, 19, 8) * settle(t);
  const small = mix(unit, dot.unit, smooth(p));
  return {
    x: mix(x0, dot.x, p),
    y: p < 1 ? peak + at * at : dot.y + (1 - stem(t)) * dot.stem + ((1 - flat) * SIDE * small * COS) / 2,
    unit: small,
    yaw: mix(0.95, START_YAW, smooth(p)),
    roll: Math.PI * 2 * smooth(span(p, 0.08, 0.94)),
    lean: 0,
    stretch: flat,
    loose: p < 1 ? 0 : 0.16 * Math.max(0, ring(since, 12, 7)),
  };
}

type Matrix = number[];
/** Turns by yaw, over an edge, then towards the visitor, and stretches upwards. */
function turned(yaw: number, roll: number, lean: number, stretch: number): Matrix {
  const [cy, sy, cr, sr, cl, sl] = [Math.cos(yaw), Math.sin(yaw), Math.cos(roll), Math.sin(roll), Math.cos(lean), Math.sin(lean)];
  const wide = 1 / Math.sqrt(stretch);
  // Columns are where x, y and z end up.
  const spin = (x: number, y: number, z: number) => {
    const [a, b] = [x * cr - y * sr, x * sr + y * cr];
    const [X, Z] = [a * cy - z * sy, a * sy + z * cy];
    return [X * wide, (b * cl - Z * sl) * stretch, (b * sl + Z * cl) * wide];
  };
  return [...spin(1, 0, 0), ...spin(0, 1, 0), ...spin(0, 0, 1)];
}

/** Each side of a block: which way it faces, and its corners. */
const FACES = [0, 1, 2].flatMap((axis) =>
  [1, -1].map((sign) => {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    const corner = (a: number, b: number) => {
      const p = [0, 0, 0];
      p[axis] = sign;
      p[u] = a * sign;
      p[v] = b;
      return p;
    };
    return { axis, sign, corners: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)] };
  }),
);

const SHADES = 24;
const [LIGHT, DARK] = [0.28, 0.4];
export type Paint = { tones: Partial<Record<Tone, string[]>>; shade: string; /** How strong the light on the floor and the shadow are: a pale floor needs more light and less shadow. */ light: number; dark: number };

/** Mixes the same shades as the still drawings, from the room's own colours. */
export function mixPaint(css: CSSStyleDeclaration): Paint {
  const read = (name: string) => css.getPropertyValue(name).trim();
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const solid = (tone: string, other: string, share: number) => {
    probe.fillStyle = tone;
    probe.fillStyle = `color-mix(in oklab, ${tone}, ${other} ${(share * 100).toFixed(1)}%)`;
    probe.fillRect(0, 0, 1, 1);
    return `rgb(${[...probe.getImageData(0, 0, 1, 1).data.slice(0, 3)].join(" ")})`;
  };
  const ramp = (tone: string) =>
    Array.from({ length: SHADES + 1 }, (_, i) => {
      const light = mix(-DARK, LIGHT, i / SHADES);
      return light < 0 ? solid(tone, read("--shade"), -light) : solid(tone, read("--lit"), light);
    });
  const pale = css.colorScheme === "light";
  return { tones: { base: ramp(read("--block-base")), accent: ramp(read("--accent")) }, shade: read("--shade"), light: pale ? 0.6 : 0.1, dark: pale ? 0.3 : 0.75 };
}

type Drawn = { depth: number; x: number; y: number; half: number; m: Matrix; shades: string[] };

/** The shadow is the outline of the cube, thrown on the floor. */
function outline(points: number[][]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: number[][]) => {
    const out: number[][] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

function trace(ctx: CanvasRenderingContext2D, points: number[][]) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

const RINGS = 5;
const CIRCLE = Array.from({ length: 72 }, (_, i) => [Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)]);

export function drawIntro(ctx: CanvasRenderingContext2D, t: number, stage: Stage, paint: Paint) {
  const { width, height, floor } = stage;
  ctx.clearRect(0, 0, width, height);
  const cube = cubeAt(t, stage);
  const body = turned(cube.yaw, cube.roll, cube.lean, cube.stretch);
  const apply = (m: Matrix, x: number, y: number, z: number) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];

  if (cube.ground && t > JOINED) {
    const { x, y, z } = cube.ground;
    const seen = smooth(span(t, JOINED, FLOOR));
    const half = (SIDE * cube.unit) / 2;
    // A pool of light on the floor, then the shadow in it. Flat rings, not a gradient: the first gradient a browser
    // draws can hold everything up for 0.4 s while it prepares the graphics card.
    ctx.fillStyle = "white";
    ctx.globalAlpha = (paint.light * seen) / RINGS;
    for (let ring = RINGS; ring > 0; ring--) {
      const wide = half * (1.6 + (3 * ring) / RINGS);
      trace(ctx, CIRCLE.map(([cx, cz]) => [x + cx * wide, floor + (z + cz * wide) * SIN]));
      ctx.fill();
    }
    const corners: number[][] = [];
    for (let i = 0; i < 8; i++) {
      const [dx, dy, dz] = apply(body, i & 1 ? half : -half, i & 2 ? half : -half, i & 4 ? half : -half);
      const tall = Math.max(0, y + dy);
      corners.push([x + dx - tall * 0.5, floor + (z + dz - tall * 0.3) * SIN]);
    }
    ctx.globalAlpha = paint.dark * seen * (1 - 0.5 * clamp((y - half) / (half * 3)));
    ctx.fillStyle = paint.shade;
    trace(ctx, outline(corners));
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const list: Drawn[] = blocks.map((b, k) => {
    const spread = cube.unit * (1 + cube.loose);
    const [dx, dy, dz] = apply(body, (b.x - middle[0]) * spread, (b.y - middle[1]) * spread, (b.z - middle[2]) * spread);
    let [x, y, half, m] = [cube.x + dx, cube.y + dz * SIN - dy * COS, (b.size * cube.unit) / 2, body];
    if (t < JOINED) {
      const s = scattered[k];
      const wait = 0.3 * ((k * 29) % 64) / 63;
      const p = span(t, GATHER + wait, JOINED - 0.3 + wait);
      // Away slowly, then pulled in: each block swings round the middle on its way.
      const e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      const swing = 1.5 * e;
      const drift = Math.sin(t * 2.2 + k) - Math.sin(k);
      const [ax, ay] = [s.x * width - cube.x, s.y * height + drift * 7 - cube.y];
      const [bx, by] = [ax * Math.cos(swing) - ay * Math.sin(swing), ax * Math.sin(swing) + ay * Math.cos(swing)];
      x = cube.x + mix(bx, dx, e);
      y = cube.y + mix(by, dz * SIN - dy * COS, e);
      half *= mix(s.size, 1, e);
      const spins = 1 + (k % 2);
      if (p < 1) m = turned(mix(START_YAW, WALK_YAW, e) + Math.PI * e * (k % 3 ? 1 : -1), Math.PI * spins * e, Math.PI * e, 1);
    }
    return { depth: dz * COS + dy * SIN, x, y, half, m, shades: paint.tones[b.tone] ?? paint.tones.base! };
  });
  list.sort((a, b) => a.depth - b.depth);

  ctx.lineJoin = "round";
  for (const { x, y, half, m, shades } of list) {
    ctx.lineWidth = half * 0.043;
    for (const { axis, sign, corners } of FACES) {
      const [nx, ny, nz] = [m[axis * 3] * sign, m[axis * 3 + 1] * sign, m[axis * 3 + 2] * sign];
      const points = corners.map(([a, b, c]) => {
        const [px, py, pz] = apply(m, a * half, b * half, c * half);
        return [x + px, y + pz * SIN - py * COS];
      });
      const [p, q, r] = points;
      if ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) >= 0) continue;
      // Fits the three shades of the still drawings exactly, and everything in between.
      const light = 0.28 * ny - 0.24 * Math.SQRT1_2 * (nz - nx);
      ctx.fillStyle = ctx.strokeStyle = shades[Math.round(clamp((light + DARK) / (LIGHT + DARK)) * SHADES)];
      trace(ctx, points);
      ctx.fill();
      ctx.stroke();
    }
  }
}
