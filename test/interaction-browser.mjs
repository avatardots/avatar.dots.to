import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { build } from "vite";
import { serialize } from "../dist/index.js";

export const interactions = {
  async "dialog focus survives a content change"(page, origin) {
    await page.goto(origin);
    const press = (key) =>
      page
        .locator('dialog [data-a="' + key + '"]')
        .first()
        .press("Enter");
    const focused = () =>
      page.evaluate(() => {
        const el = document.activeElement;
        return el.closest("dialog") && el.dataset.a;
      });
    await page.locator('nav [data-a="gallery"]').click();
    await press("next");
    assert.equal(await focused(), "next");
    assert(await page.locator('[data-a="pick:gallery16"]').count());
    await page.keyboard.press("Escape");
    for (const [opener, next] of [
      ["developers", "embed"],
      ["export", "exportEmbed"],
    ]) {
      await page.locator(`header [data-a="${opener}"]`).click();
      await press(next);
      assert.equal(await page.locator("#heading").innerText(), "Embed avatar");
      assert.equal(await focused(), "close");
      await page.keyboard.press("Escape");
    }
  },

  async "a blocked clipboard offers selected text to copy"(page, origin) {
    await page.goto(origin);
    await page.evaluate(() => {
      navigator.clipboard.writeText = () => Promise.reject(new Error("Denied"));
    });
    await page.locator('nav [data-a="developers"]').click();
    const code = await page.locator("dialog pre").innerText();
    await page.locator('[data-a="copycode"]').press("Enter");
    await page.locator("textarea").waitFor();
    assert.equal(
      await page.evaluate(() => {
        const field = document.activeElement;
        return field.value?.slice(field.selectionStart, field.selectionEnd);
      }),
      code,
    );
  },

  async "applying a face position returns focus to its button"(page, origin) {
    await page.goto(origin);
    await page.locator('[data-a="position"]').press("Enter");
    await page.locator("dialog [type=range]").fill("3");
    await page.locator('[data-a="adjust"]').press("Enter");
    assert.equal(
      await page.evaluate(() => document.activeElement.dataset.a),
      "position",
    );
    await page.locator('[data-a="position"]').press("Enter");
    assert.equal(await page.locator("dialog [type=range]").inputValue(), "3");
  },

  async "undo and redo keep keyboard focus at the end of history"(
    page,
    origin,
  ) {
    await page.goto(origin);
    const focused = () => page.evaluate(() => document.activeElement.dataset.a);
    await page.locator('[data-a="shape:circle"]').click();
    await page.locator('[data-a="undo"]').press("Enter");
    assert.equal(await focused(), "redo");
    await page.keyboard.press("Enter");
    assert.equal(await focused(), "undo");
  },

  async "an unapplied seed survives other edits"(page, origin) {
    await page.goto(origin);
    const seed = page.locator("#seedbar input");
    await seed.fill("draft");
    await page.locator('[data-a="part:eyes"]').click();
    await page.locator('[data-a="shape:circle"]').click();
    assert.equal(await seed.inputValue(), "draft");
    await page.locator('[data-a="apply"]').click();
    assert.equal(await seed.inputValue(), "draft");
    await page.locator('[data-a="undo"]').click();
    assert.equal(await seed.inputValue(), "Pepper");
    await seed.fill("discarded");
    await page.locator('[data-a="reset"]').click();
    assert.equal(await seed.inputValue(), "Pepper");
    await seed.fill("discarded");
    await page.locator('[data-a="shuffle"]').click();
    assert.notEqual(await seed.inputValue(), "discarded");
    // Choosing the same seed again replaces the portrait, so drop the draft.
    const look = page.locator('[data-a="demo:gallery10"]');
    await look.click();
    await seed.fill("discarded");
    await look.click();
    assert.equal(await seed.inputValue(), "gallery10");
    const pick = async () => {
      await page.locator('nav [data-a="gallery"]').click();
      await page.locator('[data-a="pick:gallery2"]').click();
    };
    await pick();
    await seed.fill("discarded");
    await pick();
    assert.equal(await seed.inputValue(), "gallery2");
    await seed.fill("discarded");
    await page.evaluate(
      (config) => {
        location.hash = encodeURIComponent(config);
      },
      serialize({ seed: "gallery2", version: 3 }),
    );
    await page.waitForFunction(
      () => document.querySelector("#seedbar input").value === "gallery2",
    );
  },

  async "examples and gallery portraits keep the chosen crop"(page, origin) {
    await page.goto(origin);
    const shape = () => page.locator("#preview").getAttribute("data-shape");
    await page.locator('[data-a="demo:gallery10"]').click();
    assert.equal(await shape(), "rounded");
    await page.locator('[data-a="shape:circle"]').click();
    await page.locator('nav [data-a="gallery"]').click();
    await page.locator('[data-a="pick:gallery2"]').click();
    assert.equal(await page.locator("#seedbar input").inputValue(), "gallery2");
    assert.equal(await shape(), "circle");
  },

  async "reset clears a shared link and stays reset after reloading"(
    page,
    origin,
  ) {
    const seed = page.locator("#seedbar input");
    const config = serialize({ seed: "shared", version: 3 });
    await page.goto(origin + "/?from=test#" + encodeURIComponent(config));
    assert.equal(await seed.inputValue(), "shared");
    await page.locator('[data-a="reset"]').click();
    assert.equal(page.url(), origin + "/?from=test");
    await page.locator('[data-a="undo"]').click();
    assert.equal(await seed.inputValue(), "shared");
    await page.locator('[data-a="redo"]').click();
    await page.reload();
    assert.equal(await seed.inputValue(), "Pepper");
  },

  async "headings, landmarks and code samples are reachable"(page, origin) {
    await page.goto(origin);
    assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1);
    assert.equal(
      await page.getByRole("region", { name: "Collections" }).count(),
      1,
    );
    await page.locator('nav [data-a="developers"]').click();
    const code = page.locator("dialog pre");
    await code.focus();
    assert(await code.evaluate((el) => el === document.activeElement));
    assert.equal(await code.getAttribute("tabindex"), "0");
  },

  async "motion and event labels fit narrow phones"(page, origin) {
    await page.goto(origin);
    await page.locator('[data-a="cat:Alive"]').click();
    await page.evaluate(() => document.fonts.ready);
    for (const tab of ["Playground", "Autopilot", "Reactions"]) {
      await page.locator(`[data-alive="tab:${tab}"]`).click();
      for (const width of [320, 360, 400, 401]) {
        await page.setViewportSize({ width, height: 780 });
        assert.deepEqual(
          await page
            .locator(".moves button, .auto-list button")
            .evaluateAll((all) =>
              all
                .filter((el) => el.scrollWidth > el.clientWidth)
                .map((el) => el.textContent),
            ),
          [],
          tab + " at " + width,
        );
      }
    }
  },

  async "a character mounted offscreen waits until it is visible"(
    page,
    origin,
  ) {
    await page.setContent('<p style="height:3000px"></p><div id="far"></div>');
    await page.addScriptTag({ url: origin + "/sdk.js" });
    const updates = () =>
      page.evaluate(async () => {
        const svg = document.querySelector("#far svg");
        let count = 0;
        const observer = new MutationObserver((all) => (count += all.length));
        observer.observe(svg, { attributes: true, subtree: true });
        await new Promise((done) => setTimeout(done, 400));
        observer.disconnect();
        return count;
      });
    await page.evaluate(async () => {
      const player = window.DotsAvatar.createAvatar({
        alive: { motions: ["breathe"] },
      });
      // Let the detached drawing report that it is not intersecting.
      await new Promise((done) => setTimeout(done, 200));
      player.mount("#far");
      await new Promise((done) => setTimeout(done, 200));
    });
    assert.equal(await updates(), 0);
    await page.locator("#far").scrollIntoViewIfNeeded();
    await page.waitForTimeout(100);
    assert((await updates()) > 0);
  },

  async "React refs follow the character without rebuilding it"(page) {
    const dir = await mkdtemp(join(process.cwd(), "evidence/react-"));
    try {
      await writeFile(
        join(dir, "entry.js"),
        `import { createElement as h, createRef, StrictMode, useState } from "react";
        import { createRoot } from "react-dom/client";
        import { flushSync } from "react-dom";
        import { AliveAvatar } from "../../dist/alive-react.js";
        window.log = [];
        window.refs = [createRef(), createRef()];
        function App() {
          const [state, set] = useState({ n: 0, seed: "fox" });
          window.update = (next) => flushSync(() => set({ ...state, ...next }));
          if (state.object !== undefined)
            return h(AliveAvatar, { seed: state.seed, ref: window.refs[state.object] });
          return h(AliveAvatar, { seed: state.seed, ref: (player) => {
            window.log.push(player ? "attach" : "null");
            window.player = player;
            if (state.n > 1) return () => window.log.push("cleanup");
          }});
        }
        const root = createRoot(document.querySelector("main"));
        window.unmount = () => root.unmount();
        root.render(h(StrictMode, null, h(App)));`,
      );
      await build({
        configFile: false,
        logLevel: "error",
        // Development mode makes StrictMode run each effect twice.
        define: { "process.env.NODE_ENV": '"development"' },
        build: {
          outDir: dir,
          emptyOutDir: false,
          copyPublicDir: false,
          lib: {
            entry: join(dir, "entry.js"),
            name: "Test",
            formats: ["iife"],
            fileName: () => "out.js",
          },
        },
      });
      await page.setContent("<main></main>");
      await page.addScriptTag({ path: join(dir, "out.js") });
      await page.waitForFunction(() => window.player);
      const result = await page.evaluate(async () => {
        const settle = () => new Promise((done) => setTimeout(done, 50));
        window.log.length = 0;
        const first = document.querySelector("svg");
        window.update({ n: 1 });
        await settle();
        const kept = first === document.querySelector("svg");
        window.update({ n: 2 });
        await settle();
        window.update({ seed: "wolf" });
        await settle();
        const second = document.querySelector("svg");
        const current = window.player.svg === second && second !== first;
        window.update({ object: 0 });
        await settle();
        const [one, two] = window.refs;
        const object =
          one.current.svg === second &&
          second === document.querySelector("svg");
        window.update({ object: 1 });
        await settle();
        const swapped = one.current === null && two.current.svg === second;
        window.unmount();
        await settle();
        return {
          object,
          swapped,
          released: two.current === null,
          kept,
          current,
          count: document.querySelectorAll("svg").length,
          log: window.log,
        };
      });
      assert.deepEqual(result, {
        object: true,
        swapped: true,
        released: true,
        kept: true,
        current: true,
        count: 0,
        log: [
          "null",
          "attach",
          "null",
          "attach",
          "cleanup",
          "attach",
          "cleanup",
        ],
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  },
};

export async function testInteractions(browser, origin) {
  const failures = [];
  await Promise.all(
    Object.entries(interactions).map(async ([name, run]) => {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
      });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      try {
        await run(page, origin);
        assert.deepEqual(errors, []);
      } catch (error) {
        failures.push(new Error(name, { cause: error }));
      } finally {
        await page.close();
      }
    }),
  );
  if (failures.length)
    throw new AggregateError(failures, "Interaction checks failed");
  console.log("Focus, drafts, landmarks, mounting and React refs passed");
}
