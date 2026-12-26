import { getForm, yawOf, type Block, type FormName, type Tone } from "./forms";
import { PITCH, START_YAW } from "./turn";

export type Face = { points: string; side: "top" | "x" | "z" };
export type DrawnBlock = { tone: Tone; faces: Face[] };
export type Drawing = { blocks: DrawnBlock[]; viewBox: string };

const round = (n: number) => Math.round(n * 100) / 100;

/** The middle of the blocks' bounding box. */
export function centre(blocks: Block[]): [number, number, number] {
  const mid = (k: "x" | "y" | "z") => {
    const lo = Math.min(...blocks.map((b) => b[k] - b.size / 2));
    const hi = Math.max(...blocks.map((b) => b[k] + b.size / 2));
    return (lo + hi) / 2;
  };
  return [mid("x"), mid("y"), mid("z")];
}

/** Orthographic projection of the blocks, back to front. No WebGL needed. */
export function draw(blocks: Block[], yaw = START_YAW, pitch = PITCH, fixedRadius?: number): Drawing {
  const [cx, cy, cz] = centre(blocks);
  const [cosY, sinY, cosP, sinP] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];

  const project = (x: number, y: number, z: number) => {
    const px = (x - cx) * cosY - (z - cz) * sinY;
    const depth = (x - cx) * sinY + (z - cz) * cosY;
    return { sx: px, sy: depth * sinP - (y - cy) * cosP, depth: depth * cosP + (y - cy) * sinP };
  };

  const xSign = sinY >= 0 ? 1 : -1;
  const zSign = cosY >= 0 ? 1 : -1;
  let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity];

  const drawn = blocks
    .map((b) => ({ b, depth: project(b.x, b.y, b.z).depth }))
    .sort((a, z) => a.depth - z.depth)
    .map(({ b }) => {
      const h = b.size / 2;
      const face = (side: Face["side"], corners: number[][]): Face => ({
        side,
        points: corners
          .map(([dx, dy, dz]) => {
            const p = project(b.x + dx * h, b.y + dy * h, b.z + dz * h);
            minX = Math.min(minX, p.sx);
            maxX = Math.max(maxX, p.sx);
            minY = Math.min(minY, p.sy);
            maxY = Math.max(maxY, p.sy);
            return `${round(p.sx)},${round(p.sy)}`;
          })
          .join(" "),
      });
      return {
        tone: b.tone,
        faces: [
          face("x", [[xSign, 1, -1], [xSign, 1, 1], [xSign, -1, 1], [xSign, -1, -1]]),
          face("z", [[-1, 1, zSign], [1, 1, zSign], [1, -1, zSign], [-1, -1, zSign]]),
          face("top", [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]]),
        ],
      };
    });

  const pad = 0.15;
  const viewBox = fixedRadius
    ? `${-fixedRadius} ${-fixedRadius} ${fixedRadius * 2} ${fixedRadius * 2}`
    : [minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2].map(round).join(" ");
  return { blocks: drawn, viewBox };
}

export const drawForm = (name: FormName) => draw(getForm(name), yawOf(name));
