import { generateLoop } from "../src/loop.js";
import {
  createAvatar,
  personalities,
  type Personality,
  type AvatarController,
} from "../src/alive.js";
import { alivePanel } from "./alive.js";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/space-grotesk/index.css";
import "./style.css";
import {
  createElement,
  Smile,
  PawPrint,
  Activity,
  Scissors,
  Shirt,
  Sun,
  Glasses,
  Undo2,
  Redo2,
  Dices,
  Shuffle,
  Lock,
  LockOpen,
  Download,
  Link2,
  Hash,
  Pause,
  Play,
  Circle,
  Square,
  SquareRoundCorner,
  Copy,
  Check,
  Plus,
  X,
  RefreshCw,
  SlidersHorizontal,
  RotateCcw,
  Palette,
  ChevronDown,
  Image,
  ArrowRight,
} from "lucide";
import {
  generateAvatar as svg,
  resolve,
  parse,
  serialize,
  catalog,
  palettes,
  colors,
  styles,
  classicStyle,
  shapes,
  openMouth,
  closedEyes,
  type Resolved as Config,
  type Options,
  type Selection,
  type FeatureKey as Part,
  type Collection,
  collections,
  traits,
  choices,
  companionStyles,
  companionPalette,
  speciesColor,
  isCompanion,
  type Color,
} from "../src/index.js";
const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const icon = (name: typeof Smile) =>
  createElement(name, {
    width: 19,
    height: 19,
    "stroke-width": 1.9,
    "aria-hidden": "true",
  }).outerHTML;
const btn = (a: string, label: string, img: typeof Smile, on = false) =>
  `<button data-a="${a}" ${a.startsWith("shape:") ? `aria-pressed="${on}"` : ""} aria-label="${label}" title="${label}" class="icon ${on ? "on" : ""}">${icon(img)}</button>`;
const dialog = $<HTMLDialogElement>("dialog");
const humanCategories: Record<string, [typeof Smile, Part[]]> = {
  Face: [
    Smile,
    [
      "face",
      "eyes",
      "brows",
      "nose",
      "mouth",
      "ears",
      "marks",
      "pupils",
      "teeth",
      "neck",
    ],
  ],
  Hair: [Scissors, ["hair", "beard"]],
  Style: [Glasses, ["glasses", "hat", "jewelry", "extra"]],
  Outfit: [Shirt, ["shirt"]],
  Backdrop: [Image, ["background", "pattern", "foreground"]],
  Alive: [Activity, []],
};
type Groups = typeof humanCategories;
const groups: Record<Collection, Groups> = {
  humans: humanCategories,
  critters: {
    Animal: [PawPrint, ["species", "ears", "fur", "tail", "whiskers", "snout"]],
    Face: [Smile, ["eyes", "mouth", "cheeks"]],
    Outfit: [Shirt, ["accessory"]],
  },
  bots: {
    Body: [SquareRoundCorner, ["body", "antenna", "side", "insignia"]],
    Screen: [Smile, ["panel", "eyes", "mouth", "cheeks"]],
  },
  blobs: {
    Body: [SquareRoundCorner, ["body", "arms", "feet", "finish"]],
    Face: [Smile, ["eyes", "mouth", "cheeks"]],
    Style: [Glasses, ["accessory"]],
  },
};
for (const name of ["critters", "bots", "blobs"] as const)
  Object.assign(groups[name], {
    Backdrop: humanCategories.Backdrop,
    Alive: humanCategories.Alive,
  });
let categories = humanCategories;
const names: Partial<Record<Part, string>> = {
  body: "Silhouette",
  side: "Side panels",
  insignia: "Badge",
  face: "Face shape",
  hair: "Hairstyle",
  beard: "Facial hair",
  hat: "Headwear",
  brows: "Eyebrows",
  shirt: "Clothing",
  extra: "Accessories",
  marks: "Details",
  neck: "Neck",
  pupils: "Iris",
};
const title = (s: string) =>
  s[0].toUpperCase() + s.slice(1).replaceAll("-", " ");
