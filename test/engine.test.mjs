import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import fixtures from "./v1.json" with { type: "json" };
test("v1 retains the original features and colors", () => {
  for (const expected of fixtures) {
    const { version, style, seed } = expected;
    assert.deepEqual(resolve({ version, style, seed }), expected);
    assert.deepEqual(parse(JSON.stringify(expected)), expected);
  }
});
import {
  generateAvatar as svg,
  resolve,
  serialize,
  parse,
  batch,
  catalog,
  parts,
  styles,
  metadata,
  closedEyes,
} from "../dist/index.js";
import { DOMParser } from "@xmldom/xmldom";
import sharp from "sharp";
import { server } from "../server.mjs";
import { once } from "node:events";
import { access, readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Avatar } from "../dist/react.js";
test("v1 SVGs match the pre-redesign renderer, including animation", () => {
  const svgBytes = fixtures
    .map((config) => svg({ ...config, animated: true }))
    .join("");
  assert.equal(
    createHash("sha256").update(svgBytes).digest("hex"),
    "5806f56cee88a228bff28719d44857a0fe4b8863b65a67d59691261e5492f7e1",
  );
});

test("v2 looks forward at every eye setting, including the gaze and wink options", () => {
  assert.equal(resolve().version, 2);
  const parser = new DOMParser();
  for (const style of ["ink", "pop", "dots"])
    for (const eyes of catalog.eyes) {
      const config = {
        style,
        animated: true,
        features: { eyes, marks: "none", pupils: "solid" },
      };
      const art = svg(config);
      assert.doesNotMatch(art, /transform:rotate/);
      const groups = Array.from(
        parser.parseFromString(art, "image/svg+xml").getElementsByTagName("g"),
      );
      const lids = groups.filter((g) => g.getAttribute("class") === "av-blink");
      assert.equal(lids.length, 2);
      const [left, right] = lids.map((g) =>
        g.parentNode.parentNode
          .getAttribute("transform")
          .match(/translate\((\d+) (\d+)\)/)
          .slice(1)
          .map(Number),
      );
      assert.equal(left[0] + right[0], 240);
      assert.equal(left[1], right[1]);
      const pupils = lids.flatMap((g) =>
        Array.from(g.getElementsByTagName("ellipse")),
      );
      const visible = closedEyes.includes(eyes) ? 0 : eyes === "wink" ? 1 : 2;
      assert.equal(pupils.length, visible * (style === "dots" ? 1 : 2));
      for (const pupil of pupils) {
        assert.equal(pupil.getAttribute("cx"), "0");
        for (
          let node = pupil.parentNode;
          !lids.includes(node);
          node = node.parentNode
        )
          assert.doesNotMatch(
            node.getAttribute("transform") ?? "",
            /translate|rotate/,
          );
      }
    }
});

for (const style of ["pop", "ink"])
  test(
    style + " variants render distinctly in a neutral portrait",
    async () => {
      const duplicates = [];
      for (const part of parts) {
        const rendered = new Map();
        for (const value of catalog[part]) {
          const config = {
            seed: "proof",
            style,
            size: 192,
            features: {
              face: "oval",
              hair: "bald",
              beard: "none",
              eyes: "open",
              mouth: "grin",
              glasses: "none",
              hat: "none",
              extra: "none",
              shirt: "tank",
              marks: "none",
              background: "solid",
              pattern: "none",
              foreground: "none",
              [part]: value,
            },
          };
          const bytes = await sharp(Buffer.from(svg(config)))
            .png()
            .toBuffer();
          const key = bytes.toString("base64");
          if (rendered.has(key))
            duplicates.push([part, value, rendered.get(key)]);
          rendered.set(key, value);
        }
      }
      assert.deepEqual(duplicates, []);
    },
  );
