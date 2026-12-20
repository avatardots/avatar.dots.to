import { generateAvatar as svg } from "../dist/index.js";
import sharp from "sharp";
import { writeFileSync } from "node:fs";
const ids = [
  "bird3",
  "bird0",
  "bird7",
  "bird2",
  "bird8",
  "bird10",
  "portrait4",
  "portrait5",
  "portrait20",
  "portrait64",
  "portrait49",
  "portrait28",
  "portrait25",
  "portrait33",
  "portrait60",
  "portrait92",
  "portrait99",
  "portrait43",
];
const portraits = ids
  .map(
    (seed, i) =>
      '<g transform="translate(' +
      (25 + (i % 6) * 194) +
      " " +
      (34 + Math.floor(i / 6) * 194) +
      ')">' +
      svg({
        seed,
        id: "art" + i,
        shape: "rounded",
        size: 178,
        style: i < 6 ? "pop" : i < 12 ? "ink" : "dots",
      }) +
      "</g>",
  )
  .join("");
const doc =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#faf8f4"/>' +
  portraits +
  "</svg>";
writeFileSync(
  "public/social.png",
  await sharp(Buffer.from(doc)).png().toBuffer(),
);
