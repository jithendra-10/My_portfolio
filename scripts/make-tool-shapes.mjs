// Turns the logo paths in content/tools.json into outlines that the 3D scene can extrude, once, so that visitors
// don't download a path reader. Run `node scripts/make-tool-shapes.mjs` after changing a path.
import { readFileSync, writeFileSync } from "node:fs";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";

/** SVGLoader wants a browser's document. One path is all it needs to see. */
const element = (nodeName, attributes, childNodes = []) => ({
  nodeType: 1,
  nodeName,
  childNodes,
  style: {},
  hasAttribute: (a) => a in attributes,
  getAttribute: (a) => attributes[a] ?? null,
});
globalThis.DOMParser = class {
  parseFromString = (d) => ({
    querySelectorAll: () => [],
    documentElement: element("svg", {}, [element("path", { d, fill: "#000", "fill-rule": "evenodd" })]),
  });
};

/** Points around the middle of the 24 by 24 logo, with y up, as flat lists. */
const flat = (points) => {
  const out = [];
  for (const { x, y } of points) {
    const [px, py] = [+(x - 12).toFixed(2), +(12 - y).toFixed(2)];
    const n = out.length;
    if (n && Math.hypot(out[n - 2] - px, out[n - 1] - py) < 0.03) continue;
    out.push(px, py);
  }
  if (Math.hypot(out[0] - out.at(-2), out[1] - out.at(-1)) < 0.03) out.length -= 2;
  return out;
};

const tools = JSON.parse(readFileSync("content/tools.json", "utf8"));
const shapes = Object.fromEntries(
  tools.map((t) => [
    t.id,
    new SVGLoader().parse(t.path).paths.flatMap((p) =>
      SVGLoader.createShapes(p).map((s) => {
        const { shape, holes } = s.extractPoints(8);
        return { outline: flat(shape), holes: holes.map(flat) };
      }),
    ),
  ]),
);
writeFileSync("lib/tool-shapes.json", `${JSON.stringify(shapes)}\n`);
console.log(Object.entries(shapes).map(([id, s]) => `${id}: ${s.length} shapes, ${s.reduce((n, x) => n + x.holes.length, 0)} holes`).join("\n"));
