"use client";

import { useEffect, useRef, useState } from "react";
import { extend, useFrame, useThree } from "@react-three/fiber";
import {
  Color,
  DataTexture,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  Mesh,
  MeshLambertMaterial,
  Path,
  Shape,
  SRGBColorSpace,
  Vector2,
  type BufferGeometry,
} from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import tools from "@/content/tools.json";
import outlines from "@/lib/tool-shapes.json";
import { THEME_CHANGE } from "@/lib/theme";

extend({ Group, Mesh, MeshLambertMaterial });

type RGB = [number, number, number];
/** `at` gives the colour at a place on the logo, from 0,0 at the top left to 1,1. Without it the mark follows the room. */
type Look = { bevel: number; depth: number; inner: string; at?: (x: number, y: number) => RGB };

const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const blend = (spots: [RGB, number, number, number][]) => (x: number, y: number): RGB => {
  let total = 0;
  const sum = [0, 0, 0];
  for (const [colour, sx, sy, size] of spots) {
    const weight = Math.exp(-((x - sx) ** 2 + (y - sy) ** 2) / size ** 2);
    total += weight;
    colour.forEach((c, i) => (sum[i] += c * weight));
  }
  return sum.map((c) => c / total) as RGB;
};
const coral = rgb("#d97757");
const looks: Record<string, Look> = {
  "claude-code": { bevel: 0.28, depth: 5, inner: "#1f1512", at: () => coral },
  codex: {
    bevel: 0.75,
    depth: 4.5,
    inner: "#ffffff",
    at: (_, y) => {
      const [a, b, c] = [rgb("#b1a7ff"), rgb("#7a9dff"), rgb("#3941ff")];
      return a.map((v, i) => (y < 0.5 ? v + (b[i] - v) * y * 2 : b[i] + (c[i] - b[i]) * (y - 0.5) * 2)) as RGB;
    },
  },
  cursor: { bevel: 0.4, depth: 5, inner: "" },
  antigravity: {
    bevel: 0.8,
    depth: 4.5,
    inner: "",
    at: blend([
      [rgb("#3186ff"), 0.05, 0.95, 0.22],
      [rgb("#00b95c"), 0.2, 0.55, 0.17],
      [rgb("#fbbc04"), 0.36, 0.12, 0.2],
      [rgb("#fc413d"), 0.68, 0.18, 0.2],
      [rgb("#749bff"), 0.8, 0.6, 0.14],
      [rgb("#3186ff"), 0.95, 0.95, 0.24],
    ]),
  },
  copilot: { bevel: 0.35, depth: 5, inner: "" },
};
/** Single-colour logos: dark on a light room, light on a dark one, as their makers ask. */
const mono = { light: ["#232326", "#f4f2ec"], dark: ["#f1efe9", "#1b1b1e"] } as const;

/**
 * Glossy paint. A soft box above and a strip at the side are mirrored in it, worked out from the surface alone: a real
 * reflection map makes the browser stop for 0.4 s to prepare it. `vSpot` bends it across flat faces, as a near lamp would.
 */
function gloss(shader: { vertexShader: string; fragmentShader: string }) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
    .replace(
      "#include <opaque_fragment>",
      `vec3 toEye = vec3(0.0, 0.0, 1.0);
      vec3 seen = normalize(reflect(-toEye, normal) + vec3(vSpot.xy * 0.7, 0.0));
      float box = smoothstep(0.34, 0.5, seen.y) * smoothstep(0.98, 0.82, seen.y) * smoothstep(0.75, 0.5, abs(seen.x + 0.15));
      float strip = smoothstep(0.62, 0.74, seen.x) * smoothstep(0.98, 0.88, seen.x) * smoothstep(0.7, 0.4, abs(seen.y));
      float edge = pow(1.0 - clamp(normal.z, 0.0, 1.0), 3.0);
      outgoingLight += (1.0 - outgoingLight) * (box * 0.42 + strip * 0.22 + edge * 0.12);
      #include <opaque_fragment>`,
    );
}

function paint(at: NonNullable<Look["at"]>) {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) data.set([...at(x / (n - 1), 1 - y / (n - 1)), 255], (y * n + x) * 4);
  const t = new DataTexture(data, n, n);
  t.colorSpace = SRGBColorSpace;
  t.magFilter = t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