test("10,000 seeded portraits, stable choices, valid XML, resolvable local references", () => {
  const parser = new DOMParser({ onError: (level, msg) => assert.fail(msg) });
  for (let i = 0; i < 10000; i++) {
    const o = {
      seed: "portrait" + i,
      version: 3,
      style: styles[i % styles.length],
    };
    const x = svg(o);
    assert.equal(x, svg(parse(serialize(o))));
    assert.doesNotMatch(x, /undefined|NaN|Infinity/);
    assert.equal(
      parser.parseFromString(x, "image/svg+xml").documentElement.nodeName,
      "svg",
    );
    for (const [, id] of x.matchAll(/url\(#([^)]+)\)/g))
      assert(x.includes('id="' + id + '"'));
  }
});
test("every component is selectable and renders at a fixed size", async () => {
  for (const { part, id } of metadata) {
    const o = {
      seed: "catalog",
      features: {
        eyes: "open",
        mouth: "grin",
        hat: "none",
        extra: "none",
        background: "solid",
        [part]: id,
      },
    };
    assert.equal(resolve(o).features[part], id);
    assert.equal(
      (
        await sharp(Buffer.from(svg({ ...o, size: 64 })))
          .png()
          .toBuffer({ resolveWithObject: true })
      ).info.width,
      64,
    );
  }
  assert.equal(batch("abc", 100).length, 100);
  for (const part of parts)
    assert.equal(new Set(catalog[part]).size, catalog[part].length);
});
test("clothing choices and colors vary independently", () => {
  const pairs = new Set();
  for (let i = 0; i < 10000; i++) {
    const c = resolve({ seed: String(i) });
    pairs.add(c.features.shirt + "/" + c.colors.shirt);
  }
  assert.equal(pairs.size, catalog.shirt.length * 10);
});
test("visible combinations in a bounded subset", async () => {
  const visible = new Set();
  for (const face of catalog.face)
    for (const hair of catalog.hair)
      for (const eyes of ["open", "happy"]) {
        const pixels = await sharp(
          Buffer.from(
            svg({
              size: 48,
              seed: "abc",
              features: {
                hat: "none",
                extra: "none",
                glasses: "none",
                hair,
                face,
                eyes,
              },
            }),
          ),
        )
          .png()
          .toBuffer();
        visible.add(pixels.toString("base64"));
      }
  console.log(
    "Distinct 48px portraits from 1632 face, hair and eye combinations:",
    visible.size,
  );
  assert(visible.size >= 1500);
});
test("compatibility, IDs and repeatability", async () => {
  const c = resolve({
    features: { hat: "headphones", extra: "headphones" },
    background: "transparent",
  });
  assert.equal(c.features.extra, "none");
  assert.equal(c.features.pattern, "none");
  assert.equal(
    (
      await sharp(Buffer.from(svg(c)))
        .raw()
        .toBuffer()
    )[3],
    0,
  );
  assert.equal(
    resolve({ seed: "Pepper", features: { hair: "bob" } }).features.eyes,
    resolve({ seed: "Pepper" }).features.eyes,
  );
  const patched = svg({
    features: { eyes: "open", marks: "patch" },
    animated: true,
  });
  assert.match(patched, /id="av-eye-1"/);
  assert.doesNotMatch(patched, /id="av-eye1"/);
  assert.throws(() => svg({ id: 'invalid"' }));
  assert.throws(() => svg({ features: { nose: "unlisted" } }));
  assert.throws(() => svg({ size: 9999 }));
  const tree = renderToString(
    createElement("div", null, createElement(Avatar), createElement(Avatar)),
  );
  const ids = [...tree.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  assert(ids.length > 1);
  assert.equal(ids.length, new Set(ids).size);
});
test("HTTP SVG, PNG and invalid parameters", async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const call = (path) =>
      fetch(
        "http://127.0.0.1:" + server.address().port + "/api/avatar." + path,
      );
    const expected = svg({ seed: "k", features: { hair: "bob" }, size: 100 });
    assert.equal(
      await (await call("svg?size=100&hair=bob&seed=k")).text(),
      expected,
    );
    for (const version of [1, 2, 3]) {
      const expected = svg({ version, seed: "gallery4", style: "ink" });
      assert.equal(
        await (
          await call("svg?seed=gallery4&style=ink&version=" + version)
        ).text(),
        expected,
      );
    }
    for (const style of styles) {
      const solid = resolve({ seed: "7", style, background: "abcdef" });
      assert.equal(solid.features.pattern, "none");
      const image = svg(solid);
      assert.match(image, /fill="#abcdef"/);
      assert.equal(
        await (
          await call("svg?seed=7&background=abcdef&style=" + style)
        ).text(),
        image,
      );
    }
    for (const [seed, part, choice] of [
      ["0", "pattern", "dots"],
      ["19", "extra", "headphones"],
      ["56", "extra", "headphones"],
    ]) {
      const config = resolve({ seed, features: { [part]: choice } });
      assert.equal(config.features[part], choice);
      if (choice === "headphones") assert.equal(config.features.hat, "none");
      assert.equal(
        await (
          await call("svg?seed=" + seed + "&" + part + "=" + choice)
        ).text(),
        svg(config),
      );
    }
    const jpg = await call(
      "jpg?size=128&background=transparent&shape=circle&alive=true",
    );
    assert.equal(jpg.headers.get("content-type"), "image/jpeg");
    const picture = sharp(Buffer.from(await jpg.arrayBuffer()));
    assert.equal((await picture.metadata()).width, 128);
    assert.deepEqual(
      [...(await picture.raw().toBuffer()).subarray(0, 3)],
      [255, 255, 255],
    );
    const loop = await (
      await call("svg?alive=true&motions=look-around,blink")
    ).text();
    assert.match(loop, /avleft/);
    assert.match(loop, /avBlink/);
    assert.doesNotMatch(loop, /avLift/);
    assert.doesNotMatch(
      await (await call("svg?alive=false")).text(),
      /data-rig|<style/,
    );
    assert.equal((await call("svg?alive=true&motions=unknown")).status, 400);
    const png = await call("png?size=100&hair=bob&seed=k");
    assert.equal(png.headers.get("content-type"), "image/png");
    assert.deepEqual(
      Buffer.from(await png.arrayBuffer()),
      await sharp(Buffer.from(expected)).png().toBuffer(),
    );
    for (const q of [
      "size=9000",
      "color.hair=red",
      "version=4",
      "version=2&style=retro",
      "eyes=invalid",
      "config=abc",
    ])
      assert.equal((await call("svg?" + q)).status, 400);
  } finally {
    server.close();
  }
});

test("six hundred saved and seed-based portraits match pre-Art-3 SVG bytes", () => {
  const hash = createHash("sha256");
  for (const version of [1, 2])
    for (const style of ["pop", "ink", "dots"])
      for (let i = 0; i < 100; i++) {
        const options = {
          version,
          style,
          seed: "identity" + i,
          animated: Boolean(i % 2),
        };
        hash.update(svg(options));
        if (version === 2) {
          assert.equal(svg(options), svg({ ...options, version: undefined }));
          const original = resolve(options);
          assert.deepEqual(resolve({ ...options, version: 3 }), {
            ...original,
            version: 3,
          });
          assert.notEqual(svg(options), svg({ ...options, version: 3 }));
        }
      }
  assert.equal(
    hash.digest("hex"),
    "478248d1e7102e703d88f584c06913d3346e0d7a4e2621231f180c1831cf10d0",
  );
});

test("each edition renders valid standalone portraits with intentional geometry", async () => {
  const images = new Set();
  for (const style of styles) {
    const o = {
      version: 3,
      seed: "gallery27",
      style,
      size: 128,
      background: "transparent",
    };
    const svgText = svg(o);
    assert.match(svg({ ...o, background: "123abc" }), /fill="#123abc"/);
    assert.doesNotMatch(svgText, /data-rig|<image|<script/);
    const pixels = await sharp(Buffer.from(svgText))
      .ensureAlpha()
      .raw()
      .toBuffer();
    assert.equal(pixels[3], 0);
    assert.equal(pixels[4 * (64 * 128 + 64) + 3], 255);
    images.add(pixels.toString("base64"));
  }
  assert.equal(images.size, styles.length);
  for (const hair of catalog.hair) {
    const pixel = svg({ style: "pixel", features: { hair, hat: "none" } });
    assert.doesNotMatch(pixel, /NaN|undefined|Infinity/);
  }
});

test("Pixel eye and nose choices produce distinct drawings", async () => {
  for (const part of ["eyes", "nose"]) {
    const outputs = new Set();
    for (const name of catalog[part]) {
      const markup = svg({
        style: "pixel",
        seed: "gallery1",
        size: 240,
        features: {
          [part]: name,
          glasses: "none",
          hat: "none",
          hair: "bald",
          marks: "none",
          beard: "none",
        },
      });
      const png = await sharp(Buffer.from(markup)).png().toBuffer();
      outputs.add(png.toString("base64"));
    }
    assert.equal(outputs.size, catalog[part].length, part);
  }
});

test("Pixel highlights stay distinct on narrow eyes", async () => {
  for (const size of [128, 192, 256])
    for (const eyes of ["half", "heavy", "stern", "sleepy", "tired", "tiny"]) {
      const outputs = new Set();
      for (const pupils of catalog.pupils) {
        const markup = svg({
          style: "pixel",
          seed: "gallery1",
          size,
          features: {
            eyes,
            pupils,
            glasses: "none",
            hat: "none",
            hair: "bald",
            marks: "none",
          },
        });
        const png = await sharp(Buffer.from(markup)).png().toBuffer();
        outputs.add(png.toString("base64"));
      }
      assert.equal(outputs.size, catalog.pupils.length, `${eyes} at ${size}`);
    }
});

test("700 Art 3 still and animated human SVGs retain production bytes", () => {
  const hash = createHash("sha256");
  for (const style of styles)
    for (let i = 0; i < 100; i++)
      hash.update(
        svg({ seed: "check" + i, style, version: 3, animated: i % 2 === 0 }),
      );
  assert.equal(
    hash.digest("hex"),
    "6031f987eed6496783488cbf2b484ce1d354404fa8a6e63ab046525102fddae2",
  );
});

test("HTTP numbers must be decimal integers", async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const status = async (query) => {
      const { port } = server.address();
      const url = `http://127.0.0.1:${port}/api/avatar.svg?${query}`;
      return (await fetch(url)).status;
    };
    for (const query of ["offset=", "offset=%20", "size=0x40", "size=1e2"])
      assert.equal(await status(query), 400, query);
    for (const query of ["offset=-5", "offset=0", "size=64", "version=3"])
      assert.equal(await status(query), 200, query);
  } finally {
    server.close();
  }
});

test("the social image uses an absolute URL and an existing asset", async () => {
  const html = await readFile(
    new URL("../site/index.html", import.meta.url),
    "utf8",
  );
  const content = (name) =>
    html.match(new RegExp(`property="og:${name}"\\s+content="([^"]+)"`))?.[1];
  const image = new URL(content("image"));
  assert.equal(image.origin, "https://avatar.dots.to");
  await access(new URL("../site" + image.pathname, import.meta.url));
  assert.equal(content("url"), "https://avatar.dots.to/");
  assert.equal(content("type"), "website");
  assert(content("title"));
});
