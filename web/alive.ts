import {
  Eye,
  EyeClosed,
  ScanEye,
  Smile,
  Laugh,
  Moon,
  Frown,
  ChevronsDown,
  MoveHorizontal,
  MoveDiagonal,
  ArrowUpFromLine,
  PartyPopper,
  Bed,
  Wind,
  Sparkles,
  Play,
  Code,
  Plus,
  X,
  CirclePause,
  View,
} from "lucide";
import {
  behavior,
  motions,
  personalities,
  moods,
  type Behavior,
  type Motion,
  type AvatarController,
} from "../src/alive.js";
import type { Config } from "../src/index.js";

type Icon = typeof Eye;
const symbols: Record<Motion, Icon> = {
  blink: Eye,
  "double-blink": View,
  wink: EyeClosed,
  "look-around": ScanEye,
  smile: Smile,
  laugh: Laugh,
  yawn: Moon,
  frown: Frown,
  nod: ChevronsDown,
  shake: MoveHorizontal,
  tilt: MoveDiagonal,
  "raise-brows": ArrowUpFromLine,
  surprise: Sparkles,
  celebrate: PartyPopper,
  sleep: Bed,
  breathe: Wind,
};
const title = (s: string) =>
  s[0].toUpperCase() + s.slice(1).replaceAll("-", " ");
const select = (key: string, name: string, items: string[], value: string) =>
  `<label>${name}<select data-setting="${key}">${items.map((item) => `<option value="${item}" ${value === item ? "selected" : ""}>${title(item)}</option>`).join("")}</select></label>`;
