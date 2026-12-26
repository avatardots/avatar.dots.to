import assert from "node:assert/strict";
export async function testCollections(browser, origin) {
  const page = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
    viewport: { width: 1280, height: 1000 },
  });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (key) =>
    page
      .locator('[data-a="' + key + '"]')
      .first()
      .click();
  const alive = (key) => page.locator('[data-alive="' + key + '"]').click();
  const family = () =>
    page.locator("#preview svg").getAttribute("data-collection");
  await page.goto(origin);
  await page.waitForSelector("#preview svg");
  await page.evaluate(() => document.fonts.ready);
  for (const [collection, key, choice, special] of [
    ["critters", "species", "fox", "ear-twitch"],
    ["bots", "body", "orb", "scan"],
    ["blobs", "body", "star", "split"],
  ]) {
    await click("collection:" + collection);
    assert.equal(await family(), collection);
    assert.equal(await page.locator("[data-a=seed]").inputValue(), "Pepper");
    await click("set:" + choice);
    await page.screenshot({ path: "evidence/web-" + collection + ".png" });
    await click("lock");
    await click("shuffle");
    assert.equal(
      await page
        .locator('[data-a="set:' + choice + '"]')
        .getAttribute("aria-pressed"),
      "true",
    );
    await click("undo");
    await click("cat:Alive");
    await alive("tab:Playground");
    assert.equal(await page.locator(".moves button").count(), 25);
    await alive("play:" + special);
    await alive("tab:Reactions");
    await page.locator('[data-setting="click"]').selectOption(special);
    await alive("event:success");
    await alive("tab:Sequence");
    await page.locator('[data-setting="add"]').selectOption(special);
    await alive("append");
    await alive("embed");
    const snippet = await page.locator("dialog pre").textContent();
    assert(snippet.includes('"collection":"' + collection + '"'));
    assert(snippet.includes(special));
    await click("close");
    await click("share");
    const url = await page.evaluate(() => navigator.clipboard.readText());
    const config = JSON.parse(decodeURIComponent(url.split("#")[1]));
    assert.equal(config.features[key], choice);
    assert.equal(config.alive.click, special);
    await page.goto(url);
    await page.reload();
    await page.waitForSelector("#preview svg");
    assert.equal(await family(), collection);
    await click("export");
    for (const format of ["svg", "png", "jpg", "loop", "json"]) {
      const download = page.waitForEvent("download");
      await click("save:" + format);
      assert.equal(await (await download).failure(), null);
    }
    await click("close");
    await page.setViewportSize({ width: 320, height: 780 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: "evidence/web-mobile-" + collection + ".png",
      fullPage: true,
    });
    await page.setViewportSize({ width: 1280, height: 1000 });
    await click("reset");
  }
  await click("collection:bots");
  await click("collection:humans");
  await click("collection:critters");
  assert.equal(await page.locator("#family").inputValue(), "pop");
  await click("set:fox");
  await click("lock");
  await click("color:41cabb");
  await click("lockColor");
  await click("reset");
  await click("undo");
  await click("redo");
  await click("undo");
  for (const key of ["lock", "lockColor"])
    assert.equal(
      await page.locator('[data-a="' + key + '"]').getAttribute("aria-label"),
      key === "lock" ? "Unlock feature" : "Unlock color",
    );
  await click("collection:bots");
  await click("shuffle");
  const shuffled = await page.locator("[data-a=seed]").inputValue();
  await click("collection:critters");
  assert.equal(await page.locator("[data-a=seed]").inputValue(), shuffled);
  for (const key of ["set:fox", "color:41cabb"])
    assert.equal(
      await page.locator('[data-a="' + key + '"]').getAttribute("aria-pressed"),
      "true",
    );
  await click("undo");
  assert.equal(await family(), "bots");
  await click("undo");
  assert.equal(await page.locator("[data-a=seed]").inputValue(), "Pepper");
  await click("undo");
  assert.equal(await family(), "critters");
  assert.equal(
    await page.locator('[data-a="set:fox"]').getAttribute("aria-pressed"),
    "true",
  );
  await click("reset");
  await page.locator("#family").selectOption("pop");
  await page.locator("#family").selectOption("ink");
  await click("collection:blobs");
  assert.equal(await page.locator("#family").inputValue(), "ink");
  await click("reset");
  await page.locator("[data-a=artVersion]").selectOption("2");
  await click("gallery");
  const filter = (key, v) =>
    page.locator('[data-filter="' + key + '"]').selectOption(v);
  await click("next");
  await filter("personality", "sleepy");
  await filter("style", "pop");
  await click("pick:gallery16");
  assert.equal(await page.locator("[data-a=artVersion]").inputValue(), "2");
  await click("gallery");
  await filter("collection", "critters");
  await filter("species", "rabbit");
  await filter("style", "soft");
  await filter("personality", "curious");
  await page.locator(".gallery button").first().hover();
  await click("pick:gallery0");
  assert.equal(await family(), "critters");
  assert.equal(await page.locator("#family").inputValue(), "soft");
  await click("set:fox");
  await click("gallery");
  await filter("collection", "bots");
  await click("pick:gallery0");
  assert.equal(await family(), "bots");
  await click("gallery");
  await filter("collection", "critters");
  await filter("species", "rabbit");
  await click("pick:gallery0");
  assert.equal(
    await page.locator('[data-a="set:rabbit"]').getAttribute("aria-pressed"),
    "true",
  );
  await click("undo");
  assert.equal(await family(), "bots");
  await click("reset");
  await click("undo");
  await click("collection:critters");
  assert.equal(
    await page.locator('[data-a="set:fox"]').getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(await page.locator("#family").inputValue(), "soft");
  await click("cat:Alive");
  assert.equal(
    await page.locator('[data-setting="personality"]').inputValue(),
    "curious",
  );
  await click("collection:bots");
  await click("undo");
  assert.equal(await family(), "critters");
  await page.setContent(
    '<div id="mount"></div><dots-avatar collection="blobs" seed="tea"></dots-avatar>',
  );
  await page.addScriptTag({ url: origin + "/sdk.js" });
  assert.equal(
    await page.evaluate(() => {
      const frame = document.createElement("iframe");
      document.body.append(frame);
      const host = frame.contentDocument.body;
      const player = window.DotsAvatar.createAvatar(host, {
        collection: "critters",
        species: "fox",
        paused: true,
      });
      const target = frame.contentDocument.createElement("button");
      target.id = "frame-target";
      host.append(target);
      player.lookAt("#frame-target");
      player.lookAt(target);
      const result = host.querySelector("svg")?.getAttribute("aria-label");
      player.destroy();
      frame.remove();
      return result;
    }),
    "fox avatar",
  );
  await page.evaluate(() => {
    const player = window.DotsAvatar.createAvatar({
      collection: "critters",
      species: "fox",
      personality: "curious",
      alive: { motions: [] },
    });
    player.mount("#mount");
    player.followCursor(true);
    player.setMood("thinking");
    player.react("success");
    window.player = player;
  });
  await page.waitForFunction(() =>
    document
      .querySelector('[data-rig="tail"]')
      .getAttribute("transform")
      ?.match(/rotate\(-?[1-9]/),
  );
  assert.equal(
    await page.locator("dots-avatar svg").getAttribute("data-collection"),
    "blobs",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(
    () =>
      document.querySelector('[data-rig="tail"]').getAttribute("transform") ===
      "rotate(0)",
  );
  assert.deepEqual(errors, []);
  await page.close();
  console.log("Collections, gallery, Alive, SDK and exports passed");
}