const points = (flat: number[]) => Array.from({ length: flat.length / 2 }, (_, i) => new Vector2(flat[i * 2], flat[i * 2 + 1]));

/** A logo as a solid, one unit wide. The bevel is cut into the shape, so its outline stays the maker's. */
function solid(shapes: Shape[], depth: number, bevel: number): BufferGeometry {
  const g = new ExtrudeGeometry(shapes, {
    depth: depth - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 4,
  });
  g.translate(0, 0, bevel - depth / 2);
  const [at, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 24 + 0.5, at.getY(i) / 24 + 0.5);
  g.scale(1 / 24, 1 / 24, 1 / 24);
  const smooth = toCreasedNormals(g, 0.6);
  g.dispose();
  return smooth;
}

function build(id: string) {
  const look = looks[id];
  const parts = outlines[id as keyof typeof outlines] as { outline: number[]; holes: number[][] }[];
  const body = parts.map((p) => {
    const s = new Shape(points(p.outline));
    s.holes.push(...p.holes.map((h) => new Path(points(h))));
    return s;
  });
  const holes = parts.flatMap((p) => p.holes.map((h) => new Shape(points(h))));
  const material = (from: { map?: DataTexture; color?: string }) => {
    const m = new MeshLambertMaterial(from);
    m.onBeforeCompile = gloss;
    return m;
  };
  return {
    body: solid(body, look.depth, look.bevel),
    // What you see through the cut-outs: a plate set back from the face.
    inner: holes.length ? solid(holes, look.depth * 0.55, 0) : null,
    skin: material(look.at ? { map: paint(look.at) } : {}),
    lining: material({ color: look.inner || "#ffffff" }),
  };
}

type Model = ReturnType<typeof build>;

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
/** Moves a value on a spring. Returns true while it is still moving. */
function pull(s: { now: number; speed: number }, to: number, step: number, stiff = 170, damp = 15) {
  s.speed += ((to - s.now) * stiff - s.speed * damp) * step;
  s.now += s.speed * step;
  if (Math.abs(to - s.now) < 0.001 && Math.abs(s.speed) < 0.01) {
    s.now = to;
    s.speed = 0;
    return false;
  }
  return true;
}
const spring = (now = 0) => ({ now, speed: 0 });

/** Seconds between two tools changing places on a laptop, and how long that takes. */
const BEAT = 1.9;
const SWAP = 0.75;
/** They rest when nobody has scrolled or moved the pointer for this long, so an open page costs no battery. */
const REST = 12_000;
const COUNT = tools.length;

/**
 * The AI coding tools as solid logos. They peek over each project's laptop from behind, change places, and duck when
 * you leave. The canvas is behind the page, so the laptop hides them. In Skills they roll onto their shelf.
 */