const tabs = ["Playground", "Autopilot", "Reactions", "Sequence"];
const media = matchMedia("(prefers-reduced-motion: reduce)");
export function alivePanel(
  icon: (i: Icon) => string,
  player: () => AvatarController | undefined,
  enabled: () => boolean,
  toggle: () => void,
  embed: () => void,
  remember: () => void,
) {
  let prefs = behavior(),
    tab = tabs[0],
    queue: Motion[] = [],
    selected: Motion = "smile";
  const editor = document.querySelector<HTMLElement>("#editor")!;
  const sub = document.querySelector<HTMLElement>("#sub")!;
  const panel = document.querySelector<HTMLElement>(".panel")!;
  function draw() {
    const focused = (document.activeElement as HTMLElement)?.dataset;
    const setting = focused?.setting,
      action = focused?.alive;
    const disabled = media.matches || !enabled();
    const range = (
      key: "speed" | "frequency" | "intensity",
      label: string,
      min: number,
      max: number,
      step: number,
    ) =>
      `<label class="meter">${label}<input type="range" min="${min}" max="${max}" step="${step}" value="${prefs[key]}" data-setting="${key}"><output>${display(key, prefs[key])}</output></label>`;
    sub.innerHTML = tabs
      .map(
        (t) =>
          `<button data-alive="tab:${t}" aria-pressed="${t === tab}">${t}</button>`,
      )
      .join("");
    const reactionChoices = ["none", ...motions];
    const pages = [
      `<div class="alive-pair">${select("personality", "Personality", Object.keys(personalities), prefs.personality)}${select("mood", "Mood", [...moods], prefs.mood)}</div>
       <h3>Try a motion</h3>
       <div class="moves">${motions.map((m) => `<button data-alive="play:${m}" ${disabled ? "disabled" : ""}>${icon(symbols[m])}${title(m)}</button>`).join("")}</div>`,
      `<h2>Automatic motions</h2><p>Choose what happens between interactions.</p>
      <div class="auto-list">${motions.map((m) => `<button data-alive="auto:${m}" aria-pressed="${prefs.motions.includes(m)}">${title(m)}</button>`).join("")}</div>
      ${range("frequency", "Frequency", 0.25, 3, 0.25)}${range("speed", "Speed", 0.5, 2, 0.1)}${range("intensity", "Intensity", 0, 1, 0.05)}`,
      `<h2>Reactions</h2><p>Try these triggers on the portrait. They also work in the embed.</p>
       <div class="alive-pair">${select("hover", "On hover", reactionChoices, prefs.hover)}${select("click", "On click", reactionChoices, prefs.click)}
       ${select("idle", "After inactivity", reactionChoices, prefs.idle)}
       ${select("idleSeconds", "Seconds", ["5", "15", "30", "45", "60", "120"], String(prefs.idleSeconds))}</div>
       <label class="track"><input type="checkbox" data-setting="followCursor" ${prefs.followCursor ? "checked" : ""}>Follow the pointer</label>
       <p>Pointer tracking takes priority over automatic gaze.</p>`,
      `<h2>Sequence</h2><p>Play up to eight motions in order. The embed runs this sequence once when it loads.</p>
      <div class="seq">${select("add", "Next motion", motions, selected)}<button data-alive="append" ${queue.length >= 8 ? "disabled" : ""}>${icon(Plus)}Add</button></div>
      <div class="steps">${queue.map((m, i) => `<button data-alive="remove:${i}" aria-label="Remove step ${i + 1}, ${title(m)}">${i + 1}. ${title(m)} ${icon(X)}</button>`).join("")}</div>
      <button class="dark" data-alive="run" ${!queue.length || disabled ? "disabled" : ""}>${icon(Play)}Play sequence</button>`,
    ];
    editor.innerHTML = `<div class="alive-panel">
      ${disabled ? `<div class="motion-note">${media.matches ? "Reduced motion is on. The preview stays still." : "Motion paused. Press Play to preview."}</div>` : ""}
      <div class="alive-body">${pages[tabs.indexOf(tab)]}</div>
      <div class="between settings"><button data-alive="toggle">${icon(enabled() ? CirclePause : Play)}${enabled() ? "Pause" : "Play"}</button>
      <button class="purple" data-alive="embed">${icon(Code)}Embed avatar</button></div></div>`;
    if (setting || action)
      panel
        .querySelector<HTMLElement>(
          setting ? `[data-setting="${setting}"]` : `[data-alive="${action}"]`,
        )
        ?.focus({ preventScroll: true });
  }
  function display(key: string, n: number) {
    return key === "intensity" ? Math.round(n * 100) + "%" : n + "×";
  }
  function update(patch: Partial<Behavior>) {
    prefs = behavior({
      ...prefs,
      ...patch,
      motions: patch.motions ?? (patch.personality ? undefined : prefs.motions),
    });
    player()?.configure(prefs);
  }
  panel.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLElement>(
      "[data-alive]",
    );
    if (!button) return;
    const [key, value] = button.dataset.alive!.split(":");
    const motion = value as Motion;
    switch (key) {
      case "play":
        player()?.play(motion);
        return;
      case "tab":
        tab = value;
        break;
      case "auto":
        remember();
        update({
          personality: "custom",
          motions: prefs.motions.includes(motion)
            ? prefs.motions.filter((m) => m !== motion)
            : [...prefs.motions, motion],
        });
        break;
      case "append":
        if (queue.length < 8) {
          remember();
          queue.push(selected);
        }
        break;
      case "remove":
        remember();
        queue.splice(Number(value), 1);
        break;
      case "run":
        player()?.sequence(queue);
        return;
      case "toggle":
        toggle();
        return;
      case "embed":
        embed();
        return;
    }
    draw();
  });
  let dragging: HTMLInputElement | undefined;
  panel.addEventListener("change", () => {
    dragging = undefined;
  });
  panel.addEventListener("input", (e) => {
    const el = e.target as HTMLInputElement;
    const key = el.dataset.setting;
    if (!key) return;
    if (key === "add") {
      selected = el.value as Motion;
      return;
    }
    const value =
      el.type === "checkbox"
        ? el.checked
        : el.type === "range" || key === "idleSeconds"
          ? Number(el.value)
          : el.value;
    if (el !== dragging) remember();
    dragging = el.type === "range" ? el : undefined;
    update({ [key]: value });
    if (el.type === "range")
      el.nextElementSibling!.textContent = display(key, Number(value));
  });
  media.addEventListener("change", () => {
    if (editor.querySelector(".alive-panel")) draw();
  });
  return {
    draw,
    get settings() {
      return prefs;
    },
    get config() {
      return { alive: prefs, sequence: [...queue] };
    },
    restore(raw: { alive?: Partial<Behavior>; sequence?: Motion[] }) {
      const next = behavior(raw.alive);
      const list = raw.sequence ?? [];
      if (
        !Array.isArray(list) ||
        list.length > 8 ||
        list.some((m) => !motions.includes(m))
      )
        throw Error();
      prefs = next;
      queue = [...list];
    },
    snippet(state: Config, size: number) {
      const config = JSON.stringify({ ...state, size, alive: prefs })
        .replaceAll("&", "&amp;")
        .replaceAll("'", "&#39;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
      return `<dots-avatar config='${config}'${queue.length ? ` sequence="${queue.join(",")}"` : ""}></dots-avatar>
<script defer src="${location.origin}/sdk.js"></script>`;
    },
  };
}
