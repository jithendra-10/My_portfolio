"use client";

import { useEffect, useMemo, useRef } from "react";
import { createRoot, extend, useFrame, useThree } from "@react-three/fiber";
import {
  AmbientLight,
  Color,
  DirectionalLight,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { centre } from "@/lib/draw";
import { takeCanvas } from "@/lib/gl-canvas";
import { BLOCK_COUNT, getForm, yawOf, type FormName, type Tone } from "@/lib/forms";
import { locate, measureRoute, type Route } from "@/lib/route";
import { THEME_CHANGE } from "@/lib/theme";
import { getYaw, onTurn, PITCH, START_YAW } from "@/lib/turn";
import { Crew } from "./crew";
import { PortraitCubes } from "./portrait-cubes";
import { LETTERS_MOVE } from "./squeeze";

// <Canvas> would register all of Three.js. Registering only what is used keeps the download smaller.
extend({ AmbientLight, DirectionalLight, InstancedMesh, MeshLambertMaterial });

/** Extra canvas above and below the screen, so fast scrolling never shows its edge. */
const OVERSCAN = 160;
/** Opacity of a still drawing while the blocks are somewhere else. */
const GHOST = 0.18;
const SETTLE = 0.9;
/**
 * How the blocks cross from one object to the next. `leave` and `arrive` are shares of the way there: they land
 * early, so they are out of the way when you read. `train` is how far apart the first and last block are.
 * `tumble` and `turns` are whole and half rotations, so every block lands square.
 */
type Flight = {
  leave: number;
  arrive: number;
  train: number;
  tumble: number;
  turns: number;
  /** Where a block drifts, from -1 to 1 each way. */
  drift: (k: number, p: number) => readonly [number, number];
};
const burst: Flight = {
  leave: 0.04,
  arrive: 0.86,
  train: 0.4,
  tumble: 1,
  turns: 1,
  drift: (k) => cloud[k],
};
const rain: Flight = {
  leave: 0.12,
  arrive: 0.8,
  train: 0.8,
  tumble: 0,
  turns: 1,
  drift: (k) => [(((k * 7) % 16) / 15 - 0.5) * 2, (((k * 13) % 64) / 63 - 0.5) * 0.9],
};
const spiral: Flight = {
  leave: 0.1,
  arrive: 0.82,
  train: 0.5,
  tumble: 1,
  turns: 2,
  drift: (k, p) => [Math.cos(k * 0.39 + p * 9), Math.sin(k * 0.39 + p * 9) * 0.7],
};
const drawers: Flight = {
  leave: 0.12,
  arrive: 0.8,
  train: 0.35,
  tumble: 0,
  turns: 0,
  drift: (k) => [k % 8 < 4 ? 1 : -1, ((k % 8) - 3.5) / 4.5],
};
const ribbon: Flight = {
  leave: 0.1,
  arrive: 0.84,
  train: 1.1,
  tumble: 0,
  turns: 2,
  drift: (k, p) => [Math.sin(p * 9 + k * 0.12), 0],
};
/** One for each trip on a wide screen, so no two in a row look alike. */
const flights = [burst, rain, spiral, drawers, burst, ribbon, spiral, rain];
/** In screens. Farther apart than this, or on a phone, blocks fly apart where they are and gather at the next object. */
const FAR = 2.6;
/** For gathering, in screens from the middle: when an object starts and ends falling apart, and coming together. */
const GATHER = { out: [0.14, 0.5], in: [0.62, 0.12] } as const;
/** Letters keep changing width for this long after they are told to. */
const LETTER_TIME = 600;
/** Below this, go back to the still drawings. Under 30, because power saving can hold a healthy screen at 30 or 40. */
const MIN_FPS = 28;

const tokens: Record<Tone, string> = {
  base: "--block-base",
  faint: "--block-faint",
  accent: "--accent",
  passed: "--passed",
  held: "--held",
  blocked: "--blocked",
  cover: "--block-cover",
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Lifts faces that point up towards white, like the still drawings do, so blue doesn't look flat. */
function liftTops(shader: { fragmentShader: string }) {
  const up = `vec3(0.0, ${Math.cos(PITCH).toFixed(4)}, ${Math.sin(PITCH).toFixed(4)})`;
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `outgoingLight += (1.0 - outgoingLight) * 0.09 * smoothstep(0.6, 1.0, dot(normal, ${up}));
    #include <opaque_fragment>`,
  );
}

/** Reused every frame, so drawing creates no garbage. There is only ever one scene. */
const s = {
  matrix: new Matrix4(),
  position: new Vector3(),
  a: new Vector3(),
  b: new Vector3(),
  scale: new Vector3(),
  turnA: new Quaternion(),
  turnB: new Quaternion(),
  spin: new Quaternion(),
  euler: new Euler(),
  colour: new Color(),
};

type Piece = { offset: Vector3; size: number; tone: Tone };

function pieces(name: FormName): Piece[] {
  const blocks = getForm(name);
  const [cx, cy, cz] = centre(blocks);
  return blocks.map((b) => ({ offset: new Vector3(b.x - cx, b.y - cy, b.z - cz), size: b.size, tone: b.tone }));
}

/** The colours of the room this diagram is in. */
function readColours(el: Element) {
  const css = getComputedStyle(el);
  return Object.fromEntries(
    Object.entries(tokens).map(([tone, name]) => [tone, new Color(css.getPropertyValue(name).trim())]),
  ) as Record<Tone, Color>;
}

/** Where each block flies in a burst, evenly spread over a unit circle. */
const cloud = Array.from({ length: BLOCK_COUNT }, (_, k) => {
  const r = Math.sqrt((k + 0.5) / BLOCK_COUNT);
  return [r * Math.cos(k * 2.39996), r * Math.sin(k * 2.39996)] as const;
});

const flies = ({ stops, wide }: Route, i: number, screen: number) =>
  i === 0 || (wide && stops[i + 1].y - stops[i].y < FAR * screen);

/** Which diagram the blocks belong to at this scroll position: 2.5 is halfway from the third to the fourth. */
function placeFor(route: Route, scroll: number, maxScroll: number, screen: number, hostTop: number) {
  const { stops } = route;
  const half = screen / 2;
  const y = (i: number) => stops[i].y + hostTop;
  const last = stops.length - 1;
  let focus = scroll + half;
  // The first and last diagrams may never reach mid-screen, so shift the focus near both ends.
  focus -= Math.max(0, half - y(0)) * (1 - clamp(scroll / half));
  focus += Math.max(0, y(last) - (maxScroll + half)) * (1 - clamp((maxScroll - scroll) / half));
  if (focus >= y(last)) return last;
  let i = 0;
  while (i < last - 1 && focus >= y(i + 1)) i++;
  const [past, left] = [focus - y(i), y(i + 1) - focus];
  if (flies(route, i, screen)) {
    const { leave, arrive } = flights[i];
    return i + clamp((past / (past + left) - leave) / (arrive - leave));
  }
  const ramp = (at: number, [from, to]: readonly [number, number]) => clamp((at / screen - from) / (to - from));
  return i + (ramp(past, GATHER.out) + ramp(left, GATHER.in)) / 2;
}

function Pieces({ onFail }: { onFail: () => void }) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const setDpr = useThree((s) => s.setDpr);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const ready = useRef(false);
  const geometry = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.055), []);
  const world = useRef<{
    box: HTMLElement;
    host: HTMLElement;
    /** How far the dot is turned towards the pointer, and until when the letters are moving. */
    look: { now: number; to: number; until: number };
    route: Route;
    forms: Piece[][];
    colours: Record<Tone, Color>[];
    hostTop: number;
    maxScroll: number;
    place: number;
    age: number;
    slow: { time: number; frames: number; lowered: boolean };
  } | null>(null);

  useEffect(() => {
    const box = gl.domElement.closest<HTMLElement>("[data-checker]");
    const host = box?.parentElement?.parentElement;
    if (!box || !host) return;
    const measure = () => {
      const route = measureRoute(host);
      if (route.stops.length < 2) return onFail();
      const before = world.current;
      world.current = {
        box,
        host,
        look: before?.look ?? { now: 0, to: 0, until: 0 },
        route,
        forms: before?.forms ?? route.stops.map((s) => pieces(s.name)),
        colours: before?.colours ?? route.stops.map((s) => readColours(s.svg)),
        hostTop: host.getBoundingClientRect().top + window.scrollY,
        maxScroll: document.documentElement.scrollHeight - window.innerHeight,
        place: before?.place ?? -1,
        age: before?.age ?? 0,
        slow: before?.slow ?? { time: 0, frames: 0, lowered: false },
      };
      invalidate();
    };
    const wake = () => invalidate();
    const lettersMove = () => {
      if (world.current) world.current.look.until = performance.now() + LETTER_TIME;
      invalidate();
    };
    const look = (e: PointerEvent) => {
      const w = world.current;
      if (!w || w.place >= 1) return;
      w.look.to = (e.clientX / window.innerWidth - 0.5) * Math.PI;
      invalidate();
    };
    const repaint = () => {
      const w = world.current;
      if (w) w.colours = w.route.stops.map((s) => readColours(s.svg));
      invalidate();
    };
    const lost = (e: Event) => {
      e.preventDefault();
      onFail();
    };
    const canvas = gl.domElement;
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(host);
    const unturn = onTurn(wake);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("pointermove", look, { passive: true });
    window.addEventListener(LETTERS_MOVE, lettersMove);
    window.addEventListener(THEME_CHANGE, repaint);
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      watch.disconnect();
      unturn();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", look);
      window.removeEventListener(LETTERS_MOVE, lettersMove);
      window.removeEventListener(THEME_CHANGE, repaint);
      canvas.removeEventListener("webglcontextlost", lost);
      world.current?.route.stops.forEach((s) => {
        s.svg.style.removeProperty("opacity");
        s.note?.style.removeProperty("opacity");
      });
      world.current = null;
    };
  }, [gl, invalidate, onFail]);

  // Prepare the shaders in the background. Until then the still drawings stay up and nothing freezes.
  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    let gone = false;
    for (let k = 0; k < BLOCK_COUNT; k++) m.setColorAt(k, s.colour.set("white"));
    gl.compileAsync(scene, camera).then(() => {
      if (gone) return;
      m.visible = true;
      ready.current = true;
      invalidate();
    }, onFail);
    return () => {
      gone = true;
      ready.current = false;
    };
  }, [camera, gl, invalidate, onFail, scene]);

  useFrame(({ size }, delta) => {
    const w = world.current;
    const m = mesh.current;
    if (!w || !m || !ready.current) return;
    const { box, route, forms, colours, slow } = w;
    const step = Math.min(delta, 0.05);

    // Follow the scroll with a little weight. After a long jump, skip the trip and only show the arrival.
    const target = placeFor(route, window.scrollY, w.maxScroll, window.innerHeight, w.hostTop);
    if (w.place < 0) w.place = target;
    const gap = target - w.place;
    if (Math.abs(gap) > 1) w.place = target - Math.sign(gap) * 0.5;
    w.place = Math.abs(target - w.place) < 0.0005 ? target : mix(w.place, target, 1 - Math.exp(-step * 10));
    const travelling = w.place !== target;
    w.age += step;
    const settling = w.age < SETTLE;

    // The canvas moves with the page and is redrawn in the same frame, so blocks stay locked to their row.
    const top = Math.round(window.scrollY - w.hostTop - OVERSCAN);
    box.style.transform = `translate3d(0, ${top}px, 0)`;

    const from = Math.min(Math.floor(w.place), route.stops.length - 2);
    const trip = w.place - from;
    const first = from === 0;
    if (first) {
      locate(route.stops[0], w.host.getBoundingClientRect());
      w.look.now = mix(w.look.now, w.look.to, 1 - Math.exp(-step * 7));
    }
    const looking = first && (Math.abs(w.look.to - w.look.now) > 0.002 || performance.now() < w.look.until);
    const [stopA, stopB] = [route.stops[from], route.stops[from + 1]];
    const flying = flies(route, from, window.innerHeight);
    const flight = flights[from];
    const reach = from ? [Math.min(size.width * 0.15, 210), window.innerHeight * 0.26] : [Math.min(size.width * 0.3, 420), window.innerHeight * 0.36];
    const breath = settling ? 1 + 0.2 * Math.sin((Math.PI * w.age) / SETTLE) * (1 - w.age / SETTLE) : 1;
    const yawA = first ? START_YAW + w.look.now : from === 1 ? getYaw() : yawOf(stopA.name);
    const yawB = first ? getYaw() : yawOf(stopB.name);
    s.turnA.setFromEuler(s.euler.set(PITCH, -yawA, 0));
    s.turnB.setFromEuler(s.euler.set(PITCH, -yawB, 0));

    for (let k = 0; k < BLOCK_COUNT; k++) {
      const a = forms[from][k];
      const b = forms[from + 1][k];
      const p = clamp(trip * (1 + flight.train) - (flight.train * k) / (BLOCK_COUNT - 1));
      const t = smooth(p);
      s.a.copy(a.offset).multiplyScalar(stopA.scale * breath).applyQuaternion(s.turnA);
      s.b.copy(b.offset).multiplyScalar(stopB.scale).applyQuaternion(s.turnB);
      let [x, y, scale] = [0, 0, 0];

      if (flying) {
        const out = smooth(p / 0.26);
        const into = smooth((p - 0.74) / 0.26);
        const apart = Math.sin(Math.PI * t);
        const [dx, dy] = flight.drift(k, p);
        // From one side to the other through the gap between two sections. The first trip goes straight.
        const turn = first ? (stopA.y + stopB.y) / 2 : stopB.row;
        const [q, r] = [1 - t, 3 * t * (1 - t)];
        x = first ? mix(stopA.x, stopB.x, t) : (q ** 3 + r * q) * stopA.x + (r * t + t ** 3) * stopB.x;
        y = first ? mix(stopA.y, stopB.y, t) : q ** 3 * stopA.y + r * turn + t ** 3 * stopB.y;
        x += dx * reach[0] * apart + (stopA.originX - stopA.x) * (1 - out) + (stopB.originX - stopB.x) * into;
        y += dy * reach[1] * apart + (stopA.originY - stopA.y) * (1 - out) + (stopB.originY - stopB.y) * into;
        s.a.multiplyScalar(1 - out).addScaledVector(s.b, into);
        scale = mix(a.size * stopA.scale, b.size * stopB.scale, t) * (1 - 0.2 * apart);
      } else {
        const here = p < 0.5;
        const apart = smooth(here ? p * 2 : (1 - p) * 2);
        const stop = here ? stopA : stopB;
        if (!here) s.a.copy(s.b);
        x = stop.originX + cloud[k][0] * size.width * 0.4 * apart;
        y = stop.originY + cloud[k][1] * size.width * 0.3 * apart;
        scale = (here ? a.size : b.size) * stop.scale * (1 - apart);
      }

      s.position.set(x - size.width / 2, size.height / 2 - (y - top), 0).add(s.a);
      s.spin.setFromEuler(s.euler.set(PITCH + 2 * Math.PI * flight.tumble * t, -mix(yawA, yawB, t) - Math.PI * flight.turns * t, 0));
      m.setMatrixAt(k, s.matrix.compose(s.position, s.spin, s.scale.setScalar(scale)));
      m.setColorAt(k, s.colour.copy(colours[from][a.tone]).lerp(colours[from + 1][b.tone], t));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;

    // Still drawings wait as faint outlines and disappear under the arriving blocks.
    route.stops.forEach((stop, i) => {
      const here = i === from ? 1 - clamp(trip * 3) : i === from + 1 ? clamp(trip * 3 - 2) : 0;
      const opacity = (GHOST * (1 - here)).toFixed(3);
      if (stop.svg.style.opacity !== opacity) stop.svg.style.opacity = opacity;
      if (!stop.note) return;
      // Gone before the first block reaches it, back when the last one has landed.
      const beside = (1 - clamp(Math.abs(w.place - i) * 25)).toFixed(3);
      if (stop.note.style.opacity !== beside) stop.note.style.opacity = beside;
    });
    box.dataset.place = w.place.toFixed(3);

    // On a slow device, first draw fewer pixels, then go back to the still drawings.
    if (delta < 0.25 && w.age > 1.5) {
      slow.time += delta;
      slow.frames++;
    }
    if (slow.frames >= 90) {
      if (slow.time / slow.frames > 1 / MIN_FPS) {
        if (slow.lowered) return onFail();
        slow.lowered = true;
        setDpr(1);
      }
      slow.time = slow.frames = 0;
    }
    if (travelling || settling || looking) invalidate();
  });

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, BLOCK_COUNT]} frustumCulled={false} visible={false} castShadow receiveShadow>
      <meshLambertMaterial onBeforeCompile={liftTops} />
    </instancedMesh>
  );
}

