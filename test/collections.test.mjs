import test from "node:test";
import assert from "node:assert/strict";
import { DOMParser } from "@xmldom/xmldom";
import sharp from "sharp";
import {
  traits,
  generateAvatar,
  generateRig,
  parse,
  serialize,
  resolve,
  companionStyles,
  collections,
} from "../dist/index.js";
import {
  eventMotion,
  motionsFor,
  events,
  sample,
  adaptMotion,
} from "../dist/alive.js";
import { generateLoop } from "../dist/loop.js";
import { render } from "../api.mjs";
const xml = new DOMParser({ onError: (_, s) => assert.fail(s) });
const raster = (svg) => sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
test("all 74 designs are distinct and the resting rig matches static exports", async () => {
  for (const [collection, n] of [
    ["critters", 24],
    ["bots", 20],
    ["blobs", 30],
  ]) {
    const key = collection === "critters" ? "species" : "body";
    const set = new Set();
    for (const name of traits[collection][key]) {
      const o = {
        collection,
        size: 96,
        seed: "shared",
        background: "transparent",
        features: { [key]: name, foreground: "none" },
      };
      const svg = generateAvatar(o);
      assert.doesNotMatch(svg, /data-rig|<style/);
      const still = await raster(svg);
      assert.equal(still[3], 0);
      assert.deepEqual(await raster(generateRig(o)), still);
      set.add(still.toString("base64"));
      const loop = generateLoop(o);
      assert.match(loop, /prefers-reduced-motion:no-preference/);
      xml.parseFromString(loop, "image/svg+xml");
    }
    assert.equal(set.size, n);
  }
});
test("3,000 companion seeds round trip with local references and each part is selectable", () => {
  for (const [collection, pools] of Object.entries(traits)) {
    for (let i = 0; i < 1000; i++) {
      const o = {
        seed: String(i),
        collection,
        style: companionStyles[i % 3],
        offset: (i % 11) - 5,
      };
      const svg = generateAvatar(o);
      assert.equal(svg, generateAvatar(parse(serialize(o))));
      assert.doesNotMatch(svg, /undefined|NaN|Infinity/);
      xml.parseFromString(svg, "image/svg+xml");
      for (const [, id] of svg.matchAll(/url\(#([^)]*)\)/g))
        assert(svg.includes('id="' + id + '"'));
    }
    for (const [key, pool] of Object.entries(pools))
      for (const value of pool) {
        const option = { collection, features: { [key]: value } };
        assert.equal(resolve(option).features[key], value);
        assert.doesNotMatch(generateAvatar(option), /undefined|NaN/);
      }
  }
  for (const option of [
    { collection: "animals" },
    { collection: "bots", features: { tail: "none" } },
    { collection: "bots", version: 2 },
    { collection: "blobs", style: "pixel" },
    { collection: "critters", species: "<" },
    { collection: "blobs", features: { body: "constructor" } },
    { species: "dog" },
  ])
    assert.throws(() => resolve(option));
});
test("app events, shared gestures and specialty motions resolve to local cues", () => {
  for (const collection of collections) {
    const local = motionsFor(collection);
    assert.equal(local.length, collection === "humans" ? 20 : 25);
    for (const e of events) assert(local.includes(eventMotion(e, collection)));
    for (const motion of local) {
      assert.equal(adaptMotion(motion, collection), motion);
      assert(motionsFor().includes(adaptMotion(motion)));
      for (const t of [0, 0.5, 1])
        assert(
          Object.values(sample(motion, t, collection)).every(Number.isFinite),
        );
    }
  }
  assert.throws(() => eventMotion("unknown"));
});
test("HTTP exports reproduce the local renderer for every collection", async () => {
  const get = async (url) => {
    const response = {
      writeHead(status, headers) {
        this.status = status;
        this.headers = headers;
        return this;
      },
      end(value) {
        this.value = value;
      },
    };
    await render({ url }, response);
    return response;
  };
  for (const [collection, choice] of [
    ["critters", "species=fox"],
    ["bots", "body=orb"],
    ["blobs", "body=heart"],
  ]) {
    const [key, value] = choice.split("=");
    const opts = {
      collection,
      seed: "new",
      features: { [key]: value },
      size: 128,
    };
    for (const format of ["svg", "jpg", "png"]) {
      const response = await get(
        "/api/avatar." +
          format +
          "?collection=" +
          collection +
          "&" +
          choice +
          "&seed=new&size=128",
      );
      assert.equal(response.status, 200);
      if (format === "svg") assert.equal(response.value, generateAvatar(opts));
      else {
        const meta = await sharp(response.value).metadata();
        assert.equal(meta.width, 128);
        assert.equal(meta.format, format === "jpg" ? "jpeg" : "png");
      }
    }
  }
  assert.equal(
    (await get("/api/avatar.svg?collection=bots&species=fox")).status,
    400,
  );
});

test("body details remain distinguishable at 128px across every silhouette", async () => {
  for (const [collection, catalog] of Object.entries(traits)) {
    const key = collection === "critters" ? "species" : "body";
    for (const variant of catalog[key]) {
      for (const [part, pool] of Object.entries(catalog)) {
        if (key === part) continue;
        // Natural follows the species and may deliberately equal a hand-picked option.
        const seen = new Set();
        for (const choice of pool.filter((value) => value !== "natural")) {
          const still = generateAvatar({
            size: 128,
            collection,
            seed: "Look",
            features: { [key]: variant, [part]: choice, foreground: "none" },
          });
          const bytes = await sharp(Buffer.from(still)).png().toBuffer();
          const data = bytes.toString("base64");
          assert(
            !seen.has(data),
            [collection, variant, part, choice].join("/"),
          );
          seen.add(data);
        }
      }
    }
  }
});

test("saved winks keep one eye open and allow explicit overrides", async () => {
  for (const collection of Object.keys(traits)) {
    const o = { collection, seed: "Blue", features: { expression: "wink" } };
    const config = parse(serialize(o));
    assert.equal(config.features.eyes, "wink");
    const still = generateAvatar(o),
      rig = generateRig(config);
    assert.match(rig, /data-rig="right"/);
    assert.doesNotMatch(rig, /data-rig="left"/);
    assert.deepEqual(await raster(still), await raster(rig));
    const eyes = collection === "bots" ? "led" : "button";
    const open = generateAvatar({ ...o, features: { eyes, mouth: "smile" } });
    assert.notDeepEqual(await raster(still), await raster(open));
    assert.equal(
      generateAvatar({ ...o, features: { ...o.features, eyes } }),
      open,
    );
  }
});