const label = (p: Part) => names[p] ?? title(p);
const tones: Partial<Record<Part, Color>> = {
  species: "skin",
  body: "skin",
  fur: "skin",
  face: "skin",
  neck: "skin",
  hair: "hair",
  beard: "hair",
  eyes: "iris",
  pupils: "iris",
  background: "background",
  shirt: "shirt",
  glasses: "ink",
  hat: "accent",
  extra: "accent",
};
const initial = resolve({
  version: 4,
  seed: "Pepper",
  style: "ink",
  shape: "rounded",
  colors: {
    ink: "201b25",
    hair: "241d2a",
    background: "f4f4f2",
    shirt: "6c50ee",
    skin: "ffc192",
    iris: "171717",
  },
  features: {
    hair: "curly-short",
    beard: "none",
    eyes: "open",
    brows: "classic",
    nose: "curve",
    mouth: "smile",
    teeth: "band",
    glasses: "round",
    foreground: "none",
    pupils: "shine",
    background: "solid",
    pattern: "none",
    marks: "freckles",
    face: "oval",
    ears: "button",
    hat: "none",
    shirt: "hoodie",
    extra: "none",
    jewelry: "hoop",
  },
});
let state: Config = initial,
  animated = true,
  cat = "Face",
  part: Part = "face",
  tone: Color = "skin",
  page = 0;
type Snapshot = ReturnType<typeof snapshot>;
const past: Snapshot[] = [],
  future: Snapshot[] = [];
const lockSets = new Map(
  collections.map((key) => [
    key,
    { parts: new Set<Part>(), colors: new Set<Color>() },
  ]),
);
let locks = lockSets.get("humans")!.parts,
  colorLocks = lockSets.get("humans")!.colors;
const current = () => state.collection ?? "humans";
let looks = new Map<Collection, Config>();
const pool = (): string[] => {
  const map: Partial<Record<Part, string[]>> = isCompanion(state)
    ? {
        ...choices(state.collection),
        background: catalog.background,
        foreground: catalog.foreground,
        pattern: catalog.pattern,
      }
    : catalog;
  return map[part]!;
};
const selection = (config: Config): Selection => config.features;
function compatibleStyle(style: Config["style"]) {
  return companionStyles.some((s) => s === style) ? style : "pop";
}
function selectCollection(key: Collection) {
  if (key === current()) return;
  const saved = looks.get(key);
  const { seed, shape, colors, features, offset } = state;
  const next =
    saved?.seed === seed
      ? saved
      : resolve({
          collection: key,
          seed,
          version: saved?.version ?? (key === "humans" ? 4 : 3),
          // Introduce each collection in color from the untouched Pepper example.
          style:
            saved?.style ??
            (state === initial ? "pop" : compatibleStyle(state.style)),
          shape,
          offset,
          colors: {
            accent: colors.accent,
            background: colors.background,
            ink: colors.ink,
          },
          features: {
            background: features.background,
            pattern: features.pattern,
            foreground: features.foreground,
          },
        });
  if (saved && saved !== next) preserveLocks(next, saved);
  commit(next);
}
let timer = 0;
function notify(s: string) {
  $("#status").textContent = s;
  clearTimeout(timer);
  timer = window.setTimeout(() => ($("#status").textContent = ""), 2800);
}
let player: AvatarController | undefined;
function toggleMotion() {
  animated = !animated;
  render();
}
function showEmbed(portrait = state, size = 160) {
  modal(
    "Embed avatar",
    '<p>Paste this HTML into your site. Include the script once per page.</p><pre tabindex="0"></pre><button data-a="copycode">' +
      icon(Copy) +
      'Copy embed</button><small>Use the element’s controller to trigger motions from JavaScript. <a href="https://github.com/avatardots/avatar.dots.to/blob/main/docs/alive.md" target="_blank">SDK guide ↗</a></small>',
  );
  $("pre").textContent = alive.snippet(portrait, size);
}
const alive = alivePanel(
  icon,
  () => player,
  () => animated,
  toggleMotion,
  showEmbed,
  remember,
  () => state,
);
function fromHash() {
  const raw = decodeURIComponent(location.hash.slice(1));
  const parsed = parse(raw);
  alive.restore(JSON.parse(raw));
  return parsed;
}
try {
  if (location.hash) state = fromHash();
} catch {
  notify("Could not open this avatar. Showing Pepper.");
}
window.addEventListener("hashchange", () => {
  try {
    const previous = snapshot();
    const next = location.hash ? fromHash() : initial;
    if (!location.hash) alive.restore({});
    dialog.close();
    discardDraft();
    commit(next, previous);
  } catch {
    notify("Could not open this avatar. Check the link.");
  }
});
const url = () =>
  location.origin +
  location.pathname +
  "#" +
  encodeURIComponent(JSON.stringify({ ...state, ...alive.config }));
