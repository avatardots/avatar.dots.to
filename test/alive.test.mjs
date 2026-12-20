import test from "node:test";
import assert from "node:assert/strict";
import {
  behavior,
  personalities,
  motions,
  cue,
  sample,
  rest,
  timeline,
} from "../dist/alive.js";
import {
  generateRig,
  generateAvatar,
  resolve,
  serialize,
  styles,
  catalog,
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
  for (const version of [1, 2, 3])
    for (const style of version === 3 ? styles : ["pop", "ink", "dots"])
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

test("cue timing, gaps and loops respect exact playback boundaries", () => {
  const steps = [
    { motion: "wink", delay: 100, duration: 200, intensity: 0.7 },
    "blink",
  ];
  const once = timeline(steps);
  const loop = timeline(steps, { loop: true });
  assert.equal(once.duration, 490);
  assert.throws(() => {
    once.at(0).step.end = 12;
  }, TypeError);
  assert.equal(once.at(15).step.motion, "wink");
  assert.equal(once.at(0).waiting, true);
  assert.equal(once.at(100).waiting, false);
  assert.equal(once.at(200).phase, 0.5);
  assert.equal(once.at(200).step.intensity, 0.7);
  assert.equal(once.at(300).step.index, 1);
  assert.equal(once.at(490), undefined);
  assert.deepEqual(loop.at(490 * 1000), once.at(0));
  assert.equal(timeline([], { loop: true }).at(0), undefined);
  for (const invalid of [
    [null],
    Array(1),
    Array(65).fill("blink"),
    [{ motion: "wink", delay: -1 }],
    [{ motion: "nod", delay: Infinity }],
  ])
    assert.throws(() => timeline(invalid));
  assert.throws(() => timeline(["blink"], { loop: "false" }));
});

test("facial expressions release each channel at both endpoints", () => {
  for (const motion of motions) {
    for (const t of [0, 1])
      for (const value of Object.values(sample(motion, t)))
        assert(Math.abs(value) < 1e-8, motion);
  }
  assert.equal(sample("kiss", 0.5).pucker, 1);
  assert.equal(sample("blush", 0.5).blush, 1);
  assert.equal(sample("skeptical", 0.5).asymmetry, 1);
  assert(sample("think", 0.5).y < 0);
});

import { mouthProfile } from "../dist/lips.js";
test("all mouth profiles stay distinct through smiles, laughter and yawns", () => {
  for (const [smile, open] of [
    [1, 0],
    [0.9, 0.45],
    [0, 1],
  ]) {
    const shapes = catalog.mouth.map((m) => {
      const { path, space } = mouthProfile(m).draw(smile, open);
      assert.doesNotMatch(path, /NaN|undefined|Infinity/);
      assert(space >= 0);
      return path;
    });
    assert.equal(new Set(shapes).size, catalog.mouth.length);
  }
});
