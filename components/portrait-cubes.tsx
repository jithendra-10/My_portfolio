"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { BoxGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3 } from "three";

/** The small cubes arrive packed into this many blocks, the same number every other object has. */
const BLOCKS = 64;
/** How far down the screen the middle of the portrait is when it starts and ends being built, and coming apart. */
const BUILD = [1.02, 0.6] as const;
const LEAVE = [0.27, -0.12] as const;
/** Width of the portrait in the units below. How many cubes fill it is up to the picture. */
const WIDTH = 84;
/** Seconds a cube stays loose once the pointer has passed, that a resting pointer holds them, and that a tap's ring lasts. */
const RETURN = 1.1;
const CALM = 1.2;
const RING = 1.7;
/** How many past places of the pointer are remembered, and how far apart they are. */
const TRAIL = 14;
const APART = 3;

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const ramp = (n: number, [from, to]: readonly [number, number]) => clamp((n - from) / (to - from));
const bell = (dx: number, dy: number, size: number) => Math.exp(-(dx * dx + dy * dy) / (size * size));

/**
 * At rest the face is the picture exactly, seen from the front: it must never turn, bend or stretch, because a face that
 * does looks like a joke. Cubes only come loose from it and fly back to their own place. The graphics card moves
 * them, so thousands cost the page nothing.
 */
const vertexShader = `
attribute vec3 home;
attribute vec3 cell;
attribute vec3 block;
attribute vec3 tint;
attribute float chance;
uniform float build;
uniform float leave;
uniform float unit;
uniform float time;
uniform vec3 trail[${TRAIL}];
uniform vec3 ring;
uniform vec3 goal;
varying vec3 vTint;
varying vec3 vFace;
varying vec3 vSpot;

mat3 turn(vec3 a) {
  vec3 s = sin(a), c = cos(a);
  return mat3(c.y, 0., -s.y, 0., 1., 0., s.y, 0., c.y) * mat3(1., 0., 0., 0., c.x, s.x, 0., -s.x, c.x);
}

void main() {
  // Whole blocks drop in, then burst into the face.
  float drop = 1. - pow(1. - clamp(build / 0.42, 0., 1.), 3.);
  float order = chance * 0.45 + (0.5 - home.y / 97.) * 0.4;
  float burst = smoothstep(0., 1., clamp((build - 0.3 - order * 0.34) / 0.36, 0., 1.));
  // Leaving, the lowest cubes go first and pack into blocks again on the way to the next object.
  float gone = smoothstep(0., 1., clamp((leave - (0.5 + home.y / 97.) * 0.3 - chance * 0.12) / 0.58, 0., 1.));

  mat3 spin = turn(vec3(0.5 + (1. - drop) * 5. * (block.z - 0.5), 0.7 + (1. - drop) * 4. * block.z, 0.));
  vec3 packed = vec3(block.xy + vec2(0., (1. - drop) * 34.), (block.z - 0.5) * 20.) + spin * cell * unit;
  float air = sin(3.14159 * burst);
  float angle = chance * 6.2832 + burst * 3.;
  vec3 at = mix(packed, home, burst) + vec3(cos(angle), sin(angle), chance) * air * (5. + chance * 9.);

  mat3 away = turn(vec3(gone * 6.2832, gone * 3.14159, 0.));
  vec3 next = vec3(goal.xy + block.xy * 0.32 * (1. - gone), 0.) + away * cell * unit * 0.7;
  float lift = sin(3.14159 * gone);
  at = mix(at, next, gone) + vec3(sin(angle + gone * 4.) * 9., 0., 6.) * lift;

  // Where the pointer has just been, cubes come loose, each its own way. A tap sends a ring of them outwards.
  float whole = burst * (1. - gone);
  float pull = 0.;
  for (int i = 0; i < ${TRAIL}; i++) {
    vec2 off = home.xy - trail[i].xy;
    pull = max(pull, exp(-dot(off, off) / 60.) * trail[i].z);
  }
  float circle = length(home.xy - ring.xy);
  pull = max(pull, exp(-pow((circle - ring.z * 75.) / 7., 2.)) * (1. - ring.z * ring.z) * step(ring.z, 0.999));
  float free = whole * smoothstep(0.08 + chance * 0.3, 0.5 + chance * 0.4, pull);
  float way = chance * 39.7 + free * 1.5;
  at += free * vec3(cos(way) * (4. + chance * 11.) + sin(time * 2. + chance * 40.), sin(way) * (4. + chance * 11.) + cos(time * 1.7 + chance * 40.), 24. + chance * 12.);

  float loose = max(max(air, lift), free);
  mat3 tumble = turn(vec3(loose * 3. * (chance - 0.5), loose * 3., 0.));
  mat3 own = burst < 0.5 ? spin * tumble : tumble;
  float size = unit * 1.02 * smoothstep(0., 0.1, build) * (1. - smoothstep(0.72, 1., gone)) * (1. - 0.25 * max(air, lift));
  // Long at the back, so no gaps open between one depth and the next.
  float depth = mix(1., 10., smoothstep(0.94, 1., whole * (1. - free)));
  vec3 corner = position * vec3(1., 1., depth) - vec3(0., 0., (depth - 1.) * 0.5);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at + own * corner * size, 1.);
  vFace = normalize(normalMatrix * own * normal);
  vTint = tint;
  vSpot = position;
}`;