const seed = () => Math.random().toString(36).slice(2, 10);
function snapshot(reset = false) {
  // Locks are editing preferences. Only a reset modifies them through history.
  return {
    state,
    looks: new Map(looks),
    resetLocks: reset ? structuredClone(lockSets) : undefined,
    ...alive.config,
  };
}
function setPortrait(next: Config) {
  if (state.collection !== next.collection) looks.set(current(), state);
  state = next;
}
function restore(entry: Snapshot) {
  if (entry.resetLocks) {
    for (const [key, old] of entry.resetLocks) {
      const lock = lockSets.get(key)!;
      lock.parts.clear();
      lock.colors.clear();
      old.parts.forEach((k) => lock.parts.add(k));
      old.colors.forEach((k) => lock.colors.add(k));
    }
  }
  state = entry.state;
  looks = new Map(entry.looks);
  alive.restore(entry);
  render();
}
function remember(previous: Snapshot = snapshot()) {
  past.push(previous);
  if (past.length > 80) past.shift();
  future.length = 0;
  $<HTMLButtonElement>("[data-a=undo]").disabled = false;
  $<HTMLButtonElement>("[data-a=redo]").disabled = true;
}
function commit(next: Options, previous: Snapshot = snapshot()) {
  remember(previous);
  const resolved = next === initial ? initial : resolve(next);
  if (state.collection !== resolved.collection)
    alive.adapt(resolved.collection);
  setPortrait(resolved);
  render();
}
function randomize(s: string) {
  const next = resolve({
    seed: s,
    collection: state.collection,
    version: state.version,
    style: state.style,
    shape: state.shape,
    offset: state.offset,
  });
  preserveLocks(next, state);
  commit(next);
}
function preserveLocks(next: Config, previous: Config) {
  const { parts: locks, colors: colorLocks } = lockSets.get(
    next.collection ?? "humans",
  )!;
  for (const k of locks) selection(next)[k] = selection(previous)[k];
  if (
    isCompanion(next) &&
    next.collection === "critters" &&
    locks.has("species")
  )
    next.colors.skin = speciesColor(next.features.species!);
  for (const k of colors)
    if (colorLocks.has(k)) next.colors[k] = previous.colors[k];
  if (
    locks.has("hat") &&
    next.features.hat !== "none" &&
    next.features.extra === "headphones"
  )
    next.features.extra = "none";
  if (
    locks.has("extra") &&
    next.features.extra === "headphones" &&
    next.features.hat !== "none"
  )
    next.features.hat = "none";
  if (
    locks.has("pattern") &&
    next.features.pattern !== "none" &&
    next.features.background === "transparent"
  )
    next.features.background = "solid";
}
function change(v: string) {
  const features = { ...state.features, [part]: v };
  if (part === "teeth" && !openMouth.includes(features.mouth))
    features.mouth = "grin";
  if (part === "pupils" && closedEyes.includes(features.eyes))
    features.eyes = "open";
  if (
    part === "pattern" &&
    v !== "none" &&
    features.background === "transparent"
  )
    features.background = "solid";
  if (part === "extra" && v === "headphones") features.hat = "none";
  commit({
    ...state,
    features,
    colors:
      part === "species" && !colorLocks.has("skin")
        ? { ...state.colors, skin: speciesColor(v) }
        : state.colors,
  });
}
function choose(p: Part) {
  part = p;
  tone =
    isCompanion(state) && p === "eyes" && state.collection !== "bots"
      ? "ink"
      : (tones[p] ?? "accent");
  render();
}
const demo: Record<string, Config["style"]> = {
  gallery28: "ink",
  gallery10: "pop",
  gallery24: "sketch",
  gallery44: "soft",
  gallery34: "dots",
  gallery41: "retro",
};
function preview() {
  player?.destroy();
  player = undefined;
  const options = { ...state, id: "previewArt", size: 512 };
  if (animated)
    player = createAvatar($("#preview"), { ...options, alive: alive.settings });
  else $("#preview").innerHTML = svg(options);
  $("#preview").dataset.shape = state.shape;
  $(".tools").innerHTML =
    `<div>${btn("undo", "Undo", Undo2)}${btn("redo", "Redo", Redo2)}</div><div>${btn("motion", animated ? "Pause animation" : "Play animation", animated ? Pause : Play)}${btn("share", "Copy share link", Link2)}</div>`;
  $<HTMLButtonElement>("[data-a=undo]").disabled = !past.length;
  $<HTMLButtonElement>("[data-a=redo]").disabled = !future.length;
  // Keep a seed that is still being typed while other controls redraw the page.
  const field = document.querySelector<HTMLInputElement>("#seedbar input");
  const draft = field?.defaultValue === state.seed ? field.value : state.seed;
  $("#seedbar label").innerHTML =
    icon(Hash) +
    '<input data-a="seed" aria-label="Seed" maxlength="120"><button data-a="apply" aria-label="Apply seed">' +
    icon(ArrowRight) +
    "</button>";
  const input = $<HTMLInputElement>("#seedbar input");
  input.defaultValue = state.seed;
  input.value = draft;
}
function discardDraft() {
  const input = $<HTMLInputElement>("#seedbar input");
  input.value = input.defaultValue;
}
function thumbnail(v: string, n: number) {
  const config = resolve({
    ...state,
    shape: "square",
    features: {
      ...state.features,
      [part]: v,
      ...(part === "extra" && v === "headphones" ? { hat: "none" } : {}),
      foreground: part === "foreground" ? v : "none",
      background: part === "background" ? v : "transparent",
      pattern: part === "pattern" ? v : "none",
    },
  });
  if (isCompanion(config)) {
    if (part === "species" && !colorLocks.has("skin"))
      config.colors.skin = speciesColor(v);
    if (part === "pattern")
      config.features = { ...config.features, background: "solid", pattern: v };
    const art = svg({ ...config, id: "thumb" + n, size: 96 });
    return ["eyes", "mouth", "cheeks", "whiskers"].includes(part)
      ? art.replace(
          "0 0 240 240",
          part === "mouth" ? "76 102 88 88" : "60 61 120 120",
        )
      : art;
  }
  if (part === "pattern")
    Object.assign(config.features, { pattern: v, background: "solid" });
  if (
    [
      "face",
      "ears",
      "eyes",
      "brows",
      "mouth",
      "teeth",
      "nose",
      "pupils",
      "marks",
      "neck",
    ].includes(part)
  )
    Object.assign(config.features, {
      glasses: "none",
      hat: "none",
      extra: "none",
      beard: "none",
      hair: part === "face" ? "bald" : "crop",
    });
  if (part === "teeth") config.features.mouth = "grin";
  if (part === "pupils") config.features.eyes = "open";
  if (part === "hair") config.features.hat = "none";
  if (part === "shirt" || part === "neck") config.features.extra = "none";
  if (part === "neck") config.features.shirt = "tank";
  const crop = (
    {
      eyes: "60 79 120 90",
      brows: "60 66 120 90",
      pupils: "60 79 120 90",
      mouth: "76 125 88 66",
      nose: "76 104 88 66",
      teeth: "76 125 88 66",
      shirt: "20 127 200 150",
      face: "-4 23 248 186",
      neck: "36 115 168 126",
      glasses: "36 60 168 126",
    } as Partial<Record<Part, string>>
  )[part];
  const art = svg({ ...config, id: "thumb" + n, size: 96 });
  return crop
    ? art.replace("0 0 240 240", crop).replace('height="96"', 'height="72"')
    : art;
}
function refocus(key?: string) {
  if (!key) return;
  const find = (name: string) =>
    document.querySelector<HTMLElement>('[data-a="' + name + '"]');
  // The last step disables its button. Continue from the opposite direction.
  const target =
    find(key)?.matches(":disabled") && (key === "undo" || key === "redo")
      ? find(key === "undo" ? "redo" : "undo")
      : find(key);
  target?.focus({ preventScroll: true });
}
function render() {
  const focused =
    document.activeElement instanceof HTMLElement
      ? document.activeElement.dataset.a
      : undefined;
  const changed = categories !== groups[current()];
  const y = changed ? 0 : $(".grid")?.scrollTop || 0;
  if (changed) {
    categories = groups[current()];
    const lock = lockSets.get(current())!;
    locks = lock.parts;
    colorLocks = lock.colors;
    if (cat !== "Alive") cat = Object.keys(categories)[0];
    part = categories[Object.keys(categories)[0]][1][0];
    tone = "skin";
    inspiration();
  }
  document
    .querySelectorAll<HTMLElement>("#collections button")
    .forEach((el) =>
      el.setAttribute(
        "aria-pressed",
        String(el.dataset.a === "collection:" + current()),
      ),
    );
  $("#collections").classList.toggle("paused", !animated);
  preview();
  $("#tabs").innerHTML = Object.entries(categories)
    .map(
      ([k, [img]]) =>
        `<button data-a="cat:${k}" aria-pressed="${cat === k}">${icon(img)}${k}</button>`,
    )
    .join("");
  document
    .querySelector("main")!
    .classList.toggle("editing-alive", cat === "Alive");
  if (cat === "Alive") {
    alive.draw();
    refocus(focused);
    return;
  }
  $("#sub").innerHTML = categories[cat][1]
    .map(
      (p) =>
        `<button data-a="part:${p}" aria-pressed="${p === part}">${label(p)}${locks.has(p) ? icon(Lock) : ""}</button>`,
    )
    .join("");
  const vals = pool(),
    cur = selection(state)[part];
  const companion = isCompanion(state);
  const family = companion ? companionStyles : styles;
  const colorName = (k: Color) =>
    companion && k === "skin"
      ? current() === "critters"
        ? "Fur color"
        : "Body color"
      : companion && k === "iris"
        ? "Display color"
        : k === "skin"
          ? "Skin tone"
          : title(k) + " color";
  const activeColors = colors.filter((k) =>
    companion
      ? k === "background" ||
        (k === "iris" &&
          ((current() === "bots" && selection(state).panel !== "light") ||
            ["wide", "spark"].includes(state.features.eyes))) ||
        (state.style !== "ink" && ["skin", "ink", "accent"].includes(k))
      : state.style === "ink"
        ? k === "background" || k === "iris"
        : state.style !== "dots" || k !== "iris",
  );
  if (!activeColors.includes(tone)) tone = activeColors[0];
  const swatches =
    companion && tone in companionPalette
      ? companionPalette[tone as keyof typeof companionPalette]
      : palettes[tone];
  const note =
    companion && state.style === "ink"
      ? "Ink fixes the outlines and base coat. Choose Pop to edit the full palette."
      : state.style === "pixel"
        ? "Pixel uses stepped contours and simplified eyes and noses."
        : state.style === "ink"
          ? "Ink fixes the drawing colors. You can change the background and irises."
          : state.style === "dots"
            ? "Dots simplifies eyes and uses a fixed nose and pupils. Switch to Pop for finer details."
            : "";
  $("#editor").innerHTML = `
${note ? `<small class="style-note">${note}</small>` : ""}
<div class="between"><h2>${label(part)}</h2><div class="row">${btn("reroll", "Randomize " + label(part), Dices)}${btn("lock", locks.has(part) ? "Unlock feature" : "Lock feature", locks.has(part) ? Lock : LockOpen, locks.has(part))}</div></div>
<div class="grid">${vals.map((v, n) => `<button data-a="set:${v}" title="${title(v)}" aria-label="${title(v)}" aria-pressed="${cur === v}">${thumbnail(v, n)}${cur === v ? "<i>" + icon(Check) + "</i>" : ""}</button>`).join("")}</div>
<div class="between colors"><select data-a="palette" aria-label="Palette">${activeColors.map((k) => `<option value="${k}" ${tone === k ? "selected" : ""}>${colorName(k)}</option>`).join("")}</select>${btn("lockColor", colorLocks.has(tone) ? "Unlock color" : "Lock color", colorLocks.has(tone) ? Lock : LockOpen, colorLocks.has(tone))}</div>
<div class="swatches">${swatches.map((v) => `<button data-a="color:${v}" aria-label="${tone} #${v}" aria-pressed="${state.colors[tone] === v}" style="background:#${v}"></button>`).join("")}<label title="Custom color">${icon(Plus)}<input data-a="custom" type="color" aria-label="Custom color" value="#${state.colors[tone]}"></label></div>
<div class="between settings"><div class="row editions"><select data-a="family" aria-label="Illustration style" id="family">${family.map((s) => `<option ${state.style === s ? "selected" : ""} value="${s}">${title(s)} style</option>`).join("")}</select>${!companion ? `<select data-a="artVersion" aria-label="Drawing version">${(classicStyle(state.style) ? [1, 2, 3, 4] : [3, 4]).map((v) => `<option value="${v}" ${v === state.version ? "selected" : ""}>Art ${v}</option>`).join("")}</select>` : ""}</div>
<div class="row">${btn("position", "Adjust face position", SlidersHorizontal)}${shapes.map((k, n) => btn("shape:" + k, title(k) + " crop", [Square, Circle, SquareRoundCorner][n], state.shape === k)).join("")}</div></div>`;
  $(".grid").scrollTop = y;
  refocus(focused);
}

