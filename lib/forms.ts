import { START_YAW } from "./turn";

/**
 * Every form uses the same 64 blocks, so one can rearrange into another.
 * Blocks are listed in the order they arrive in 3D, so the order tells the story too.
 * x runs right, y runs up, z runs towards the viewer. Units are one block.
 */
export const BLOCK_COUNT = 64;

export type Tone = "base" | "faint" | "accent" | "passed" | "held" | "blocked" | "cover";
export type Block = { x: number; y: number; z: number; size: number; tone: Tone };
export type FormName =
  | "whole"
  | "laptop"
  | "envelope"
  | "twiggy-genie"
  | "versioncite"
  | "tribunal"
  | "revenant"
  | "saans"
  | "redline";

const block = (x: number, y: number, z: number, tone: Tone = "base", size = 0.92): Block => ({
  x,
  y,
  z,
  size,
  tone,
});

/** The closed object, and the dot of the "i". Six bright blocks stand for the six projects. */
function whole(): Block[] {
  const projects = new Set(["3,3,3", "0,3,2", "3,1,2", "1,0,3", "3,2,0", "0,1,0"]);
  const out: Block[] = [];
  for (let y = 0; y < 4; y++)
    for (let z = 0; z < 4; z++)
      for (let x = 0; x < 4; x++) out.push(block(x, y, z, projects.has(`${x},${y},${z}`) ? "accent" : "base"));
  return out;
}

/** 24 keys and a 40 block screen that leans back. The six bright blocks are the projects, set like lines of code. */
function laptop(): Block[] {
  const code = new Set(["1,4", "2,4", "2,3", "3,3", "4,3", "1,2"]);
  const out: Block[] = [];
  for (let z = 0; z < 3; z++) for (let x = 0; x < 8; x++) out.push(block(x, 0, z));
  for (let y = 1; y < 6; y++)
    for (let x = 0; x < 8; x++) out.push(block(x, y - 0.05, -0.8 - y * 0.13, code.has(`${x},${y}`) ? "accent" : "faint"));
  return out;
}

/** A takeaway box of safe food, with chopsticks. The one unsafe dish stays outside. */
function takeaway(): Block[] {
  const out: Block[] = [];
  for (let y = 0; y < 3; y++)
    for (let z = 0; z < 5; z++)
      for (let x = 0; x < 5; x++) if (x === 0 || x === 4 || z === 0 || z === 4) out.push(block(x, y, z));
  for (let z = 1; z < 4; z++) for (let x = 1; x < 4; x++) out.push(block(x, 2.5, z, "passed"));
  out.push(block(2, 3.4, 2, "held"), block(1, 3.4, 3, "passed"));
  for (let i = 0; i < 4; i++) out.push(block(2.6 + i * 0.5, 3.6 + i * 0.6, 1, "accent", 0.5));
  out.push(block(7, 0.5, 4, "blocked", 1.9));
  return out;
}

/** Eight books, one for each release. The right one comes last, pulled out of the row. */
function books(): Block[] {
  const heights = [4, 4, 5, 3, 4, 5, 3, 4];
  const chosen = 4;
  const book = (i: number) => {
    const out: Block[] = [];
    for (let y = 0; y < heights[i]; y++)
      for (let z = 0; z < 2; z++) {
        const label = z === 1 && y === heights[i] - 2;
        const tone = i === chosen ? "accent" : label ? "cover" : i % 2 ? "faint" : "base";
        out.push(block(i * 1.16, y * 0.94, z * 0.94 + (i === chosen ? 2.1 : 0), tone));
      }
    return out;
  };
  return [...heights.keys()].filter((i) => i !== chosen).concat(chosen).flatMap(book);
}

/** A judge's hammer, raised. It has not come down, because a person decides. */
function gavel(): Block[] {
  const out: Block[] = [];
  for (let z = 0; z < 3; z++) for (let x = 0; x < 5; x++) out.push(block(x, 0, z, "held"));
  for (let i = 0; i < 7; i++) out.push(block(2, 3.6 + i * 0.16, 2.9 + i * 0.94, "faint"));
  for (let x = 0; x < 5; x++)
    for (let y = 0; y < 3; y++)
      for (let z = 0; z < 3; z++)
        if (y !== 1 || z !== 1 || x === 0 || x === 4) out.push(block(x, 2.6 + y * 0.94, z * 0.94, x === 0 || x === 4 ? "accent" : "base"));
  return out;
}

/** A payment card: its stripe, its number and its chip. */
function card(): Block[] {
  const out: Block[] = [];
  for (let y = 0; y < 6; y++)
    for (let x = 0; x < 10; x++) out.push(block(x, y, 0, y === 4 ? "cover" : y === 1 && x % 3 !== 2 ? "accent" : "base"));
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) out.push(block(1 + x * 0.66, 2.35 + y * 0.66, 0.75, "held", 0.62));
  return out;
}

/** A map pin, with the stations around the place it points to. */
function pin(): Block[] {
  const rows = ["...X...", "..XXX..", ".XXXXX.", "XX...XX", "XX...XX", ".XXXXX.", "..XXX.."];
  const out: Block[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 2 * Math.PI;
    out.push(block(3 + 3.6 * Math.cos(a), -0.2, 0.5 + 3.6 * Math.sin(a), i % 3 ? "base" : "passed", i % 3 ? 0.5 : 0.75));
  }
  rows.forEach((row, y) => {
    for (const z of [0, 1]) for (let x = 0; x < 7; x++) if (row[x] === "X") out.push(block(x, y + 0.2, z, "accent"));
  });
  return out;
}

/** A closed padlock. */
function padlock(): Block[] {
  const out: Block[] = [];
  for (let y = 0; y < 4; y++) for (let z = 0; z < 2; z++) for (let x = 0; x < 6; x++) out.push(block(x, y, z));
  for (let y = 4; y < 8; y++) for (const x of [1, 4]) out.push(block(x, y, 0.5, "accent"));
  for (let x = 1; x < 5; x++) out.push(block(x, 8, 0.5, "accent"));
  for (const y of [1.1, 1.8]) for (const x of [2.15, 2.85]) out.push(block(x, y, 1.75, "cover", 0.66));
  return out;
}

/** A sealed letter: write to me. */
function envelope(): Block[] {
  const flap = [5, 4, 3, 3, 2, 2, 3, 3, 4, 5];
  const out: Block[] = [];
  for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++) out.push(block(x, y, 0, flap[x] === y ? "accent" : y > flap[x] ? "faint" : "base"));
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) out.push(block(4.17 + x * 0.66, 1.7 + y * 0.66, 0.75, "blocked", 0.62));
  return out;
}

const build: Record<FormName, () => Block[]> = {
  whole,
  laptop,
  envelope,
  "twiggy-genie": takeaway,
  versioncite: books,
  tribunal: gavel,
  revenant: card,
  saans: pin,
  redline: padlock,
};

export const getForm = (name: FormName): Block[] => build[name]();

/** Flat things face the visitor more; solid things are seen from the corner. */
const facing: Partial<Record<FormName, number>> = { versioncite: 0.6, revenant: 0.5, saans: 0.5, redline: 0.55, envelope: 0.5 };

export const yawOf = (name: FormName) => facing[name] ?? START_YAW;
