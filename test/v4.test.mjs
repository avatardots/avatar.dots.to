import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import {
  generateAvatar,
  resolve,
  styles,
  parse,
  serialize,
  catalog,
} from "../dist/index.js";
import { speechTrack } from "../dist/alive.js";
test("Art 4 keeps the same features and honors saved colors across human styles", async () => {
  for (const style of styles) {
    for (const [i, hair] of catalog.hair.entries()) {
      const options = {
        style,
        seed: "art" + i,
        features: { hair, hat: "none" },
        version: 4,
      };
      const v4 = resolve(options);
      const v3 = resolve({ ...options, version: 3 });
      assert.deepEqual(v3.features, v4.features);
      assert.deepEqual(parse(serialize(v4)), v4);
      assert.deepEqual(resolve({ ...v3, version: 4 }).colors, v3.colors);
      const svg = generateAvatar(v4);
      assert.doesNotMatch(svg, /undefined|NaN|Infinity/);
      assert.notEqual(svg, generateAvatar(v3));
      if (i % 10 === 0) await sharp(Buffer.from(svg)).png().toBuffer();
    }
  }
  assert.throws(() => resolve({ collection: "bots", version: 4 }));
});
test("speech samples can seek, interpolate and release without changing the source", () => {
  const points = [
    { at: 0, open: 0 },
    { at: 1, open: 1, round: 0.5, smile: -0.2 },
  ];
  const sample = speechTrack(points);
  points[1].open = 0;
  assert.deepEqual(sample(0.5), { open: 0.5, pucker: 0.25, smile: -0.1 });
  assert.deepEqual(sample(2), {});
  assert.deepEqual(sample(0), { open: 0, pucker: 0, smile: 0 });
  for (const bad of [
    [],
    [...points, points[0]],
    [{ at: -1, open: 0 }],
    [{ at: 0, open: NaN }],
    [{ at: 1, open: 2 }],
  ])
    assert.throws(() => speechTrack(bad));
});
