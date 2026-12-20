import { generateAvatar as svg, resolve } from "../dist/index.js";
import sharp from "sharp";
import { writeFileSync } from "node:fs";
const ids = [
  28, 17, 33, 24, 44, 41, 10, 4, 25, 45, 28, 40, 35, 29, 34, 17, 46, 9,
].map((n) => "gallery" + n);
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
        style: i < 6 ? "ink" : i < 12 ? "pop" : "dots",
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

// Change only the drawing version, keeping the resolved parts and colors fixed.
const pairs = [28, 17, 24, 44, 10, 46].map((n, i) =>
  resolve({
    seed: "gallery" + n,
    style: i < 4 ? "ink" : i === 4 ? "pop" : "dots",
  }),
);
const comparison = [1, 2].flatMap((version, row) =>
  pairs.map((config, i) => ({
    input: Buffer.from(
      svg({ ...config, version, size: 184, shape: "rounded" }),
    ),
    left: 8 + i * 200,
    top: 8 + row * 200,
  })),
);
await sharp({
  create: { width: 1200, height: 400, channels: 3, background: "#ffffff" },
})
  .composite(comparison)
  .png()
  .toFile("docs/portraits.png");