/** The one 3D scene on the site. World units are CSS pixels. */
export default function CheckerScene({ onFail }: { onFail: () => void }) {
  const holder = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = holder.current;
    if (!box) return;
    // A fresh canvas each time: a canvas can't be reused after its scene is removed.
    const canvas = takeCanvas();
    if (!canvas) return onFail();
    canvas.style.display = "block";
    box.append(canvas);
    const root = createRoot(canvas);
    let gone = false;

    const fit = async () => {
      const { width, height } = box.getBoundingClientRect();
      if (gone || !width || !height) return;
      await root.configure({
        orthographic: true,
        flat: true,
        shadows: "percentage",
        frameloop: "demand",
        dpr: [1, window.innerWidth < 768 ? 1.5 : 2],
        camera: { position: [0, 0, 2000], near: 1, far: 4000, zoom: 1 },
        size: { width, height, top: 0, left: 0 },
      });
      if (gone) return;
      const reach = Math.hypot(width, height) / 2;
      root.render(
        <>
          {/* Tuned so the three visible faces match the shades of the still drawings. */}
          <ambientLight intensity={0.55 * Math.PI} />
          <directionalLight
            key={reach}
            position={[566, 868, 1414]}
            intensity={0.876 * Math.PI}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-normalBias={1}
            shadow-camera-left={-reach}
            shadow-camera-right={reach}
            shadow-camera-top={reach}
            shadow-camera-bottom={-reach}
            shadow-camera-near={1}
            shadow-camera-far={4000}
          />
          <Pieces onFail={onFail} />
          <Crew />
          <PortraitCubes />
        </>,
      );
    };
    const watch = new ResizeObserver(() => void fit().catch(onFail));
    watch.observe(box);
    return () => {
      gone = true;
      watch.disconnect();
      root.unmount();
      canvas.remove();
    };
  }, [onFail]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-[5] overflow-clip print:hidden">
      <div
        ref={holder}
        data-checker
        className="absolute inset-x-0 top-0"
        style={{ height: `calc(100lvh + ${OVERSCAN * 2}px)` }}
      />
    </div>
  );
}
