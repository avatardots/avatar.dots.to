import sharp from "sharp";
import { generateAvatar, traits, collections } from "../dist/index.js";
import { mkdir } from "node:fs/promises";
await mkdir("evidence", { recursive: true });
async function render(filename, options, cols, size) {
  const pad = 8,
    width = cols * (size + pad) + pad,
    height = Math.ceil(options.length / cols) * (size + pad) + pad;
  await sharp({ create: { width, height, channels: 4, background: "#ffffff" } })
    .composite(
      options.map((option, i) => ({
        left: pad + (i % cols) * (size + pad),
        top: pad + Math.floor(i / cols) * (size + pad),
        input: Buffer.from(
          generateAvatar({ shape: "rounded", size, ...option }),
        ),
      })),
    )
    .png()
    .toFile(filename);
}
for (const [collection, pool] of Object.entries(traits)) {
  const key = collection === "critters" ? "species" : "body";
  await render(
    "evidence/" + collection + ".png",
    pool[key].map((choice, i) => ({
      collection,
      seed: "Look" + i,
      features: { [key]: choice, foreground: "none", pattern: "none" },
    })),
    collection === "bots" ? 5 : 6,
    162,
  );
}
await render(
  "docs/collections.png",
  ["Blue", "Plum", "Coco", "Nova"].flatMap((seed, i) =>
    collections.map((collection) => ({
      collection,
      seed,
      version: 3,
      background: ["d4f4ef", "ffe0d3", "eae4ff", "fff1cf"][i],
      features: { pattern: "none", foreground: "none" },
    })),
  ),
  4,
  195,
);
