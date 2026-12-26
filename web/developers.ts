import "./developers.css";
import { createAvatar, type AvatarController } from "../src/alive.js";
import type { Collection } from "../src/index.js";
const el = (id: string) => document.getElementById(id)!;
const seed = el("seed") as HTMLInputElement;
const collection = el("collection") as HTMLSelectElement;
let avatar: AvatarController;
let format = "HTML";
const code = document.querySelector("code")!;
const sdk = '<script defer src="https://avatar.dots.to/sdk.js"></script>';
function render() {
  const name = collection.value as Collection;
  const options = {
    seed: seed.value,
    collection: name,
    version: name === "humans" ? (4 as const) : (3 as const),
    size: 256,
    shape: "rounded" as const,
  };
  const json = JSON.stringify(options, null, 2)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");
  const attr = json.replaceAll("'", "&#39;");
  const examples: Record<string, string> = {
    HTML: `<dots-avatar config='${attr}'></dots-avatar>\n${sdk}`,
    JS: `// Load sdk.js first and provide <div id="face"></div>\nconst face = DotsAvatar.createAvatar(\n  document.querySelector('#face'),\n  ${json}\n)\nface.celebrate()`,
    React: `import { AliveAvatar } from '@avatardots/react'\n\nexport default function Face() {\n  return <AliveAvatar {...${json}} />\n}`,
    Vue: `<script setup>\nimport { AliveAvatar } from '@avatardots/vue'\nconst options = ${json}\n</script>\n<template><AliveAvatar :options="options" /></template>`,
    Svelte: `<script>\nimport { avatar } from '@avatardots/svelte'\nconst options = ${json}\n</script>\n<span use:avatar={options}></span>`,
    Node: `import { generateAvatar } from '@avatardots/core'\nconst svg = generateAvatar(${json})`,
  };
  code.textContent = examples[format];
  const query = new URLSearchParams(
    Object.entries(options).map(([k, v]) => [k, String(v)]),
  );
  el("raw").setAttribute("href", "/api/avatar.svg?" + query);
  el("images").replaceChildren(
    ...["svg", "png", "jpg"].map((type) => {
      const a = document.createElement("a");
      a.href = "/api/avatar." + type + "?" + query;
      a.target = "_blank";
      a.textContent = type.toUpperCase() + " ↗";
      return a;
    }),
  );
  el("result").textContent = "";
  el("feedback").textContent = matchMedia("(prefers-reduced-motion: reduce)")
    .matches
    ? "Reduced motion is enabled."
    : "";
  avatar?.destroy();
  avatar = createAvatar(el("portrait"), options);
  for (const b of document.querySelectorAll("#formats button"))
    b.setAttribute("aria-pressed", String(b.textContent === format));
}
for (const label of ["HTML", "JS", "React", "Vue", "Svelte", "Node"]) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = () => {
    format = label;
    render();
  };
  el("formats").append(b);
}
seed.oninput = collection.onchange = render;
el("watch").onclick = () => {
  avatar.lookAt("#watch");
  el("feedback").textContent = 'face.lookAt("#watch")';
};
el("listen").onclick = () => {
  avatar.center();
  avatar.setMood("listening", { transition: 450 });
  el("feedback").textContent = 'face.setMood("listening", { transition: 450 })';
};
el("celebrate").onclick = () => {
  avatar.center();
  avatar.celebrate();
  el("feedback").textContent = "face.celebrate()";
};
el("reset").onclick = render;
el("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(code.textContent!);
    el("result").textContent = "Copied";
  } catch {
    window.getSelection()?.selectAllChildren(code);
    el("result").textContent = "Code selected. Copy with Ctrl+C or ⌘C.";
  }
};
el("speech").textContent =
  `<dots-avatar id="speaker" seed="Blue" version="4"></dots-avatar>
<audio id="clip" src="/hello.mp3"></audio>
<button id="play" disabled>Play</button>
${sdk}
<script type="module">
  await customElements.whenDefined("dots-avatar")
  const face = document.querySelector("#speaker")
  const clip = document.querySelector("#clip")
  const play = document.querySelector("#play")
  await face.speak(clip)
  play.disabled = false
  play.onclick = () => clip.play()
</script>`;
render();
