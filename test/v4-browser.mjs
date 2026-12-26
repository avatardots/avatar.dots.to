import assert from "node:assert/strict";
// Generate a quiet test signal with silent and voiced intervals, no external media.
function wav() {
  const b = Buffer.alloc(64044);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(2, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(64000, 28);
  b.writeUInt16LE(4, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(64000, 40);
  // Right channel only. A left-channel-only analyzer would see silence.
  for (let i = 4000; i < 14000; i++)
    b.writeInt16LE(Math.round(6000 * Math.sin(i * 0.1)), 46 + i * 4);
  return b;
}
export async function testV4(browser, origin) {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  page.setDefaultTimeout(5500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(origin + "/developers.html");
    await page.waitForSelector("#portrait svg");
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 960 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.screenshot({
        path: "evidence/dev" + width + ".png",
        fullPage: true,
      });
    }
    await page.fill("#seed", "a'</script>&");
    for (const b of await page.locator("#formats button").all()) {
      await b.click();
      assert(
        !(await page.locator("section code").innerText()).includes(
          "a'</script>",
        ),
      );
    }
    for (const name of ["humans", "critters", "bots", "blobs"]) {
      await page.selectOption("#collection", name);
      for (const a of await page.locator("#images a").all())
        assert.equal(
          (
            await page.request.get(origin + (await a.getAttribute("href")))
          ).status(),
          200,
        );
    }
    await page.goto(origin);
    await page.locator('[data-a="cat:Alive"]').click();
    await page.locator('[data-alive="tab:Voice"]').click();
    await page.setInputFiles("#voice-file", {
      name: "sample.wav",
      mimeType: "audio/wav",
      buffer: wav(),
    });
    await page.waitForSelector("audio:visible");
    await page.screenshot({ path: "evidence/voice.png" });
    await page.locator("audio").evaluate((a) => {
      a.muted = true;
      a.currentTime = 0.35;
      return a.play();
    });
    await page.waitForFunction(
      () =>
        Number(
          document
            .querySelector('#preview [data-rig="expression"]')
            .getAttribute("opacity"),
        ) > 0.5,
    );
    await page.locator('[data-alive="tab:Playground"]').click();
    assert.equal(await page.locator("audio").count(), 0);
    await page.setContent(
      '<div id="face"></div><button style="position:absolute;left:650px;top:50px" id="target">Here</button>',
    );
    await page.clock.install({ time: new Date("2026-01-01T10:00:00Z") });
    await page.clock.pauseAt(new Date("2026-01-01T10:00:01Z"));
    await page.addScriptTag({ url: origin + "/sdk.js" });
    await page.evaluate(() => {
      const a = (window.actor = window.DotsAvatar.createAvatar(
        document.querySelector("#face"),
        {
          version: 4,
          features: { eyes: "open" },
          alive: { motions: [], idle: "think", idleSeconds: 2 },
        },
      ));
      a.lookAt("#target");
      a.setMood("listening", { transition: 800 });
    });
    const tilt = async () =>
      Number(
        (
          await page.locator("[data-rig=nod]").first().getAttribute("transform")
        )?.match(/rotate\(([-.0-9]+)/)?.[1],
      );
    await page.clock.runFor(400);
    const midway = await tilt();
    assert(
      midway < -0.25 && midway > -2,
      "listening should still be easing in",
    );
    await page.clock.runFor(950);
    assert.equal(await tilt(), -3.2);
    const eye = page.locator("[data-rig=left]").first();
    assert.match(await eye.getAttribute("transform"), /^translate\(3/);
    await page.locator("#target").evaluate((el) => {
      el.style.top = "600px";
    });
    await page.clock.runFor(1650);
    // The automatic think motion looks up. The moving target stays below.
    assert.equal(await eye.getAttribute("transform"), "translate(3.6 2.7)");
    await page.evaluate(async () => {
      const clip = {
        paused: false,
        ended: false,
        currentTime: 0.4,
        src: "",
        currentSrc: "",
      };
      window.track = clip;
      window.actor.configure({ mood: "neutral", idle: "none" });
      window.actor.stop();
      await window.actor.speak(clip, [
        { at: 0, open: 0 },
        { at: 0.4, open: 1 },
      ]);
    });
    await page.clock.runFor(500);
    const mouth = page.locator("[data-rig=expression]").first();
    assert.equal(await mouth.getAttribute("opacity"), "1");
    await page.evaluate(() => (window.track.currentTime = 0));
    await page.clock.runFor(600);
    assert.equal(await mouth.getAttribute("opacity"), "0");
    await page.evaluate(() => {
      window.actor.center();
      window.actor.celebrate();
      window.actor.think();
      window.actor.destroy();
    });
    assert.deepEqual(errors, []);
    console.log(
      "Developer examples, voice, element gaze and app methods passed",
    );
  } finally {
    await page.close();
  }
}
