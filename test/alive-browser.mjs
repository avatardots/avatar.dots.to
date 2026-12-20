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
  assert.equal(
    await page.locator(".moves button svg[aria-hidden=true]").count(),
    20,
  );
  assert.equal(
    await page
      .locator('[data-alive="play:kiss"] [data-rig="pucker"]')
      .getAttribute("opacity"),
    "1",
  );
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
  assert(snippet.includes('"personality":"curious"'));
  assert(!snippet.includes('"look-around"'));
  await page.locator('[data-a="close"]').click();
  await page.locator("[data-a=reset]").click();
  assert.equal(await page.locator(".steps button").count(), 0);
  await page.locator("[data-a=undo]").click();
  await click("embed");
  assert.equal(await page.locator("dialog pre").textContent(), snippet);
  await page.locator("[data-a=close]").click();
  await page.locator('[data-a="share"]').click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const shared = JSON.parse(decodeURIComponent(link.split("#")[1]));
  assert.equal(shared.alive.personality, "curious");
  assert(!shared.alive.motions.includes("look-around"));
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
  await click("tab:Sequence");
  await click("step:1");
  const press = async (key, focus) => {
    await page.locator(`[data-alive="${key}"]`).press("Enter");
    assert.equal(
      await page.evaluate(() => document.activeElement.dataset.alive),
      focus,
    );
  };
  await press("earlier", "step:0");
  assert.match(await page.locator(".steps button").first().innerText(), /Nod/);
  const field = (key) => page.locator(`[data-setting="${key}"]`);
  await field("duration").fill("750");
  await field("delay").fill("3000");
  await click("run");
  assert.match(
    await page.locator(".cue-status").innerText(),
    /Waiting for step 1/,
  );
  assert.equal(
    await page.locator('.steps .waiting[aria-current="step"]').count(),
    1,
  );
  await field("delay").fill("300");
  await field("intensity").fill("0.65");
  await field("loop").check();
  await click("run");
  await page.waitForFunction(
    () =>
      document.querySelector("progress").value > 0 &&
      document.querySelector(".cue-status").textContent.startsWith("Playing"),
  );
  assert.equal(await page.locator(".steps .playing").count(), 1);
  await press("stop", "run");
  assert.equal(await page.locator(".steps .playing").count(), 0);
  await click("embed");
  const custom = await page.locator("dialog pre").textContent();
  assert(custom.includes("loop-sequence"));
  await page.locator("[data-a=close]").click();
  await page.locator("[data-a=share]").click();
  await page.goto(await page.evaluate(() => navigator.clipboard.readText()));
  await page.reload();
  await page.locator('[data-a="cat:Alive"]').click();
  await click("tab:Sequence");
  assert.equal(await field("delay").inputValue(), "300");
  assert.equal(await field("intensity").inputValue(), "0.65");
  assert(await field("loop").isChecked());
  await click("embed");
  assert.equal(await page.locator("dialog pre").textContent(), custom);
  await page.locator("[data-a=close]").click();
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({
      path: `evidence/sequence${width}.png`,
      fullPage: true,
    });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await click("remove");
  await press("remove", "append");
  await press("preset:Eureka", "step:0");
  assert.equal(await page.locator(".steps button").count(), 3);
  await click("run");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(
    () => document.querySelector('[data-alive="run"]').disabled,
  );
  await click("tab:Playground");
  await page.waitForFunction(
    () =>
      document
        .querySelector('#preview [data-rig="expression"]')
        .getAttribute("opacity") === "0",
  );
  assert(await page.locator('[data-alive="play:blink"]').isDisabled());
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 320, height: 560 });
  await click("tab:Sequence");
  await choose("add", "double-blink");
  for (let i = 0; i < 5; i++) await click("append");
  await click("run");
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Shift+Tab");
    assert(
      await page.evaluate(() => {
        const field = document.activeElement.getBoundingClientRect();
        return (
          field.top >=
            document.querySelector("#preview").getBoundingClientRect().bottom &&
          field.bottom <= innerHeight
        );
      }),
      "Keyboard focus must remain visible below the sticky portrait",
    );
  }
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
    window.timedPlayer = player;
    player.sequence([{ motion: "blink", duration: 10000 }, "smile"]);
  });
  await timed.clock.runFor(5000);
  assert(
    Number(
      await timed.locator("[data-rig=blink]").first().getAttribute("opacity"),
    ) < 0.01,
  );
  await timed.evaluate(() => {
    window.timedPlayer.stop();
    window.timedPlayer.play("blink", { delay: 5000, duration: 1000 });
  });
  await timed.clock.runFor(5450);
  assert(
    Number(
      await timed.locator("[data-rig=blink]").first().getAttribute("opacity"),
    ) < 0.01,
  );
  await timed.evaluate(() => {
    const player = window.timedPlayer;
    player.lookAt(-1, 1);
    player.configure({ motions: ["think"] });
    player.stop();
  });
  await timed.clock.runFor(8600);
  assert.match(
    await timed.locator("[data-rig=left]").getAttribute("transform"),
    /^translate\(-3/,
  );
  await timed.evaluate(() => {
    const player = window.timedPlayer;
    player.stop();
    player.configure({ motions: [], mood: "happy" });
    player.play("kiss", { intensity: 0.05 });
  });
  await timed.clock.runFor(600);
  const kissOpacity = async () =>
    Number(await timed.locator("[data-rig=pucker]").getAttribute("opacity"));
  assert((await kissOpacity()) > 0 && (await kissOpacity()) < 0.1);
  await timed.evaluate(() => window.timedPlayer.play("kiss"));
  await timed.clock.runFor(580);
  assert((await kissOpacity()) > 0.95);
  await timed.evaluate(() => window.timedPlayer.play("laugh"));
  await timed.clock.runFor(380);
  assert((await kissOpacity()) < 0.05);
  // Check consecutive eyelid curves as the wink transitions into a smile.
  await timed.evaluate(() => {
    const p = window.timedPlayer;
    p.configure({ mood: "neutral" });
    p.reset();
    p.play("wink");
  });
  const curves = [];
  for (let i = 0; i < 24; i++) {
    await timed.clock.runFor(16);
    curves.push(
      await timed.evaluate(() =>
        Number(
          window.timedPlayer.svg
            .querySelector('[data-rig="blink"]')
            .nextElementSibling.getAttribute("d")
            .split(" ")[2],
        ),
      ),
    );
  }
  assert(Math.min(...curves) < 0);
  assert(curves.slice(1).every((v, i) => Math.abs(v - curves[i]) < 2));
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
  // Standalone delays allow automation, even if an idle action has the same name.
  await timed.evaluate(() => {
    const p = window.avatar;
    p.configure({ motions: ["smile"] });
    p.reset();
    p.play("yawn", { delay: 10000 });
  });
  const tongue = timed.locator("section [data-rig=tongue]");
  await timed.clock.runFor(3300);
  assert(await tongue.getAttribute("d"));
  await timed.clock.runFor(5100);
  assert.equal(await idleMouth.getAttribute("opacity"), "1");
  assert.equal(await tongue.getAttribute("d"), "");
  await timed.clock.runFor(2900);
  assert(await tongue.getAttribute("d"));
  // Gaze returns to center after the pointer rests. Explicit lookAt is held.
  await timed.evaluate(() => {
    const p = window.avatar;
    p.configure({ idle: "none", motions: [], followCursor: true });
    p.reset();
    window.dispatchEvent(
      new PointerEvent("pointermove", { clientX: 999, clientY: 0 }),
    );
  });
  const eye = timed.locator("section [data-rig=left]");
  await timed.clock.runFor(450);
  assert.match(await eye.getAttribute("transform"), /^translate\(3/);
  await assert.rejects(
    timed.evaluate(() => window.avatar.lookAt(1, 2)),
    /Invalid y/,
  );
  await timed.clock.runFor(3200);
  assert.equal(await eye.getAttribute("transform"), "translate(0 0)");
  await timed.evaluate(() => window.avatar.lookAt(1, 0));
  await timed.clock.runFor(3800);
  assert.match(await eye.getAttribute("transform"), /^translate\(3/);
  await timed.evaluate(() => {
    window.avatar.destroy();
    window.avatar = window.DotsAvatar.createAvatar(
      document.querySelector("section"),
      {
        version: 3,
        seed: "gallery1",
        style: "pixel",
        features: { jewelry: "drop", eyes: "narrow", marks: "none" },
        alive: { motions: [] },
      },
    );
    window.avatar.setPose({ leftBrow: 1, rightBrow: -1, tilt: 5, lift: -3 });
  });
  await timed.clock.runFor(144);
  const transform = (name) =>
    timed
      .locator(`section [data-rig="${name}"]`)
      .first()
      .getAttribute("transform");
  const brows = await timed
    .locator("section [data-rig=brow]")
    .evaluateAll((nodes) => nodes.map((el) => el.getAttribute("transform")));
  assert.notEqual(brows[0], brows[1]);
  assert.notEqual(await transform("fringe"), "rotate(0 120 100)");
  assert.notEqual(await transform("jewel"), "rotate(0)");
  assert.notEqual(await transform("shoulders"), await transform("nod"));
  await timed.clock.runFor(1900);
  assert.equal(await transform("fringe"), "rotate(0 120 100)");
  await timed.evaluate(() => window.avatar.setPose({ sway: 3 }));
  await timed.clock.runFor(1900);
  assert.equal(await transform("fringe"), "rotate(-0.72 120 100)");
  await timed.evaluate(() => window.avatar.reset());
  assert.equal(await transform("jewel"), "rotate(0)");
  assert.equal(await transform("fringe"), "rotate(0 120 100)");
  for (const y of [-1, 1]) {
    await timed.evaluate((y) => window.avatar.lookAt(0, y), y);
    await timed.clock.runFor(600);
    for (const name of ["left", "right"]) {
      assert.equal(await transform(name), `translate(0 ${y * 2.7})`);
      assert(
        await timed.locator(`section [data-rig="${name}"]`).evaluate((el) => {
          const mask = el.parentElement.getAttribute("clip-path");
          return (
            mask &&
            el.ownerSVGElement.querySelector(mask.slice(4, -1))
              ?.firstElementChild.localName === "rect"
          );
        }),
      );
    }
  }
  await timed.evaluate(() => {
    const player = window.avatar;
    player.reset();
    player.configure({ mood: "sleeping", motions: ["blink", "double-blink"] });
  });
  await timed.clock.runFor(250);
  await timed.evaluate(() => {
    window.opened = false;
    const eye = window.avatar.svg.querySelector('[data-rig="blink"]');
    const observer = new MutationObserver(() => {
      if (Number(eye.getAttribute("opacity")) > 0) window.opened = true;
    });
    observer.observe(eye, { attributes: true, attributeFilter: ["opacity"] });
  });
  await timed.clock.runFor(9800);
  assert.equal(await timed.evaluate(() => window.opened), false);
  await timed.evaluate(() => {
    const player = window.avatar;
    player.reset();
    player.configure({ mood: "thinking", personality: "curious" });
  });
  await timed.clock.runFor(530);
  assert.match(await transform("left"), /^translate\(2/);
  await timed.setContent(custom);
  await timed.waitForFunction(
    () => document.querySelector("dots-avatar").controller,
  );
  const playback = () =>
    timed.evaluate(
      () => document.querySelector("dots-avatar").controller.playback,
    );
  assert((await playback()).waiting);
  await timed.clock.runFor(450);
  assert.equal((await playback()).motion, "nod");
  assert(!(await playback()).waiting);
  await timed.clock.runFor(600);
  assert.equal((await playback()).motion, "smile");
  await timed.clock.runFor(800);
  assert((await playback()).waiting);
  await timed.evaluate(() => {
    const el = document.querySelector("dots-avatar");
    window.ends = 0;
    el.addEventListener("dots-sequence-end", () => window.ends++);
    el.stop();
    el.sequence([{ motion: "kiss", duration: 900 }]);
  });
  await timed.clock.runFor(300);
  assert(
    Number(
      await timed
        .locator("dots-avatar [data-rig=cheeks]")
        .getAttribute("opacity"),
    ) > 0.25,
  );
  await timed.clock.runFor(1500);
  assert.equal(await playback(), undefined);
  assert.equal(await timed.evaluate(() => window.ends), 1);
  await timed.close();
  assert.deepEqual(errors, []);
  console.log(
    "Alive playground, sharing, exports, motion channels and standalone embed passed",
  );
}