/** The front keeps the exact colour of the still picture. Tops are lighter and sides darker. */
const fragmentShader = `
varying vec3 vTint;
varying vec3 vFace;
varying vec3 vSpot;
uniform float wide;
void main() {
  float light = dot(normalize(vFace), vec3(0.24, 0.5, 0.83)) / 0.83;
  vec3 colour = vTint * mix(0.5, 1., clamp(light, 0., 1.));
  // A fine line between cubes, left out where they are too small for one.
  float edge = smoothstep(0.36, 0.5, max(abs(vSpot.x), abs(vSpot.y))) * step(0.49, vSpot.z);
  colour *= 1. - 0.2 * edge * clamp((wide - 3.) / 3., 0., 1.);
  gl_FragColor = vec4(mix(colour, vec3(1.), clamp(light - 1., 0., 0.3) * 0.6), 1.);
}`;

/** How far each part of the head comes forward: a rounded skull, then nose, brows, lips and chin. */
function reliefAt(x: number, y: number) {
  const round = Math.sqrt(Math.max(0, 1 - ((x - 34) / 36) ** 2 - ((y - 36) / 42) ** 2));
  const features = 8 * bell(x - 37.5, (y - 36) * 0.8, 5) + 3 * bell((x - 37) * 0.35, y - 22, 4) + 3 * bell((x - 37) * 0.6, y - 48, 5) + 5 * bell(x - 37, y - 60, 9);
  return 24 * round + features * round;
}

async function readCubes(src: string) {
  const picture = new Image();
  picture.src = src;
  await picture.decode();
  const { naturalWidth: w, naturalHeight: h } = picture;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [w, h];
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) return null;
  pen.drawImage(picture, 0, 0);
  const { data } = pen.getImageData(0, 0, w, h);
  const unit = WIDTH / w;
  const packed = new Array<number>(BLOCKS).fill(0);
  const [home, cell, block, tint, chance]: number[][] = [[], [], [], [], []];
  for (let j = 0; j < w * h; j++) {
    // Out of order, or every arriving block would be a tiny face.
    const i = (j * 7919) % (w * h);
    if (data[i * 4 + 3] < 128) continue;
    const [x, y, n] = [i % w, Math.floor(i / w), chance.length];
    // Cubes from all over the face share a block, so each one bursts in every direction.
    const mixed = (n * 2654435761) % 4294967296;
    const k = Math.floor((mixed / 4294967296) * BLOCKS);
    const spot = packed[k]++;
    home.push((x - w / 2 + 0.5) * unit, (h / 2 - y - 0.5) * unit, reliefAt(x * unit, y * unit));
    cell.push((spot % 6) - 2.5, (Math.floor(spot / 6) % 6) - 2.5, Math.floor(spot / 36) - 1.5);
    const r = Math.sqrt((k + 0.5) / BLOCKS);
    block.push(r * Math.cos(k * 2.39996) * WIDTH * 0.62, r * Math.sin(k * 2.39996) * h * unit * 0.42, (k * 0.618) % 1);
    tint.push(data[i * 4] / 255, data[i * 4 + 1] / 255, data[i * 4 + 2] / 255);
    chance.push(Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1);
  }
  const cube = new BoxGeometry(1, 1, 1);
  const g = new InstancedBufferGeometry();
  g.index = cube.index;
  g.attributes = { ...cube.attributes };
  const add = (name: string, from: number[], size: number) => g.setAttribute(name, new InstancedBufferAttribute(new Float32Array(from), size));
  add("home", home, 3);
  add("cell", cell, 3);
  add("block", block, 3);
  add("tint", tint, 3);
  add("chance", chance, 1);
  g.instanceCount = chance.length;
  return { geometry: g, unit };
}

const freshUniforms = () => ({
  build: { value: 0 },
  leave: { value: 0 },
  time: { value: 0 },
  unit: { value: 1 },
  wide: { value: 1 },
  trail: { value: Array.from({ length: TRAIL }, () => new Vector3()) },
  ring: { value: new Vector3(0, 0, 1) },
  goal: { value: new Vector3() },
});

