// Run after npm run build. Supply site/sdk.js from the base revision.
import { chromium } from "playwright";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { styles } from "../dist/index.js";
const base = process.argv[2];
if (!base) throw Error("Provide the original SDK path");
await mkdir("evidence", { recursive: true });
const frames = await mkdtemp("evidence/art-frames-");
const browser = await chromium.launch(
  process.platform === "darwin" ? { channel: "chrome" } : {},
);
try {
  const page = await browser.newPage({
    viewport: { width: 1032, height: 568 },
    reducedMotion: "no-preference",
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.setContent(`<style>
 body{margin:0;padding:24px;color:#242127;background:white;font:16px Arial;display:grid;grid-template-columns:repeat(4,1fr);gap:24px}
 section{display:grid;gap:12px;justify-items:center}
 b{font-size:18px} b.after{color:#6941dd}
 label{font:15px monospace} small{color:#635f69}
 svg{display:block}
 </style>`);
  await page.addScriptTag({ path: resolve(base) });
  await page.evaluate(() => (window.before = window.DotsAvatar));
  await page.addScriptTag({ path: resolve("site/sdk.js") });
  await page.clock.install({ time: new Date("2026-01-01T10:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T10:00:01Z"));
  const pairs = [
    ["ink", 27],
    ["pop", 29],
    ["dots", 10],
    ["ink", 1],
    ["pop", 24],
    ["dots", 41],
  ];
  const sheet = async (cells, cols, size, mode) => {
    await page.evaluate(
      ({ cells, cols, size, mode }) => {
        window.players?.forEach((p) => p.destroy());
        window.players = [];
        document.body.replaceChildren();
        document.body.style.gridTemplateColumns = `repeat(${cols},1fr)`;
        cells.forEach(([style, n, version], i) => {
          const seed = "gallery" + n;
          const section = document.createElement("section");
          const title =
            mode === "family"
              ? style[0].toUpperCase() + style.slice(1)
              : version === 2
                ? "Before"
                : "After";
          section.innerHTML = `<b class="${version === 3 ? "after" : ""}">${title}</b><div></div><label>${mode === "family" ? "" : style + " · "}${seed}</label>`;
          document.body.append(section);
          const sdk = version === 2 ? window.before : window.DotsAvatar;
          const player = sdk.createAvatar(section.querySelector("div"), {
            style,
            seed,
            version,
            id: "panel" + i,
            size,
            shape: "rounded",
            alive: { motions: [] },
            paused: mode !== "motion",
          });
          window.players.push(player);
        });
      },
      { cells, cols, size, mode },
    );
  };
  await sheet(
    pairs.flatMap(([s, n]) => [
      [s, n, 2],
      [s, n, 3],
    ]),
    4,
    228,
    "pair",
  );
  await page.screenshot({ path: "docs/art-3.png", fullPage: true });
  await page.setViewportSize({ width: 1326, height: 464 });
  await sheet(
    [1, 27].flatMap((n) => styles.map((s) => [s, n, 3])),
    7,
    162,
    "family",
  );
  await page.screenshot({ path: "docs/styles-3.png", fullPage: true });
  await page.setViewportSize({ width: 816, height: 652 });
  await sheet(
    [2, 3].flatMap((v) => [
      ["ink", 1, v],
      ["pop", 29, v],
      ["dots", 10, v],
    ]),
    3,
    240,
    "motion",
  );
  await page.evaluate(() => {
    const clips = [
      ["wink", "think", "laugh", "nod", "smile"],
      ["look-around", "wink", "laugh", "surprise", "tilt"],
      ["smile", "blink", "yawn", "nod", "wink"],
    ];
    window.players.forEach((p, i) => p.sequence(clips[i % 3]));
  });
  for (let i = 0; i < 154; i++) {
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
    "docs/alive-2.gif",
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
    "evidence/art-3-alive-2.mp4",
  );
} finally {
  await browser.close();
  await rm(frames, { recursive: true, force: true });
}
