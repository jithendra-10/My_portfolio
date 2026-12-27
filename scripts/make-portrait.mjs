// Turns a picture into the small-cube portrait: one pixel per cube, clear where there is none.
// node scripts/make-portrait.mjs <picture, 1072 x 603>
import sharp from "sharp";

const source = process.argv[2];
if (!source) throw new Error("Give the path of the picture.");
const COLUMNS = 112;
/** The head and shoulders, traced by hand, so the background stays out. */
const outline = [
  [336, 603], [374, 566], [416, 526], [411, 480], [397, 448], [376, 424], [367, 392], [348, 388], [335, 355], [329, 312],
  [320, 290], [316, 250], [321, 200], [334, 145], [352, 98], [384, 55], [430, 25], [482, 9], [540, 7], [592, 14], [634, 36],
  [668, 62], [692, 96], [711, 142], [722, 200], [727, 260], [723, 302], [716, 318], [711, 352], [700, 386], [688, 396],
  [690, 422], [680, 452], [669, 490], [698, 493], [714, 518], [762, 574], [830, 603],
];
const box = { left: 312, top: 3, width: 518, height: 600 };
const ROWS = Math.round((COLUMNS * box.height) / box.width);
/** From shadow to light: how bright, and the colour. */
const paint = [[0, "3d0c22"], [0.2, "6b1233"], [0.38, "a81e3f"], [0.54, "e2503a"], [0.7, "ff8a57"], [0.86, "ffb488"], [1, "ffd9bd"]].map(
  ([at, hex]) => [at, [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))],
);
const colour = (l) => {
  const i = Math.max(1, paint.findIndex(([at]) => l <= at));
  const [[a, from], [b, to]] = [paint[i - 1], paint[i]];
  return from.map((v, c) => Math.round(v + ((to[c] - v) * (l - a)) / (b - a)));
};
const random = (x, y) => Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5) % 1;

const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1072" height="603"><polygon points="${outline.join(" ")}"/></svg>`);
const small = (image) => image.extract(box).resize(COLUMNS, ROWS, { fit: "fill", kernel: "lanczos3" });
const [picture, inside] = await Promise.all([
  small(sharp(source).removeAlpha()).sharpen({ sigma: 0.8 }).raw().toBuffer(),
  small(sharp(mask)).ensureAlpha().raw().toBuffer(),
]);
const out = Buffer.alloc(COLUMNS * ROWS * 4);
const light = new Float32Array(COLUMNS * ROWS);
let cubes = 0;
for (let y = 0; y < ROWS; y++)
  for (let x = 0; x < COLUMNS; x++) {
    const i = y * COLUMNS + x;
    // The shoulders come apart into loose cubes instead of ending in a straight cut.
    const loose = (y - (ROWS - 18)) / 18;
    if (inside[i * 4 + 3] < 128 || random(x, y) < loose) continue;
    const [r, g, b] = picture.subarray(i * 3);
    const l = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    const strong = Math.min(1, Math.max(0, (l - 0.06) / 0.76));
    light[i] = strong;
    out.set([...colour(Math.round(strong * 14) / 14), 255], i * 4);
    cubes++;
  }
// Hair is dark, so a bright cube on its edge is a piece of the background.
for (let pass = 0; pass < 4; pass++) {
  const edge = [];
  for (let y = 0; y < ROWS * 0.47; y++)
    for (let x = 0; x < COLUMNS; x++) {
      const i = y * COLUMNS + x;
      const open = (dx, dy) => x + dx < 0 || x + dx >= COLUMNS || y + dy < 0 || !out[(i + dy * COLUMNS + dx) * 4 + 3];
      if (out[i * 4 + 3] && light[i] > 0.26 && (open(-1, 0) || open(1, 0) || open(0, -1))) edge.push(i);
    }
  edge.forEach((i) => out.fill(0, i * 4, i * 4 + 4));
  cubes -= edge.length;
}
const file = "public/portrait-cubes.png";
await sharp(out, { raw: { width: COLUMNS, height: ROWS, channels: 4 } }).png({ palette: true, colours: 24, dither: 0, compressionLevel: 9 }).toFile(file);
console.log(`${file}: ${COLUMNS} x ${ROWS}, ${cubes} cubes`);