/** Thousands of small cubes that build the portrait near the end of the page. The still picture stays without 3D. */
export function PortraitCubes() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const [mesh, setMesh] = useState<Mesh<InstancedBufferGeometry, ShaderMaterial> | null>(null);
  const ready = useRef(false);
  const cubes = useRef<Mesh<InstancedBufferGeometry, ShaderMaterial> | null>(null);
  const live = useRef({ x: 0, y: 0, seen: -1e9, tapped: -1e9, tap: new Vector2(), next: 0 });
  const page = useRef<{ box: HTMLElement; still: HTMLImageElement; next: Element | null } | null>(null);

  useEffect(() => {
    const box = gl.domElement.closest<HTMLElement>("[data-checker]");
    const host = box?.parentElement?.parentElement;
    const still = host?.querySelector<HTMLImageElement>("img[data-portrait]");
    if (!box || !host || !still) return;
    page.current = { box, still, next: host.querySelector("[data-stop=envelope]") };
    let gone = false;
    let made: Mesh<InstancedBufferGeometry, ShaderMaterial> | undefined;
    const start = async () => {
      const read = await readCubes(still.src);
      if (gone || !read) return read?.geometry.dispose();
      made = new Mesh(read.geometry, new ShaderMaterial({ uniforms: freshUniforms(), vertexShader, fragmentShader }));
      made.material.uniforms.unit.value = read.unit;
      made.frustumCulled = false;
      made.visible = false;
      cubes.current = made;
      setMesh(made);
    };
    // If the picture can't be read, the still one is simply left in place.
    start().catch(() => {});

    const m = live.current;
    const near = () => {
      const r = still.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    };
    const move = (e: PointerEvent) => {
      if (!near()) return;
      Object.assign(m, { x: e.clientX, y: e.clientY, seen: performance.now() });
      invalidate();
    };
    const tap = (e: PointerEvent) => {
      const r = still.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      m.tap.set(e.clientX, e.clientY);
      m.tapped = performance.now();
      invalidate();
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", tap, { passive: true });
    return () => {
      gone = true;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", tap);
      still.style.removeProperty("opacity");
      made?.geometry.dispose();
      made?.material.dispose();
      page.current = cubes.current = null;
    };
  }, [gl, invalidate]);

  useEffect(() => {
    if (!mesh) return;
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
  }, [camera, gl, invalidate, mesh, scene]);

  useFrame(({ size, viewport: { dpr } }, delta) => {
    const p = page.current;
    const body = cubes.current;
    if (!p || !body || !ready.current) return;
    const step = Math.min(delta, 0.05);
    const now = performance.now();
    const m = live.current;
    const u = body.material.uniforms as ReturnType<typeof freshUniforms>;
    if (p.still.style.opacity !== "0") p.still.style.opacity = "0";

    const r = p.still.getBoundingClientRect();
    const canvas = p.box.getBoundingClientRect();
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    const middle = y / window.innerHeight;
    let busy = false;
    const follow = (now: number, to: number, speed: number, close = 0.0008) => {
      if (Math.abs(to - now) < close) return to;
      busy = true;
      return now + (to - now) * (1 - Math.exp(-step * speed));
    };
    u.build.value = follow(u.build.value, ramp(middle, BUILD), 5);
    u.leave.value = follow(u.leave.value, ramp(middle, LEAVE), 7);
    p.box.dataset.built = (u.build.value - u.leave.value).toFixed(2);
    body.visible = u.build.value > 0 && u.leave.value < 1;
    if (!body.visible) return busy ? invalidate() : undefined;

    const unit = r.width / WIDTH;
    u.wide.value = unit * u.unit.value * dpr;
    body.scale.setScalar(unit);
    body.position.set(x - canvas.left - size.width / 2, size.height / 2 - (y - canvas.top), 0);
    // It arrives a little from the side and turns until the picture is exact, then holds still.
    body.rotation.set(0, -0.6 * (1 - u.build.value) ** 2 + 0.5 * u.leave.value ** 2, 0);

    const trail = u.trail.value;
    const [px, py] = [(m.x - x) / unit, (y - m.y) / unit];
    const over = m.x > r.left && m.x < r.right && m.y > r.top && m.y < r.bottom && now - m.seen < CALM * 1000;
    let latest = trail[m.next];
    trail.forEach((spot) => spot.setZ(Math.max(0, spot.z - step / RETURN)));
    if (over) {
      if (latest.z === 0 || Math.hypot(latest.x - px, latest.y - py) > APART) {
        m.next = (m.next + 1) % TRAIL;
        latest = trail[m.next];
        latest.set(px, py, 0);
      }
      latest.setZ(Math.min(1, latest.z + step * 6));
    }
    if (over || trail.some((spot) => spot.z > 0)) {
      u.time.value = (u.time.value + step) % 1000;
      busy = true;
    }
    const age = clamp((now - m.tapped) / 1000 / RING);
    u.ring.value.set((m.tap.x - x) / unit, (y - m.tap.y) / unit, age);
    if (age < 1) busy = true;

    const next = p.next?.getBoundingClientRect();
    if (next) u.goal.value.set((next.left + next.width / 2 - x) / unit, (y - next.top - next.height / 2) / unit, 0);
    if (busy) invalidate();
  });

  return mesh && <primitive object={mesh} />;
}
