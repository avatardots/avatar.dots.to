import { Play, Code, CirclePause } from "lucide";
import { generateRig, type Resolved as Config } from "../src/index.js";
import { bindRig } from "../src/rig.js";
import { sequenceEditor } from "./sequence.js";
import {
  rest,
  sample,
  durations,
  type Step,
  behavior,
  motionsFor,
  adaptMotion,
  events,
  type CompanionEvent,
  personalities,
  moods,
  type Behavior,
  type Motion,
  type AvatarController,
} from "../src/alive.js";
type Icon = typeof Play;
const phase: Partial<Record<Motion, number>> = {
  "double-blink": 0.19,
  "look-around": 0.25,
  scan: 0.28,
  glitch: 0.35,
  wobble: 0.3,
  nod: 0.17,
  shake: 0.38,
  laugh: 0.55,
};
const title = (s: string) =>
  s[0].toUpperCase() + s.slice(1).replaceAll("-", " ");
const select = (key: string, name: string, items: string[], value: string) =>
  `<label>${name}<select data-setting="${key}">${items.map((item) => `<option value="${item}" ${value === item ? "selected" : ""}>${title(item)}</option>`).join("")}</select></label>`;
const tabs = ["Playground", "Autopilot", "Reactions", "Sequence", "Voice"];
const media = matchMedia("(prefers-reduced-motion: reduce)");
export function alivePanel(
  icon: (i: Icon) => string,
  player: () => AvatarController | undefined,
  enabled: () => boolean,
  toggle: () => void,
  embed: () => void,
  remember: () => void,
  portrait: () => Config,
) {
  let prefs = behavior(),
    tab = tabs[0];
  const editor = document.querySelector<HTMLElement>("#editor")!;
  const sub = document.querySelector<HTMLElement>("#sub")!;
  const panel = document.querySelector<HTMLElement>(".panel")!;
  // The mobile portrait stays pinned above the controls. Browsers can count
  // a keyboard target behind it as visible when tabbing backwards.
  panel.addEventListener("focusin", (event) => {
    const field = event.target;
    if (
      !(field instanceof HTMLElement) ||
      !panel.closest(".editing-alive") ||
      !field.matches(":focus-visible")
    )
      return;
    const preview = document.querySelector<HTMLElement>("#preview")!;
    if (getComputedStyle(preview).position !== "sticky") return;
    const top = field.getBoundingClientRect().top;
    const edge = preview.getBoundingClientRect().height + 16;
    if (top < edge) window.scrollBy(0, top - edge);
  });
  const sequence = sequenceEditor(
    editor,
    icon,
    player,
    remember,
    () => prefs.speed,
    () => motionsFor(portrait().collection),
  );
  function paintSamples() {
    const state = portrait();
    const motions = motionsFor(state.collection);
    editor.querySelectorAll<HTMLElement>(".moves button").forEach((el, i) => {
      const m = motions[i];
      el.insertAdjacentHTML(
        "afterbegin",
        generateRig({
          ...state,
          id: "pose" + i,
          size: 80,
          shape: "square",
          background: "transparent",
          features: { ...state.features, foreground: "none" },
        }),
      );
      const svg = el.querySelector("svg")!;
      if (!state.collection) svg.setAttribute("viewBox", "42 36 156 156");
      svg.setAttribute("aria-hidden", "true");
      bindRig(svg)({
        ...rest,
        ...sample(m, phase[m] ?? 0.5, state.collection),
      });
    });
  }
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
    const motions = motionsFor(portrait().collection);
    const reactionChoices = ["none", ...motions];
    const pages = [
      `<div class="alive-pair">${select("personality", "Personality", Object.keys(personalities), prefs.personality)}${select("mood", "Mood", [...moods], prefs.mood)}</div>
       <h3>Try a motion</h3>
       <div class="moves">${motions.map((m) => `<button data-alive="play:${m}" ${disabled ? "disabled" : ""}>${title(m)}</button>`).join("")}</div>`,
      `<h2>Automatic motions</h2><p>Breathing adds a gentle sway. Look around adds quick glances between gestures. Personality sets the pace.</p>
      <div class="auto-list">${motions.map((m) => `<button data-alive="auto:${m}" aria-pressed="${prefs.motions.includes(m)}">${title(m)}</button>`).join("")}</div>
      ${range("frequency", "Frequency", 0.25, 3, 0.25)}${range("speed", "Speed", 0.5, 2, 0.1)}${range("intensity", "Intensity", 0, 1, 0.05)}`,
      `<h2>Reactions</h2><p>Try these triggers on the portrait. They also work in the embed.</p>
       <div class="alive-pair">${select("hover", "On hover", reactionChoices, prefs.hover)}${select("click", "On click", reactionChoices, prefs.click)}
       ${select("idle", "After inactivity", reactionChoices, prefs.idle)}
       ${select("idleSeconds", "Seconds", ["5", "15", "30", "45", "60", "120"], String(prefs.idleSeconds))}</div>
       <label class="track"><input type="checkbox" data-setting="followCursor" ${prefs.followCursor ? "checked" : ""}>Follow the pointer</label>
       <p>The eyes follow the pointer, then return to the viewer when it stops.</p><h3>Try an app event</h3><div class="auto-list">${events.map((e) => `<button data-alive="event:${e}" ${disabled ? "disabled" : ""}>${title(e)}</button>`).join("")}</div>`,
      tab === "Sequence" ? sequence.markup(disabled) : "",
      `<h2>Voice preview</h2><p>Choose a short spoken clip. The mouth follows the sound as you play or seek. Your file stays on this device and is excluded from shares.</p><label>Audio file<input id="voice-file" type="file" accept="audio/*" ${disabled ? "disabled" : ""}></label><p role="status" id="voice-status">Up to 5 minutes and 16 MB.</p><audio controls hidden></audio><p><a href="/developers.html#voice" target="_blank">Sync speech on your site ↗</a></p>`,
    ];
    editor.innerHTML = `<div class="alive-panel">
      ${disabled ? `<div class="motion-note">${media.matches ? "Reduced motion is on. The preview stays still." : "Motion paused. Press Play to preview."}</div>` : ""}
      <div class="alive-body">${pages[tabs.indexOf(tab)]}</div>
      <div class="between settings"><button data-alive="toggle">${icon(enabled() ? CirclePause : Play)}${enabled() ? "Pause" : "Play"}</button>
      <button class="purple" data-alive="embed">${icon(Code)}Embed avatar</button></div></div>`;
    if (tab === "Voice") {
      const input = editor.querySelector<HTMLInputElement>("#voice-file")!;
      const status = editor.querySelector<HTMLElement>("#voice-status")!;
      const audio = editor.querySelector("audio")!;
      const controller = player();
      let url = "";
      function release() {
        audio.pause();
        audio.hidden = true;
        if (url) {
          controller?.stopSpeaking();
          URL.revokeObjectURL(url);
          url = "";
        }
      }
      const observer = new MutationObserver(() => {
        if (!editor.contains(input)) {
          observer.disconnect();
          release();
        }
      });
      observer.observe(editor, { childList: true });
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file || !controller) return;
        release();
        if (file.size > 16777216) {
          status.textContent = "Choose a file under 16 MB.";
          return;
        }
        const src = (url = URL.createObjectURL(file));
        audio.src = src;
        status.textContent = "Reading audio…";
        try {
          await controller.speak(audio);
          if (src !== url) return;
          status.textContent = "Ready. Press play to preview.";
          audio.hidden = false;
        } catch {
          if (src === url) {
            release();
            status.textContent = "Try a shorter MP3 or WAV file.";
          }
        }
      };
    }
    if (tab === "Playground") paintSamples();
    sequence.monitor();
    if (setting || action) {
      const target = panel.querySelector<HTMLElement>(
        setting
          ? `[data-setting="${setting}"]:enabled`
          : `[data-alive="${action}"]:enabled`,
      );
      if (target) target.focus({ preventScroll: true });
      else if (tab === "Sequence") {
        const step = editor.querySelector<HTMLButtonElement>(
          ".steps button[aria-pressed=true]",
        );
        (
          step ??
          editor.querySelector<HTMLButtonElement>('[data-alive="append"]')
        )?.focus();
      }
    }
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
      case "event":
        player()?.react(value as CompanionEvent);
        return;
      case "play":
        player()?.stop();
        player()?.play(motion);
        editor
          .querySelectorAll(".moves button")
          .forEach((b) => b.getAnimations().forEach((a) => a.cancel()));
        if (!media.matches)
          button.animate(
            [
              { background: "#e1d6ff", offset: 0 },
              { background: "#eee9ff", offset: 0.8 },
              { background: "#f7f6f3" },
            ],
            durations[motion] / prefs.speed,
          );
        return;
      case "tab":
        if (tab === "Sequence" && value !== tab && player()?.playback)
          player()?.stop();
        tab = value;
        break;
      case "auto":
        remember();
        update({
          motions: prefs.motions.includes(motion)
            ? prefs.motions.filter((m) => m !== motion)
            : [...prefs.motions, motion],
        });
        break;
      case "run":
      case "stop":
        sequence.action(key, value);
        return;
      default:
        sequence.action(key, value);
        break;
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
    if (tab === "Sequence") {
      sequence.input(key, el, el !== dragging);
      dragging = el.type === "range" ? el : undefined;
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
    adapt(collection: Config["collection"]) {
      const map = (m: Motion) => adaptMotion(m, collection);
      const reaction = (m: Motion | "none") => (m === "none" ? m : map(m));
      prefs = behavior({
        ...prefs,
        motions: prefs.motions.map(map),
        click: reaction(prefs.click),
        hover: reaction(prefs.hover),
        idle: reaction(prefs.idle),
      });
      const current = sequence.config;
      sequence.restore({
        ...current,
        sequence: current.sequence.map((s) => ({
          ...s,
          motion: map(s.motion),
        })),
      });
    },
    get settings() {
      return prefs;
    },
    get config() {
      return { alive: prefs, ...sequence.config };
    },
    restore(raw: {
      alive?: Partial<Behavior>;
      sequence?: Step[];
      loopSequence?: boolean;
    }) {
      const next = behavior(raw.alive);
      sequence.restore(raw);
      prefs = next;
    },
    snippet(state: Config, size: number) {
      const setup = sequence.embed;
      const config = JSON.stringify({
        ...state,
        size,
        alive: prefs,
        ...setup.config,
      })
        .replaceAll("&", "&amp;")
        .replaceAll("'", "&#39;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
      return `<dots-avatar config='${config}'${setup.attributes}></dots-avatar>
<script defer src="${location.origin}/sdk.js"></script>`;
    },
  };
}
