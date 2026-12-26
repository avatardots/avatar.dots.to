import { mkdtemp, rm, writeFile, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { build } from "vite";
import { compile } from "svelte/compiler";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const tmp = await mkdtemp(resolve("packages-out/consumer-"));
try {
  const write = (file, content) => writeFile(join(tmp, file), content);
  await write("package.json", '{"private":true,"type":"module"}');
  const files = ["core", "alive", "element", "react", "vue", "svelte"].map(
    (pkg) => resolve("packages-out/avatardots-" + pkg + "-1.0.0.tgz"),
  );
  // Only the tarballs go into the fixture. The workspace supplies the framework peers.
  execFileSync(
    "npm",
    [
      "install",
      "--offline",
      "--no-audit",
      "--ignore-scripts",
      "--legacy-peer-deps",
      ...files,
    ],
    { cwd: tmp, stdio: "inherit" },
  );
  await write(
    "check.ts",
    `
 import { generateAvatar } from "@avatardots/core"
 import { createAvatar } from "@avatardots/alive"
 import { registerAvatar } from "@avatardots/element"
 import { avatar } from "@avatardots/svelte"
 import { AliveAvatar } from "@avatardots/react"
 import { AliveAvatar as VueFace } from "@avatardots/vue"
 export {registerAvatar,avatar,AliveAvatar,VueFace}
 export const celebrate=(ref:InstanceType<typeof VueFace>)=>ref.controller?.celebrate()
 export const svg = generateAvatar({version:4})
 export const speak = (a:HTMLAudioElement) => createAvatar({seed:"Blue"}).speak(a)
 `,
  );
  execFileSync(
    process.execPath,
    [
      resolve("node_modules/typescript/bin/tsc"),
      "--ignoreConfig",
      "--noEmit",
      "--strict",
      "--target",
      "es2022",
      "--module",
      "nodenext",
      "check.ts",
    ],
    { cwd: tmp, stdio: "inherit" },
  );
  const app = compile(
    `<script>import {avatar} from "@avatardots/svelte";let {options}=$props()</script><span use:avatar={options}></span>`,
    { generate: "client", filename: "Portrait.svelte" },
  );
  await write("Portrait.js", app.js.code);
  await write(
    "main.js",
    `
 import {createApp,h,ref} from "vue"
 import {AliveAvatar as VueFace} from "@avatardots/vue"
 import {mount,unmount} from "svelte"
 import Portrait from "./Portrait.js"
 import {createElement} from "react"
 import {createRoot} from "react-dom/client"
 import {AliveAvatar} from "@avatardots/react"
 import {registerAvatar} from "@avatardots/element"
 import {generateAvatar} from "@avatardots/core"
 import {createAvatar} from "@avatardots/alive"
 const options={seed:"Blue",version:4}
 import {avatar} from "@avatardots/svelte"
 const probe=document.createElement("span")
 window.readyCount=0
 probe.addEventListener("avatar-ready",()=>window.readyCount++)
 const action=avatar(probe,options)
 action.update({...options,seed:"New"})
 queueMicrotask(()=>action.destroy())
 const props=ref(options)
 const vue=createApp(()=>h(VueFace,{options:props.value}));vue.mount("#vue")
 const target=document.querySelector("#svelte")
 const svelte=mount(Portrait,{target,props:{options}})
 const react=createRoot(document.querySelector("#react"))
 react.render(createElement(AliveAvatar,options))
 registerAvatar()
 const ctrl=createAvatar(document.querySelector("#alive"),options)
 document.querySelector("#core").innerHTML=generateAvatar(options)
 window.updateFace=()=>props.value={...options,seed:"Plum"}
 window.cleanup=async()=>{ctrl.destroy();react.unmount();vue.unmount();await unmount(svelte);document.querySelector("dots-avatar").remove()}
 `,
  );
  await build({
    configFile: false,
    logLevel: "error",
    build: {
      lib: {
        entry: join(tmp, "main.js"),
        formats: ["iife"],
        name: "test",
        fileName: () => "app.js",
      },
      outDir: join(tmp, "build"),
    },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
  });
  const browser = await chromium.launch(
    process.platform === "darwin" ? { channel: "chrome" } : {},
  );
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.setContent(
      '<div id="core"></div><div id="alive"></div><div id="vue"></div><div id="react"></div><div id="svelte"></div><dots-avatar version="4"></dots-avatar>',
    );
    await page.addScriptTag({
      content: await readFile(join(tmp, "build/app.js"), "utf8"),
    });
    assert.deepEqual(errors, []);
    await page.waitForFunction(
      () =>
        document.querySelectorAll("svg").length === 5 &&
        document.querySelector("dots-avatar").controller,
      undefined,
      { timeout: 5000 },
    );
    assert.equal(await page.evaluate(() => window.readyCount), 1);
    await page.evaluate(() => {
      window.first = document.querySelector("#vue svg");
      window.updateFace();
    });
    await page.waitForFunction(
      () =>
        window.first !== document.querySelector("#vue svg") &&
        document.querySelector("#vue svg"),
      undefined,
      { timeout: 5000 },
    );
    await page.evaluate(() => window.cleanup());
    assert.equal(await page.locator("svg").count(), 1);
    assert.deepEqual(errors, []);
    console.log(
      "Six installed archives passed type, mount, Vue update and cleanup checks",
    );
  } finally {
    await browser.close();
  }
} finally {
  await rm(tmp, { recursive: true, force: true });
}
