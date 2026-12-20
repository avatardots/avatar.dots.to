import {
  generateAvatar as svg,
  resolve,
  parts,
  catalog,
} from "../dist/index.js";
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync("evidence", { recursive: true });
const hero = resolve({
  seed: "Pepper",
  colors: {
    ink: "1e1922",
    hair: "27212c",
    background: "ffbd50",
    shirt: "7354ec",
    skin: "ffc18f",
  },
  features: {
    hair: "curly-short",
    beard: "none",
    eyes: "open",
    brows: "classic",
    nose: "curve",
    mouth: "grin",
    teeth: "band",
    glasses: "round",
    foreground: "sparkles",
    pupils: "shine",
    background: "solid",
    pattern: "none",
    marks: "blush",
    face: "oval",
    ears: "button",
    hat: "none",
    shirt: "hoodie",
    extra: "none",
    jewelry: "hoop",
  },
});
async function sheet(name, list, n, size) {
  const body = list
    .map(
      (opt, j) =>
        '<g transform="translate(' +
        (j % n) * size +
        " " +
        Math.floor(j / n) * size +
        ')">' +
        svg({ ...opt, size: opt.size ?? size, id: "a" + j }) +
        "</g>",
    )
    .join("");
  const doc =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    n * size +
    '" height="' +
    Math.ceil(list.length / n) * size +
    '">' +
    body +
    "</svg>";
  writeFileSync(
    "evidence/" + name + ".png",
    await sharp(Buffer.from(doc)).png().toBuffer(),
  );
}
await sheet(
  "main",
  [hero, ...Array.from({ length: 11 }, (_, i) => ({ seed: "bird" + i }))],
  4,
  220,
);
for (let k = 0; k < 5; k++)
  await sheet(
    "batch" + k,
    Array.from({ length: 100 }, (_, i) => ({
      seed: "portrait" + (100 * k + i),
    })),
    10,
    90,
  );
const designs = parts.flatMap((part) =>
  catalog[part].map((value) => ({
    ...hero,
    features: {
      ...hero.features,
      glasses: "none",
      foreground: "none",
      hair: "crop",
      [part]: value,
    },
  })),
);
for (let k = 0; k < designs.length; k += 100)
  await sheet("parts" + k / 100, designs.slice(k, k + 100), 10, 96);
await sheet(
  "sizes",
  [16, 24, 32, 48, 64, 128, 256, 512].map((size) => ({ ...hero, size })),
  4,
  512,
);
await sheet(
  "regressions",
  [194, 272, 277, 310, 444, 10, 55, 148, 410, 472].map((n) => ({
    seed: "portrait" + n,
  })),
  5,
  185,
);
console.log(designs.length + " entries");
