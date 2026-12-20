// Run after npm run build. Capture only the four portraits at a fixed clock.
import { chromium } from "playwright";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

await mkdir("evidence", { recursive: true });
const frames = await mkdtemp("evidence/collections-frames-");
const browser = await chromium.launch(
  process.platform === "darwin" ? { channel: "chrome" } : {},
);
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 334 },
    reducedMotion: "no-preference",
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.setContent(`<style>body{margin:0;padding:20px;background:#faf9f6;color:#242127;font:17px Arial}
  main{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
  section{text-align:center;font-size:19px;font-weight:bold}
  svg{display:block;margin:10px auto 18px}
  footer{text-align:center;color:#6841df;font-weight:bold}</style>
  <main></main><footer></footer>`);
  await page.addScriptTag({ path: resolve("site/sdk.js") });
  await page.clock.install({ time: new Date("2026-01-01T10:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T10:00:01Z"));
  await page.evaluate(() => {
    const presets = [
      {},
      { species: "fox", eyes: "button", mouth: "cat", accessory: "scarf" },
      { body: "rounded-square", eyes: "led", antenna: "spring", side: "pad" },
      {
        body: "star",
        feet: "none",
        finish: "gloss",
        eyes: "oval",
        accessory: "none",
      },
    ];
    window.players = ["Humans", "Critters", "Bots", "Blobs"].map((label, i) => {
      const section = document.createElement("section");
      section.textContent = label;
      const host = document.createElement("div");
      section.append(host);
      document.querySelector("main").append(section);
      return window.DotsAvatar.createAvatar(host, {
        seed: "Blue",
        version: 3,
        collection: label.toLowerCase(),
        size: 218,
        shape: "rounded",
        background: ["#eae4ff", "#fff1cf", "#d4f4ef", "#ffe0d3"][i],
        features: { ...presets[i], foreground: "none" },
        alive: { motions: [] },
      });
    });
  });
  for (let i = 0; i < 154; i++) {
    if (i === 0 || i === 43 || i === 90 || i === 129)
      await page.evaluate((i) => {
        const event =
          i === 0
            ? "message-received"
            : i === 43
              ? "loading"
              : i === 90
                ? "achievement-unlocked"
                : "blink";
        document.querySelector("footer").textContent =
          "Blue   ·   " +
          (i === 129 ? 'play("blink")' : 'react("' + event + '")');
        for (const player of window.players)
          i === 129 ? player.play("blink") : player.react(event);
      }, i);
    await page.clock.runFor(48);
    await page.screenshot({
      path: `${frames}/${String(i).padStart(3, "0")}.png`,
    });
  }
  if (errors.length) throw Error(errors.join("\n"));
  const encode = (...args) =>
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-framerate",
      "125/6",
      "-i",
      frames + "/%03d.png",
      ...args,
    ]);
  encode(
    "-filter_complex",
    "[0:v]fps=15,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:diff_mode=rectangle",
    "-loop",
    "0",
    "docs/collections.gif",
  );
  encode(
    "-pix_fmt",
    "yuv420p",
    "-c:v",
    "libx264",
    "-crf",
    "17",
    "-movflags",
    "+faststart",
    "evidence/collections.mp4",
  );
} finally {
  await browser.close();
  await rm(frames, { recursive: true, force: true });
}