function modal(heading: string, body: string) {
  dialog.innerHTML = `<div class="between"><h2 id="heading">${heading}</h2>${btn("close", "Close", X)}</div>${body}`;
  if (!dialog.open) {
    dialog.showModal();
    return;
  }
  // Replacing the content removes the control that was focused.
  dialog
    .querySelector<HTMLElement>('[data-a="close"]')
    ?.focus({ preventScroll: true });
}
let filter: {
  collection: Collection;
  style: Config["style"];
  species: string;
  personality: Personality;
  version: Config["version"];
};
let example: AvatarController | undefined;
function galleryConfig(seed: string) {
  const { collection, style, version, species } = filter;
  return resolve({
    collection,
    seed,
    style,
    version,
    species: species || undefined,
  });
}
function gallery() {
  example?.destroy();
  const { collection, style, species, personality } = filter;
  const field = (
    key: string,
    name: string,
    values: readonly string[],
    value: string,
  ) =>
    `<label>${name}<select data-filter="${key}">${values.map((v) => `<option value="${v}" ${value === v ? "selected" : ""}>${v ? title(v) : "All animals"}</option>`).join("")}</select></label>`;
  modal(
    "Gallery",
    `<div class="filters">${field("collection", "Collection", collections, collection)}${field("style", "Style", collection === "humans" ? styles : companionStyles, style)}${collection === "critters" ? field("species", "Species", ["", ...traits.critters.species], species) : ""}${field("personality", "Personality", Object.keys(personalities), personality)}</div>
 <div class="gallery">${Array.from({ length: 16 }, (_, n) => {
   const seed = "gallery" + (page * 16 + n);
   return `<button data-a="pick:${seed}" aria-label="Edit avatar ${n + 1}">${svg({ ...galleryConfig(seed), id: "g" + n })}</button>`;
 }).join(
   "",
 )}</div><div class="between"><button data-a="next" class="dark">More portraits</button><button data-a="zip">Download 16 SVGs</button></div>`,
  );
}
dialog.addEventListener("close", () => {
  example?.destroy();
  example = undefined;
});
function animateExample(event: Event) {
  const button = (event.target as Element).closest<HTMLElement>(
    ".gallery button",
  );
  if (!button || !animated || button.contains(example?.svg ?? null)) return;
  const prev = example?.svg.parentElement;
  example?.destroy();
  if (prev)
    prev.innerHTML = svg({
      ...galleryConfig(prev.dataset.a!.split(":")[1]),
      id: "g" + Array.from(prev.parentElement!.children).indexOf(prev),
    });
  example = createAvatar(button, {
    ...galleryConfig(button.dataset.a!.split(":")[1]),
    alive: { personality: filter.personality },
  });
  example.play(exampleMotion(filter.personality));
}
function exampleMotion(personality: Personality) {
  return (
    personalities[personality].find((x) => x !== "blink" && x !== "breathe") ??
    "blink"
  );
}
dialog.addEventListener("pointerover", animateExample);
dialog.addEventListener("focusin", animateExample);
dialog.addEventListener("change", (e) => {
  const field = e.target as HTMLSelectElement,
    key = field.dataset.filter;
  if (!key) return;
  filter = { ...filter, [key]: field.value };
  if (key === "collection") {
    filter.species = "";
    filter.style = compatibleStyle(filter.style);
  }
  filter.version =
    filter.collection === "humans" &&
    (state.version >= 3 || classicStyle(filter.style))
      ? state.version
      : 3;
  // Keep the same 16 seeds while comparing collections and behaviors.
  gallery();
  dialog.querySelector<HTMLElement>('[data-filter="' + key + '"]')?.focus();
});
function exporting() {
  modal(
    "Download avatar",
    `<div id="output"></div><div class="between"><label>Size <select id="size">${[64, 128, 256, 512, 1024, 2048].map((n) => `<option ${n === 512 ? "selected" : ""} value="${n}">${n} px</option>`).join("")}</select></label><label><input id="clear" type="checkbox" ${state.features.background === "transparent" ? "checked" : ""}> Transparent</label></div><div class="row formats"><button class="purple" data-a="save:svg">SVG</button><button class="dark" data-a="save:png">PNG</button><button class="dark" data-a="save:jpg">JPG</button><button data-a="save:json">JSON</button></div><button data-a="markup">${icon(Copy)}Copy SVG</button><small>SVG, PNG and JPG are still portraits. JPG uses white behind transparent areas.</small><div class="between live-exports"><button data-a="save:loop">Looping SVG</button><button data-a="exportEmbed">Interactive embed</button></div><small>Looping SVG blinks and breathes. The embed includes your Alive settings.</small>`,
  );
  output();
}
function settings() {
  return {
    ...state,
    size: Number($<HTMLSelectElement>("#size").value),
    animated: false,
    background: $<HTMLInputElement>("#clear").checked
      ? "transparent"
      : state.features.background === "transparent"
        ? state.colors.background
        : undefined,
  };
}
function output() {
  $("#output").innerHTML = svg({ ...settings(), id: "exportArt" });
}
async function save(kind: string) {
  const o = settings(),
    jpg = kind === "jpg",
    raster = kind === "png" || jpg;
  let blob =
    kind === "json"
      ? new Blob([serialize(o)], { type: "application/json" })
      : new Blob([kind === "loop" ? generateLoop(o) : svg(o)], {
          type: "image/svg+xml",
        });
  if (raster) {
    const img = document.createElement("img");
    img.src = URL.createObjectURL(blob);
    try {
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = o.size;
      const ctx = canvas.getContext("2d")!;
      if (jpg) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, o.size, o.size);
      }
      ctx.drawImage(img, 0, 0);
      blob = await new Promise<Blob>((ok, no) =>
        canvas.toBlob(
          (b) => (b ? ok(b) : no()),
          jpg ? "image/jpeg" : "image/png",
          0.94,
        ),
      );
    } finally {
      URL.revokeObjectURL(img.src);
    }
  }
  download(blob, kind === "loop" ? "animated.svg" : kind);
}
function download(blob: Blob, kind: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "dots-avatar." + kind;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function toggle<K>(set: Set<K>, k: K) {
  if (set.has(k)) set.delete(k);
  else set.add(k);
  render();
}
async function copy(s: string) {
  try {
    await navigator.clipboard.writeText(s);
    if (dialog.open) dialog.close();
    notify("Copied to clipboard");
  } catch {
    modal("Copy manually", "<textarea readonly></textarea>");
    const field = $<HTMLTextAreaElement>("textarea");
    field.value = s;
    field.focus();
    field.select();
  }
}
document.addEventListener("click", async (event) => {
  const target = (event.target as Element).closest<HTMLElement>("[data-a]");
  if (!target) return;
  const [a, v] = target.dataset.a!.split(":");
  switch (a) {
    case "close":
    case "studio":
      dialog.close();
      break;
    case "zip": {
      const { zipSync, strToU8 } = await import("fflate");
      const files = Object.fromEntries(
        Array.from({ length: 16 }, (_, n) => {
          const seed = "gallery" + (page * 16 + n);
          return [
            seed + ".svg",
            strToU8(
              svg({
                ...galleryConfig(seed),
                size: 512,
              }),
            ),
          ];
        }),
      );
      download(
        new Blob([new Uint8Array(zipSync(files))], { type: "application/zip" }),
        "zip",
      );
      break;
    }
    case "gallery":
      filter = {
        collection: current(),
        style: state.style,
        version: state.version,
        species: "",
        personality: alive.settings.personality,
      };
      page = 0;
      gallery();
      break;
    case "next":
      page++;
      gallery();
      dialog
        .querySelector<HTMLElement>('[data-a="next"]')
        ?.focus({ preventScroll: true });
      break;
    case "exportEmbed": {
      const options = settings();
      showEmbed(resolve(options), options.size);
      break;
    }
    case "embed":
      showEmbed();
      break;
    case "developers":
      modal(
        "Developers",
        '<button data-a="embed">Copy interactive HTML embed ↗</button><p>Recreate this portrait with the TypeScript library.</p><pre tabindex="0"></pre><button data-a="copycode">' +
          icon(Copy) +
          'Copy example</button><p><a href="/developers.html" target="_blank">Developer playground ↗</a></p><p><a href="/api/avatar.svg?config=' +
          encodeURIComponent(serialize(state)) +
          '" target="_blank">Open SVG endpoint ↗</a></p><a href="https://github.com/avatardots/avatar.dots.to#readme" target="_blank">Read documentation ↗</a>',
      );
      $("pre").textContent =
        "import { generateAvatar } from 'avatar-dots-to'\n\nconst svg = generateAvatar(" +
        JSON.stringify(state, null, 2) +
        ")";
      break;
    case "copycode":
      await copy($("pre").textContent!);
      break;
    case "collection":
      selectCollection(v as Collection);
      break;
    case "cat":
      cat = v;
      if (v === "Alive") {
        render();
        break;
      }
      choose(categories[v][1][0]);
      $(".grid").scrollTop = 0;
      break;
    case "part":
      choose(v as Part);
      $(".grid").scrollTop = 0;
      break;
    case "set":
      change(v);
      break;
    case "color":
      commit({ ...state, colors: { ...state.colors, [tone]: v } });
      break;
    case "lock":
      toggle(locks, part);
      break;
    case "lockColor":
      toggle(colorLocks, tone);
      break;
    case "reroll": {
      const available = pool().filter((k) => k !== selection(state)[part]);
      change(available[Math.floor(Math.random() * available.length)]);
      break;
    }
    case "shuffle":
      randomize(seed());
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches && animated)
        $("#preview").animate(
          [{ transform: "scale(.96)" }, { transform: "none" }],
          { duration: 245 },
        );
      break;

    case "apply":
      randomize($<HTMLInputElement>("#seedbar input").value);
      break;
    case "demo":
      discardDraft();
      commit(
        resolve({
          collection: current(),
          version: state.collection ? 3 : 4,
          seed: v,
          shape: state.shape,
          style: state.collection ? "pop" : demo[v],
        }),
      );
      break;
    case "pick": {
      discardDraft();
      dialog.close();
      const previous = snapshot();
      if (filter.personality !== alive.settings.personality)
        alive.restore({
          ...alive.config,
          alive: {
            ...alive.settings,
            personality: filter.personality,
            motions: undefined,
          },
        });
      commit({ ...galleryConfig(v), shape: state.shape }, previous);
      break;
    }
    case "reset":
      discardDraft();
      // A shared link would otherwise bring its portrait back on reload.
      history.replaceState(null, "", location.pathname + location.search);
      remember(snapshot(true));
      looks.clear();
      for (const lock of lockSets.values()) {
        lock.parts.clear();
        lock.colors.clear();
      }
      alive.restore({});
      state = initial;
      render();
      break;
    case "undo":
      if (past.length) {
        future.push(snapshot(!!past.at(-1)?.resetLocks));
        restore(past.pop()!);
      }
      break;
    case "redo":
      if (future.length) {
        past.push(snapshot(!!future.at(-1)?.resetLocks));
        restore(future.pop()!);
      }
      break;
    case "motion":
      toggleMotion();
      break;
    case "position":
      modal(
        "Face position",
        `<label>Vertical offset <input type="range" min="-5" max="5" value="${state.offset}"></label><div id="sample"></div><button class="dark" data-a="adjust">Apply</button>`,
      );
      adjust();
      break;
    case "adjust": {
      const offset = Number($<HTMLInputElement>("[type=range]").value);
      // Return focus to the button that opened the dialog before redrawing it.
      dialog.close();
      commit({ ...state, offset });
      break;
    }
    case "shape":
      commit({ ...state, shape: v as Config["shape"] });
      break;
    case "export":
      exporting();
      break;
    case "save":
      try {
        await save(v);
      } catch {
        notify("Download failed. Please try again.");
      }
      break;
    case "share":
      await copy(url());
      break;
    case "markup":
      await copy(svg(settings()));
      break;
  }
});
function adjust() {
  $("#sample").innerHTML = svg({
    ...state,
    id: "sampleArt",
    offset: Number($<HTMLInputElement>("[type=range]").value),
  });
}
document.addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement;
  if (el.type === "range" && dialog.contains(el)) adjust();
});
document.addEventListener("change", (e) => {
  const el = e.target as HTMLInputElement;
  if (el.type === "color")
    commit({
      ...state,
      colors: { ...state.colors, [tone]: el.value.slice(1) },
    });
  if (el.dataset.a === "artVersion")
    commit({ ...state, version: Number(el.value) as Config["version"] });
  if (el.id === "family")
    commit({
      ...state,
      version: state.version >= 3 || classicStyle(el.value) ? state.version : 3,
      style: el.value as Config["style"],
    });
  if (el.getAttribute("aria-label") === "Palette") {
    tone = el.value as Color;
    render();
  }
  if (el.id === "clear" || el.id === "size") output();
});
$("#seedbar").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.target as Element).matches("input"))
    randomize((e.target as HTMLInputElement).value);
});
$('[data-a="export"]').insertAdjacentHTML("afterbegin", icon(Download));
$('[data-a="shuffle"]').insertAdjacentHTML("afterbegin", icon(Shuffle));
$("[data-a=reset]").insertAdjacentHTML("afterbegin", icon(RotateCcw));
function inspiration() {
  $("#inspire").innerHTML =
    `<div class="between"><h2>Try a look</h2><button data-a="gallery">View gallery ${icon(ArrowRight)}</button></div><div class="looks">${Object.keys(
      demo,
    )
      .map(
        (s, n) =>
          `<button data-a="demo:${s}" aria-label="Try portrait ${n + 1}">${svg({ version: state.collection ? 3 : 4, seed: s, collection: state.collection, style: state.collection ? "pop" : demo[s], id: "demo" + n })}</button>`,
      )
      .join("")}</div>`;
}
$("#collections").innerHTML = collections
  .map(
    (key, i) =>
      `<button data-a="collection:${key}" aria-label="${title(key)}">${generateLoop({ collection: key, id: "range" + i, version: key === "humans" ? 4 : 3, seed: ["gallery10", "Look0", "Look0", "Look3"][i], features: { background: "transparent", foreground: "none", ...(i === 1 ? { species: "fox" } : i === 2 ? { body: "rounded-square" } : i === 3 ? { body: "star", accessory: "none", eyes: "oval" } : {}) }, size: 54 })}<span>${title(key)}</span></button>`,
  )
  .join("");
inspiration();
render();