export function Crew() {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const [models, setModels] = useState<Model[]>([]);
  const ready = useRef(false);
  const groups = useRef<(Group | null)[]>([]);
  const world = useRef<{ box: HTMLElement; lids: HTMLElement[]; slots: SVGElement[]; pointer: { x: number; y: number }; awake: number } | null>(null);
  const state = useRef({
    /** The laptop they are at, or the shelf at the end of the list. */
    at: -1,
    clock: 0,
    beat: 0,
    seats: tools.map((_, k) => k),
    before: tools.map((_, k) => k),
    each: tools.map(() => ({ rise: spring(), yaw: spring(), pitch: spring(), spin: spring(), seen: 0 })),
  });

  useEffect(() => {
    const box = gl.domElement.closest<HTMLElement>("[data-checker]");
    const host = box?.parentElement?.parentElement;
    if (!box || !host) return;
    const slots = tools.flatMap((t) => host.querySelector<SVGElement>(`[data-tool="${t.id}"]`) ?? []);
    if (slots.length !== COUNT) return;
    const w = (world.current = {
      box,
      lids: [...host.querySelectorAll<HTMLElement>(".device .lid")],
      slots,
      pointer: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
      awake: performance.now(),
    });
    const s = state.current;
    const stir = () => {
      w.awake = performance.now();
      invalidate();
    };
    const look = (e: PointerEvent) => {
      w.pointer = { x: e.clientX, y: e.clientY };
      if (s.at >= 0) stir();
    };
    const repaint = () => {
      s.at = -1;
      stir();
    };
    const spins = slots.map((slot, k) => {
      const spin = () => {
        s.each[k].spin.now -= Math.PI * 2;
        stir();
      };
      slot.addEventListener("pointerdown", spin);
      return () => slot.removeEventListener("pointerdown", spin);
    });
    window.addEventListener("scroll", stir, { passive: true });
    window.addEventListener("pointermove", look, { passive: true });
    window.addEventListener(THEME_CHANGE, repaint);
    return () => {
      spins.forEach((stop) => stop());
      window.removeEventListener("scroll", stir);
      window.removeEventListener("pointermove", look);
      window.removeEventListener(THEME_CHANGE, repaint);
      slots.forEach((slot) => slot.style.removeProperty("opacity"));
      world.current = null;
    };
  }, [gl, invalidate]);

  // One model at a time, in quiet moments, so the page never stops for them.
  useEffect(() => {
    const made: Model[] = [];
    const later = (run: () => void) =>
      typeof requestIdleCallback === "function" ? requestIdleCallback(run, { timeout: 1500 }) : window.setTimeout(run, 60);
    const next = () => {
      made.push(build(tools[made.length].id));
      if (made.length < COUNT) waiting = later(next);
      else setModels(made);
    };
    let waiting = later(next);
    return () => {
      if (typeof cancelIdleCallback === "function") cancelIdleCallback(waiting);
      else clearTimeout(waiting);
      made.forEach((m) => {
        m.body.dispose();
        m.inner?.dispose();
        m.skin.map?.dispose();
        m.skin.dispose();
        m.lining.dispose();
      });
    };
  }, []);

  useEffect(() => {
    if (!models.length) return;
    let gone = false;
    gl.compileAsync(scene, camera).then(() => {
      if (gone) return;
      ready.current = true;
      invalidate();
    }, () => {});
    return () => {
      gone = true;
      ready.current = false;
    };
  }, [camera, gl, invalidate, models, scene]);

  useFrame(({ size }, delta) => {
    const w = world.current;
    const s = state.current;
    if (!w || !ready.current) return;
    const step = Math.min(delta, 0.034);
    const screen = window.innerHeight;
    const canvas = w.box.getBoundingClientRect();

    // Where they are wanted: at the shelf if it is in view, or else at the laptop nearest the middle.
    const shelf = w.slots.map((slot) => slot.getBoundingClientRect());
    const onShelf = shelf[0].top < screen * 0.92 && shelf[COUNT - 1].bottom > 0;
    let at = onShelf ? w.lids.length : -1;
    let lid: DOMRect | undefined;
    if (!onShelf)
      w.lids.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        if (r.top < screen * 1.1 && r.bottom > 0 && (!lid || Math.abs(r.top - screen / 2) < Math.abs(lid.top - screen / 2))) [at, lid] = [i, r];
      });
    if (at !== s.at) {
      s.at = at;
      s.clock = 0;
      s.beat = 0;
      s.each.forEach((e) => {
        e.rise = spring();
        e.seen = 0;
      });
      const room = at < 0 ? null : (onShelf ? w.slots[0] : w.lids[at]).closest("[data-room]");
      if (room) {
        const css = getComputedStyle(room);
        const { r, g, b } = new Color(css.getPropertyValue("--bg").trim());
        const [skin, lining] = mono[r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.2 ? "light" : "dark"];
        models.forEach((m, k) => {
          if (looks[tools[k].id].at) return;
          m.skin.color.set(skin);
          m.lining.color.set(lining);
        });
      }
    }
    w.slots.forEach((slot) => {
      if (slot.style.opacity !== "0") slot.style.opacity = "0";
    });
    if (at < 0) {
      groups.current.forEach((g) => g && (g.visible = false));
      return;
    }

    const awake = performance.now() - w.awake < REST;
    let busy = awake;
    if (awake) s.clock += step;
    const time = s.clock;

    // Every beat, two neighbours change places: one hops over while the other ducks.
    const beat = Math.floor(time / BEAT);
    if (beat !== s.beat) {
      s.beat = beat;
      s.before = [...s.seats];
      if (!onShelf) {
        const seat = [0, 2, 1, 3][beat % 4];
        const [a, b] = [s.seats.indexOf(seat), s.seats.indexOf(seat + 1)];
        [s.seats[a], s.seats[b]] = [seat + 1, seat];
      }
    }
    const swap = smooth(((time % BEAT) - 0.2) / SWAP);

    s.each.forEach((e, k) => {
      const g = groups.current[k];
      if (!g) return;
      let [x, y, big, lean, roll] = [0, 0, 0, 0, 0];

      if (lid) {
        big = clamp(lid.width * 0.075, 30, 54);
        const up = lid.top < screen * 0.9 && lid.top > screen * 0.04 && time > k * 0.09;
        if (pull(e.rise, up ? 1 : 0, step)) busy = true;
        const seat = s.before[k] + (s.seats[k] - s.before[k]) * swap;
        const hop = s.seats[k] > s.before[k] ? Math.sin(Math.PI * swap) : 0;
        const duck = s.seats[k] < s.before[k] ? Math.sin(Math.PI * swap) : 0;
        // On the side away from the caption, a little in from the corner.
        const right = w.lids[at].closest("[data-caption=left]") !== null;
        const place = big * (0.95 + 1.18 * (right ? COUNT - 1 - seat : seat));
        x = right ? lid.right - place : lid.left + place;
        const breath = Math.sin(time * 2.1 + k * 1.7) * 0.035;
        y = lid.top - big * (-0.55 + 0.9 * e.rise.now * (1 - duck * 0.8) + hop * 0.42 + breath);
        lean = Math.sin(time * 1.3 + k * 2.2) * 0.09 - hop * 0.35 * (right ? -1 : 1);
        g.visible = e.rise.now > 0.02;
      } else {
        const slot = shelf[k];
        big = slot.width * 0.94;
        if (slot.top < screen * 0.9) e.seen += step;
        // Rolls in from the right, turning exactly as far as it travels.
        const into = e.seen > k * 0.13 ? 1 : 0;
        if (pull(e.rise, into, step, 46, 9.5)) busy = true;
        const away = (1 - e.rise.now) * (size.width - slot.left + big);
        x = slot.left + slot.width / 2 + away;
        roll = -away / (big / 2);
        const still = clamp(1 - Math.abs(away) / 40);
        const jump = (time / 1.1 + 0.4) % COUNT;
        const hop = still * Math.max(0, Math.sin(Math.PI * clamp((jump - k) * 1.6)));
        y = slot.top + slot.height / 2 - big * (0.13 * hop + 0.025 * still * Math.sin(time * 1.8 + k * 1.3));
        lean = still * Math.sin(time * 1.1 + k * 2) * 0.05;
        g.visible = e.rise.now > 0.001;
      }

      // They turn towards the pointer, further the farther it is, and never so far that the logo can't be read.
      const yaw = clamp((w.pointer.x - x) / (size.width * 0.55), -1, 1) * 0.62 + Math.sin(time * 0.9 + k) * 0.16;
      const pitch = clamp((w.pointer.y - y) / screen, -1, 1) * 0.32 + 0.1;
      if (pull(e.yaw, yaw, step, 60, 13)) busy ||= awake;
      if (pull(e.pitch, pitch, step, 60, 13)) busy ||= awake;
      if (pull(e.spin, 0, step, 26, 7)) busy = true;
      g.position.set(x - canvas.left - size.width / 2, size.height / 2 - (y - canvas.top), 900);
      g.rotation.set(e.pitch.now, e.yaw.now + e.spin.now, lean + roll);
      g.scale.setScalar(big);
    });
    if (busy) invalidate();
  });

  return models.map((m, k) => (
    <group key={tools[k].id} ref={(g: Group | null) => void (groups.current[k] = g)} visible={false}>
      <mesh geometry={m.body} material={m.skin} frustumCulled={false} />
      {m.inner && <mesh geometry={m.inner} material={m.lining} frustumCulled={false} />}
    </group>
  ));
}
