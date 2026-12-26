import sharp from "sharp";
import { generateAvatar } from "../dist/index.js";
const seeds = [
  ["ink", 27],
  ["pop", 29],
  ["soft", 24],
  ["ink", 1],
  ["pop", 10],
  ["retro", 41],
  ["sketch", 16],
  ["dots", 8],
  ["pixel", 11],
];
const width = 1080,
  height = 660;
const images = [];
for (const [i, [style, n]] of seeds.entries()) {
  const x = (i % 3) * 360,
    y = Math.floor(i / 3) * 220;
  for (const version of [3, 4]) {
    const input = await sharp(
      Buffer.from(
        generateAvatar({
          style,
          version,
          seed: "gallery" + n,
          size: 164,
          shape: "rounded",
        }),
      ),
    )
      .png()
      .toBuffer();
    images.push({ input, left: x + 8 + (version - 3) * 178, top: y + 8 });
  }
  images.push({
    input: Buffer.from(
      `<svg width="360" height="40" xmlns="http://www.w3.org/2000/svg"><g font-family="sans-serif" font-size="14" font-weight="bold"><text x="10" y="23">v3</text><text x="180" y="23" text-anchor="middle">${style} · gallery${n}</text><text x="348" y="23" fill="#7145dd" text-anchor="end">v4</text></g></svg>`,
    ),
    left: x,
    top: y + 174,
  });
}
await sharp({ create: { width, height, channels: 3, background: "#faf9f6" } })
  .composite(images)
  .png()
  .toFile("docs/art-4.png");
