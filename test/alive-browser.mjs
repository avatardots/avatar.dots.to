import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";

export async function testAlive(browser, origin) {
  const page = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.setDefaultTimeout(5000);
  await page.goto(origin);
  await page.locator('[data-a="cat:Alive"]').click();
  const click = (key) => page.locator(`[data-alive="${key}"]`).click();
  const choose = (key, value) =>
    page.locator(`[data-setting="${key}"]`).selectOption(value);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({
      path: `evidence/alive${width}.png`,
      fullPage: true,
    });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await page.setViewportSize({ width: 1320, height: 940 });
  await choose("personality", "curious");
  await choose("mood", "happy");

  await page.waitForFunction(
    () =>
      document
        .querySelector('#preview [data-rig="expression"]')
        .getAttribute("opacity") === "1",
  );
  await click("play:yawn");
  await page.waitForFunction(() =>
    document.querySelector('#preview [data-rig="tongue"]').getAttribute("d"),
  );
  await page.screenshot({ path: "evidence/yawn.png" });
  await click("tab:Autopilot");
  assert.equal(
    await page
      .locator('[data-alive="auto:look-around"]')
      .getAttribute("aria-pressed"),
    "true",
  );
  await click("auto:look-around");
  await page.locator('[data-setting="speed"]').fill("1.5");
  await click("tab:Reactions");
  await choose("click", "wink");
  await choose("hover", "smile");
  await choose("idle", "yawn");
  await choose("idleSeconds", "5");
  await page.locator('[data-setting="followCursor"]').check();
  await page.mouse.move(1100, 600);
  await page.waitForFunction(() =>
    document
      .querySelector("#preview [data-rig=left]")
      .getAttribute("transform")
      ?.startsWith("translate(3"),
  );
  await click("tab:Playground");
  await click("play:look-around");
  await page.waitForFunction(() =>
    document
      .querySelector("#preview [data-rig=left]")
      .getAttribute("transform")
      ?.startsWith("translate(-3"),
  );
  await click("tab:Sequence");
  await click("append");
  await choose("add", "nod");
  await click("append");
  await page.locator("[data-a=undo]").click();
  assert.equal(await page.locator(".steps button").count(), 1);
  await page.locator("[data-a=redo]").click();
  assert.equal(await page.locator(".steps button").count(), 2);
  await click("run");
  await click("embed");
  const snippet = await page.locator("dialog pre").textContent();
  assert(snippet.includes('sequence="smile,nod"'));
  await page.locator('[data-a="close"]').click();
  await page.locator("[data-a=reset]").click();
  assert.equal(await page.locator(".steps button").count(), 0);
  await page.locator("[data-a=undo]").click();
  await click("embed");
  assert.equal(await page.locator("dialog pre").textContent(), snippet);
  await page.locator("[data-a=close]").click();
  await page.locator('[data-a="share"]').click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto(link);
  await page.reload();
  await page.locator('[data-a="cat:Alive"]').click();
  assert.equal(
    await page.locator('[data-setting="mood"]').inputValue(),
    "happy",
  );
  await click("embed");
  assert.equal(await page.locator("dialog pre").textContent(), snippet);
  await page.locator('[data-a="close"]').click();
  await page.locator('[data-a="export"]').click();
  await page.locator("#clear").check();
  for (const kind of ["svg", "jpg", "png", "loop"]) {
    const download = page.waitForEvent("download");
    await page.locator(`[data-a="save:${kind}"]`).click();
    const bytes = await readFile(await (await download).path());
    if (kind === "svg")
      assert.doesNotMatch(bytes.toString(), /data-rig|<style|<animate/);
    else if (kind === "loop") assert.match(bytes.toString(), /@keyframes/);
    else {
      const meta = await sharp(bytes).metadata();
      assert.equal(meta.width, 512);
      assert.equal(meta.format, kind === "jpg" ? "jpeg" : "png");
      const pixels = await sharp(bytes).ensureAlpha().raw().toBuffer();
      if (kind === "jpg")
        assert.deepEqual([...pixels.subarray(0, 4)], [255, 255, 255, 255]);
      else assert.equal(pixels[3], 0);
    }
  }
  await page.locator('[data-a="close"]').click();
  await page.locator("[data-a=export]").click();
  await page.locator("#size").selectOption("128");
  await page.locator("#clear").check();
  await page.locator("[data-a=exportEmbed]").click();
  const exported = await page.locator("dialog pre").textContent();
  assert(exported.includes('"size":128'));
  assert(exported.includes('"background":"transparent"'));
  await page.locator("[data-a=close]").click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(
    () =>
      document
        .querySelector('#preview [data-rig="expression"]')
        .getAttribute("opacity") === "0",
  );
  assert(await page.locator('[data-alive="play:blink"]').isDisabled());
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.close();

  // Mount the actual copied HTML in an independent document, with a second instance.
  const embed = await browser.newPage();
  embed.on("pageerror", (err) => errors.push(err.message));
  embed.setDefaultTimeout(5000);
  await embed.setContent(
    '<script>window.readyCount=0; document.addEventListener("ready",e=>{if(e.target.localName==="dots-avatar")window.readyCount++},true)</script>' +
      snippet +
      '<dots-avatar family="dots" seed="fox" motions="" sequence="wink, nod"></dots-avatar>',
  );
  await embed.waitForFunction(
    () => document.querySelectorAll("dots-avatar")[1].controller,
  );
  assert.equal(await embed.locator("dots-avatar svg").count(), 2);
  assert.equal(await embed.evaluate(() => window.readyCount), 2);
  assert(
    await embed.evaluate(() => {
      const [one, two] = document.querySelectorAll("dots-avatar");
      const a = one.controller,
        b = two.controller;
      if (
        a.svg.querySelector("clipPath").id ===
        b.svg.querySelector("clipPath").id
      )
        return false;
      if (a.svg.style.cursor !== "pointer") return false;
      a.sequence([]);
      a.configure({ motions: [], followCursor: false, mood: "neutral" });
      one.lookAt(1, -1);
      a.play("smile", { duration: 2200 });
      a.play("raise-brows", { duration: 2200 });
      return true;
    }),
  );
  await embed.waitForFunction(() => {
    const svg = document.querySelector("dots-avatar").controller.svg;
    return (
      svg.querySelector('[data-rig="expression"]').getAttribute("opacity") ===
        "1" &&
      svg
        .querySelector('[data-rig="left"]')
        .getAttribute("transform")
        .startsWith("translate(3") &&
      svg
        .querySelector('[data-rig="right"]')
        .getAttribute("transform")
        .startsWith("translate(-3") &&
      svg
        .querySelector('[data-rig="brow"]')
        .getAttribute("transform")
        .includes(" -")
    );
  });
  assert(
    await embed.evaluate(() => {
      const [one, two] = document.querySelectorAll("dots-avatar");
      const a = one.controller,
        b = two.controller;
      one.pause();
      if (
        a.svg.getAttribute("role") !== "img" ||
        a.svg.hasAttribute("tabindex")
      )
        return false;
      if (
        a.svg.querySelector("[data-rig=expression]").getAttribute("opacity") !==
        "0"
      )
        return false;
      one.resume();
      if (
        a.svg.getAttribute("role") !== "button" ||
        a.svg.getAttribute("tabindex") !== "0"
      )
        return false;
      one.remove();
      if (a.svg.isConnected || one.controller || !b.svg.isConnected)
        return false;
      two.setMood("surprised");
      return true;
    }),
  );
  await embed.waitForFunction(
    () =>
      document
        .querySelector("dots-avatar")
        .controller.svg.querySelector("[data-rig=expression]")
        .getAttribute("opacity") === "1",
  );
  // Runtime pose input can drive speech or eye tracking independently of a mood.
  await embed.evaluate(() => {
    const a = document.querySelector("dots-avatar").controller;
    a.setMood("neutral");
    a.setPose({ open: 1 });
    a.configure({
      hover: "raise-brows",
      click: "wink",
      idle: "yawn",
      idleSeconds: 2,
    });
  });
  const target = embed.locator("dots-avatar svg");
  await target.hover();
  await embed.waitForFunction(() =>
    document
      .querySelector("dots-avatar")
      .controller.svg.querySelector("[data-rig=brow]")
      .getAttribute("transform")
      ?.includes(" -"),
  );
  await target.click();
  await embed.waitForFunction(
    () =>
      document
        .querySelector("dots-avatar")
        .controller.svg.querySelector("[data-rig=blink]")
        .getAttribute("opacity") === "0",
  );
  await embed.evaluate(() =>
    document.querySelector("dots-avatar").controller.setPose({}),
  );
  await embed.waitForFunction(
    () =>
      document
        .querySelector("dots-avatar")
        .controller.svg.querySelector("[data-rig=expression]")
        .getAttribute("opacity") === "0",
  );
  await embed.waitForFunction(
    () =>
      document
        .querySelector("dots-avatar")
        .controller.svg.querySelector("[data-rig=expression]")
        .getAttribute("opacity") === "1",
  );
  await embed.close();
  // Automatic blinks are due after 4.2s. They must not replace a scripted blink.
  const timed = await browser.newPage();
  await timed.clock.install({ time: new Date("2026-01-01T10:00:00Z") });
  await timed.clock.pauseAt(new Date("2026-01-01T10:00:01Z"));
  await timed.addScriptTag({ url: origin + "/sdk.js" });
  await timed.evaluate(() => {
    Math.random = () => 0.5;
    const player = window.DotsAvatar.createAvatar(document.body, {
      features: { eyes: "open", marks: "none" },
      alive: { motions: ["blink"] },
    });
    player.sequence([{ motion: "blink", duration: 10000 }, "smile"]);
  });
  await timed.clock.runFor(5000);
  assert(
    Number(
      await timed.locator("[data-rig=blink]").first().getAttribute("opacity"),
    ) < 0.01,
  );
  await timed.evaluate(() => {
    const host = document.createElement("section");
    document.body.prepend(host);
    window.avatar = window.DotsAvatar.createAvatar(host, {
      alive: { motions: [], idle: "yawn", idleSeconds: 2 },
    });
  });
  const idleMouth = timed.locator("section [data-rig=expression]");
  await timed.clock.runFor(3200);
  assert.equal(await idleMouth.getAttribute("opacity"), "1");
  await timed.clock.runFor(2300);
  await timed.evaluate(() => window.avatar.setMood("neutral"));
  await timed.clock.runFor(3200);
  assert.equal(await idleMouth.getAttribute("opacity"), "0");
  await timed.close();
  assert.deepEqual(errors, []);
  console.log(
    "Alive playground, sharing, exports, motion channels and standalone embed passed",
  );
}
