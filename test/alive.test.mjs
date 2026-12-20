import test from "node:test";
import assert from "node:assert/strict";
import {
  behavior,
  personalities,
  motions,
  cue,
  sample,
  rest,
} from "../dist/alive.js";
import {
  generateRig,
  generateAvatar,
  resolve,
  serialize,
} from "../dist/index.js";
import { generateLoop } from "../dist/loop.js";
import { DOMParser } from "@xmldom/xmldom";
import sharp from "sharp";

test("registered actions and personality defaults have valid channels and bounded timing", () => {
  for (const [personality, expected] of Object.entries(personalities)) {
    assert.deepEqual(behavior({ personality }).motions, expected);
    for (const motion of expected) assert(motions.includes(motion));
  }
  for (const motion of motions) {
    assert(cue(motion).duration >= 80);
    let active = false;
    for (let i = 0; i <= 100; i++) {
      const values = sample(motion, i / 100);
      for (const [key, value] of Object.entries(values)) {
        assert(Object.hasOwn(rest, key) && Number.isFinite(value));
        if (Math.abs(value) > 0.1) active = true;
      }
    }
    assert(active, motion);
  }
  for (const bad of [
    { speed: NaN },
    { followCursor: "yes" },
    { personality: "constructor" },
    { mood: "bad" },
    { hover: "bad" },
    { motions: ["bad"] },
    { intensity: 3 },
    { idleSeconds: 0 },
  ]) {
    assert.throws(() => behavior(bad), TypeError);
  }
  assert.throws(() => cue({ motion: "blink", duration: -3 }));
  assert.throws(() => generateLoop({}, ["bad"]));
});

test("adding animation targets preserves static pixels and saved identities", async () => {
  const parser = new DOMParser({ onError: (_, msg) => assert.fail(msg) });
  const pixels = (markup) => sharp(Buffer.from(markup)).raw().toBuffer();
  for (const version of [1, 2])
    for (const style of ["pop", "ink", "dots"])
      for (const eyes of ["open", "happy", "wink", "tall", "gaze"]) {
        const config = resolve({
          version,
          style,
          seed: "face-" + eyes,
          features: { eyes },
        });
        const before = serialize(config);
        const still = generateAvatar(config),
          rig = generateRig(config);
        assert.doesNotMatch(still, /data-rig|<style/);
        assert.match(rig, /data-rig="mouth"/);
        parser.parseFromString(
          generateLoop(config, ["blink", "breathe", "look-around"]),
          "image/svg+xml",
        );
        assert.deepEqual(await pixels(rig), await pixels(still));
        assert.equal(serialize(config), before);
      }
});
