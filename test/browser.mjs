import { testV4 } from "./v4-browser.mjs";
import { testInteractions } from "./interaction-browser.mjs";
import { testCollections } from "./collections-browser.mjs";
import { testAlive } from "./alive-browser.mjs";
import { unzipSync } from "fflate";
import { chromium } from "playwright";
import { server } from "../server.mjs";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile, mkdir } from "node:fs/promises";
import { generateAvatar, parse } from "../dist/index.js";

await mkdir("evidence", { recursive: true });
const browser = await chromium.launch(
  process.platform === "darwin" ? { channel: "chrome" } : {},
);
try {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const page = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (a) =>
    page
      .locator('[data-a="' + a + '"]')
      .first()
      .click();
  const image = () => page.locator("#preview").innerHTML();
  await page.goto(origin);
  await page.waitForSelector("#preview svg");
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.title(), "avatar.dots.to — Avatar studio");
  assert.equal((await page.locator(".brand").textContent()).trim(), "avatar..");
  assert.equal(
    await page.locator("footer span").textContent(),
    "Made with avatar.dots.to",
  );
  for (const width of [1440, 320, 390, 768, 1024, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const brand = await page.locator(".brand").boundingBox();
    const download = await page
      .locator('header [data-a="export"]')
      .boundingBox();
    assert(
      Math.abs(
        brand.y + brand.height / 2 - (download.y + download.height / 2),
      ) < 2,
      "Header wraps at " + width,
    );
    await page.screenshot({
      path: "evidence/web" + width + ".png",
      fullPage: true,
    });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + width,
    );
  }
  await page.setViewportSize({ width: 1280, height: 940 });
  const repository = "https://github.com/avatardots/avatar.dots.to";
  assert.equal(await page.locator("a.github").getAttribute("href"), repository);
  await click("developers");
  const docsLink = page.locator("dialog a[href^='https://github.com/']");
  assert.equal(await docsLink.getAttribute("href"), repository + "#readme");
  await page.locator("dialog [data-a=embed]").click();
  assert.equal(
    await docsLink.getAttribute("href"),
    repository + "/blob/main/docs/alive.md",
  );
  await page.keyboard.press("Escape");
  await click("motion");
  const start = await image();
  await page.locator("[data-a=artVersion]").selectOption("2");
  assert.notEqual(await image(), start);
  await page.locator("[data-a=artVersion]").selectOption("4");
  assert.equal(await image(), start);
  for (const family of ["sketch", "retro", "soft", "pixel", "ink"]) {
    await page.locator("#family").selectOption(family);
    assert.equal(await page.locator("#family").inputValue(), family);
    assert(await page.locator("#preview svg").count());
  }
  assert.equal(await image(), start);
  await click("set:round");
  assert.notEqual(start, await image());
  await click("lock");
  await click("shuffle");
  assert.equal(
    await page.locator('[data-a="set:round"]').getAttribute("aria-pressed"),
    "true",
  );
  await click("undo");
  await click("undo");
  assert.equal(await image(), start);
  await click("redo");
  await click("cat:Hair");
  await click("set:bob");
  await click("lockColor");
  assert.equal(
    await page.locator("[data-a=lock]").getAttribute("aria-label"),
    "Lock feature",
  );
  await click("lockColor");
  await click("share");
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const saved = await image();
  await click("shuffle");
  await page.goto(link);
  await page.waitForFunction(
    (html) => document.querySelector("#preview").innerHTML === html,
    saved,
  );
  await page.reload();
  await click("motion");
  assert.equal(await image(), saved);
  await click("export");
  for (const kind of ["json", "svg", "png"]) {
    const pending = page.waitForEvent("download");
    await click("save:" + kind);
    const bytes = await readFile(await (await pending).path());
    const config = parse(decodeURIComponent(link.split("#")[1]));
    const expected = generateAvatar({ ...config, size: 512 });
    if (kind === "json") assert.deepEqual(JSON.parse(bytes), config);
    if (kind === "svg") assert.equal(bytes.toString(), expected);
    if (kind === "png") {
      assert.equal(bytes.readUInt32BE(16), 512);
      const result = await page.evaluate(
        async ([data, original]) => {
          const img = new Image();
          img.src = data;
          await img.decode();
          const cn = document.createElement("canvas");
          cn.width = cn.height = 512;
          const ctx = cn.getContext("2d");
          ctx.drawImage(img, 0, 0);
          const a = ctx.getImageData(0, 0, 512, 512).data;
          img.src =
            "data:image/svg+xml;charset=utf-8," + encodeURIComponent(original);
          await img.decode();
          ctx.clearRect(0, 0, 512, 512);
          ctx.drawImage(img, 0, 0);
          const other = ctx.getImageData(0, 0, 512, 512).data;
          // PNG round-trips unpremultiplied RGB. At antialiased edges
          // permit one level of rounding in the composited channel.
          return a.every((v, i) => {
            const alpha = a[i - (i % 4) + 3];
            if (i % 4 === 3 || alpha === 255) return v === other[i];
            return Math.abs(v - other[i]) * alpha <= 255;
          });
        },
        ["data:image/png;base64," + bytes.toString("base64"), expected],
      );
      assert(result, "PNG matches the original SVG rasterized by the browser");
    }
  }
  await click("close");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await click("motion");
  assert.equal(
    await page
      .locator("#preview [data-rig=nod]")
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  await click("gallery");
  const zip = page.waitForEvent("download");
  await click("zip");
  const entries = unzipSync(await readFile(await (await zip).path()));
  assert.equal(Object.keys(entries).length, 16);
  await click("pick:gallery1");
  await click("cat:Backdrop");
  await click("set:transparent");
  await click("export");
  const transparentDownload = page.waitForEvent("download");
  await click("save:png");
  const transparent = await readFile(await (await transparentDownload).path());
  assert(
    await page.evaluate(
      async (data) => {
        const img = new Image();
        img.src = data;
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 512;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        return (
          ctx.getImageData(0, 0, 1, 1).data[3] === 0 &&
          ctx.getImageData(256, 256, 1, 1).data[3] === 255
        );
      },
      "data:image/png;base64," + transparent.toString("base64"),
    ),
  );
  await page.locator("#clear").uncheck();
  assert((await page.locator("#output svg > g > rect").count()) > 0);
  await click("close");
  await page.setViewportSize({ width: 390, height: 844 });

  await page.locator("[data-a=shuffle]").focus();
  await page.keyboard.press("Enter");
  await click("cat:Style");
  await click("set:round");
  await click("part:hat");
  await click("set:boater");
  await click("part:extra");
  const thumbnail = await page
    .locator('[data-a="set:headphones"] > svg')
    .innerHTML();
  await click("set:headphones");
  assert.equal(
    await page.locator('[data-a="set:headphones"] > svg').innerHTML(),
    thumbnail,
  );
  await click("lock");
  await page.locator("#seedbar input").fill("56");
  await page.locator("#seedbar input").press("Enter");
  assert(
    await page
      .locator("#seedbar input")
      .evaluate((el) => document.activeElement === el),
  );
  assert.equal(
    await page
      .locator('[data-a="set:headphones"]')
      .getAttribute("aria-pressed"),
    "true",
  );
  await click("part:hat");
  assert.equal(
    await page.locator('[data-a="set:none"]').getAttribute("aria-pressed"),
    "true",
  );
  for (const [key, value] of [
    ["family", "pop"],
    ["palette", "skin"],
    ["family", "ink"],
    ["palette", "iris"],
    ["family", "dots"],
    ["family", "pop"],
  ]) {
    const target = page.locator("[data-a=" + key + "]");
    await target.focus();
    await target.selectOption(value);
    assert(await target.evaluate((el) => document.activeElement === el));
    if (value === "ink")
      assert.equal(await page.locator("[data-a=palette] option").count(), 2);
    if (value === "dots")
      assert.equal(
        await page.locator("[data-a=palette] option[value=iris]").count(),
        0,
      );
  }
  await click("shape:circle");
  assert.equal(
    await page.locator('[data-a="shape:circle"]').getAttribute("aria-pressed"),
    "true",
  );
  await click("shape:square");
  await click("export");
  for (const selector of ["#preview", "#output svg"])
    assert.equal(
      await page
        .locator(selector)
        .evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
      "0px",
    );
  await click("close");
  const mobile = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  await mobile.goto(origin);
  await mobile.locator("[data-a=shuffle]").tap();
  await mobile.locator("[data-a=export]").tap();
  await mobile.locator("dialog").waitFor();
  const list = Array.from({ length: 100 }, (_, j) =>
    generateAvatar({ seed: String(j), id: "demo" + j, size: 64 }),
  ).join("");
  const t = Date.now();
  await page.setContent("<main>" + list + "</main>");
  assert.equal(await page.locator("svg").count(), 100);
  assert(
    await page.evaluate(() => {
      const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
      return ids.length === new Set(ids).size;
    }),
  );
  console.log("100 SVGs loaded in " + (Date.now() - t) + "ms", errors);
  assert.deepEqual(errors, []);
  await testAlive(browser, origin);
  await testCollections(browser, origin);
  await testInteractions(browser, origin);
  await testV4(browser, origin);
} finally {
  server.close();
  await browser.close();
}
