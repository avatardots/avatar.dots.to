import {
  cue,
  durations,
  timeline,
  type Cue,
  type Step,
  type Motion,
  type AvatarController,
} from "../src/alive.js";
import { ArrowLeft, ArrowRight, Plus, Trash2, Play, Square } from "lucide";

const presets: Record<string, Step[]> = {
  Hello: ["raise-brows", "wink", { motion: "smile", delay: 180 }],
  Eureka: ["think", "surprise", { motion: "celebrate", delay: 120 }],
  Bedtime: ["double-blink", "yawn", "sleep"],
};
const seconds = (ms: number) => Number((ms / 1000).toFixed(2)) + "s";
const title = (s: string) =>
  s[0].toUpperCase() + s.slice(1).replaceAll("-", " ");
type Timing = "delay" | "duration" | "intensity";
const display = (key: Timing, n: number) =>
  key === "intensity" ? Math.round(n * 100) + "%" : seconds(n);

export function sequenceEditor(
  editor: HTMLElement,
  icon: (i: typeof Play) => string,
  player: () => AvatarController | undefined,
  remember: () => void,
  speed: () => number,
  available: () => Motion[],
) {
  let queue: Required<Cue>[] = [];
  let index = 0,
    loop = false,
    frame = 0;
  let next: Motion = "smile";
  const length = () => seconds(timeline(queue).duration / speed());
  function markup(disabled: boolean) {
    const motions = available();
    if (!motions.includes(next)) next = "smile";
    const step = queue[index];
    const range = (
      key: Timing,
      label: string,
      min: number,
      max: number,
      increment: number,
    ) =>
      `<label class="meter">${label}<input type="range" min="${min}" max="${Math.max(max, step[key])}" step="${increment}" value="${step[key]}" data-setting="${key}"><output>${display(key, step[key])}</output></label>`;
    return `<h2>Sequence</h2>
      <p>${step ? "Select a step to edit it. Playback starts when your embed loads." : "Build a sequence of up to eight motions or start with a preset."}</p>
      <div class="seq"><label>Next motion<select data-setting="add">${motions.map((m) => `<option value="${m}" ${m === next ? "selected" : ""}>${title(m)}</option>`).join("")}</select></label><button data-alive="append" ${queue.length >= 8 ? "disabled" : ""}>${icon(Plus)}Add</button></div>
      ${
        step
          ? `<div class="steps">${queue.map(({ motion }, i) => `<button data-alive="step:${i}" aria-pressed="${i === index}">${i + 1}. ${title(motion)}</button>`).join("")}</div>
        <div class="time-strip" aria-label="Sequence timing">${queue.map((item, i) => `<button data-alive="segment:${i}" title="${title(item.motion)} · ${seconds((item.duration + item.delay) / speed())}" aria-label="Edit ${title(item.motion)} at step ${i + 1}" aria-pressed="${index === i}" style="flex:${item.duration + item.delay};--delay:${(100 * item.delay) / (item.duration + item.delay)}%">${i + 1}</button>`).join("")}</div>
        <div class="timing">
          <div class="between"><strong>${index + 1}. ${title(step.motion)}</strong><div class="step-actions">
            <button data-alive="earlier" aria-label="Move earlier" ${index === 0 ? "disabled" : ""}>${icon(ArrowLeft)}</button>
            <button data-alive="later" aria-label="Move later" ${index === queue.length - 1 ? "disabled" : ""}>${icon(ArrowRight)}</button>
            <button data-alive="remove" aria-label="Delete step">${icon(Trash2)}</button>
          </div></div>
          ${range("delay", "Wait", 0, 3000, 10)}${range("duration", "Duration", 80, 5000, 10)}${range("intensity", "Strength", 0, 1, 0.05)}
        </div>
        <div class="transport"><button class="dark" data-alive="run" ${disabled ? "disabled" : ""}>${icon(Play)}Play <span data-total>${length()}</span></button>
          <button data-alive="stop" aria-label="Stop sequence">${icon(Square)}</button>
          <label class="track"><input type="checkbox" data-setting="loop" ${loop ? "checked" : ""}>Loop</label></div>
        <div class="cue-status" role="status"></div><progress aria-label="Sequence progress" value="0" max="1"></progress>`
          : `<h3>Try a preset</h3><div class="presets">${Object.entries(presets)
              .map(
                ([name, items]) =>
                  `<button data-alive="preset:${name}"><strong>${name}</strong>${items.map((item) => title(cue(item).motion)).join(" → ")}</button>`,
              )
              .join("")}</div>`
      }`;
  }
  function monitor() {
    cancelAnimationFrame(frame);
    const bar = editor.querySelector("progress");
    if (!bar) return;
    const active = player()?.playback;
    bar.value = active?.progress ?? 0;
    const status = editor.querySelector(".cue-status")!;
    const label = active
      ? `${active.waiting ? "Waiting for" : "Playing"} step ${active.index + 1} · ${title(active.motion)}`
      : "";
    if (status.textContent !== label) {
      status.textContent = label;
      editor.querySelectorAll(".steps button").forEach((el, i) => {
        const current = i === active?.index;
        el.classList.toggle("playing", current && !active?.waiting);
        el.classList.toggle("waiting", current && !!active?.waiting);
        if (current) el.setAttribute("aria-current", "step");
        else el.removeAttribute("aria-current");
      });
    }
    const stop = editor.querySelector<HTMLButtonElement>(
      '[data-alive="stop"]',
    )!;
    if (!active && document.activeElement === stop)
      editor.querySelector<HTMLButtonElement>('[data-alive="run"]')!.focus();
    stop.disabled = !active;
    if (active) frame = requestAnimationFrame(monitor);
  }
  function edit() {
    remember();
    player()?.stop();
    monitor();
  }
  function action(key: string, value: string) {
    if (key === "step" || key === "segment") {
      index = Number(value);
      return;
    }
    if (key === "run" || key === "stop") {
      if (key === "run") player()?.sequence(queue, { loop });
      else player()?.stop();
      monitor();
      return;
    }
    edit();
    if (key === "append" && queue.length < 8) {
      index = queue.push(cue(next)) - 1;
    } else if (key === "preset") {
      queue = presets[value].map(cue);
      index = 0;
    } else if (key === "remove") {
      queue.splice(index, 1);
      index = Math.max(0, Math.min(index, queue.length - 1));
      if (!queue.length) loop = false;
    } else if (key === "earlier" || key === "later") {
      const to = index + (key === "earlier" ? -1 : 1);
      if (!queue[to]) return;
      [queue[to], queue[index]] = [queue[index], queue[to]];
      index = to;
    }
  }
  function input(key: string, el: HTMLInputElement, first: boolean) {
    if (key === "add") {
      next = el.value as Motion;
      return;
    }
    if (first) edit();
    if (key === "loop") {
      loop = el.checked;
      return;
    }
    const field = key as Timing;
    queue[index] = cue({ ...queue[index], [field]: Number(el.value) });
    const item = queue[index];
    const segment = editor.querySelector<HTMLElement>(
      '[data-alive="segment:' + index + '"]',
    )!;
    segment.style.flex = String(item.duration + item.delay);
    segment.style.setProperty(
      "--delay",
      (100 * item.delay) / (item.duration + item.delay) + "%",
    );
    segment.title =
      title(item.motion) +
      " · " +
      seconds((item.duration + item.delay) / speed());
    el.nextElementSibling!.textContent = display(field, Number(el.value));
    editor.querySelector("[data-total]")!.textContent = length();
  }
  return {
    markup,
    monitor,
    action,
    input,
    get config() {
      return { sequence: [...queue], loopSequence: loop };
    },
    restore({
      sequence = [],
      loopSequence = false,
    }: {
      sequence?: Step[];
      loopSequence?: boolean;
    }) {
      if (
        !Array.isArray(sequence) ||
        sequence.length > 8 ||
        typeof loopSequence !== "boolean"
      )
        throw Error("Invalid sequence");
      queue = sequence.map(cue);
      loop = loopSequence && queue.length > 0;
      index = 0;
    },
    get embed() {
      const compact = queue.every(
        (s) =>
          s.duration === durations[s.motion] && !s.delay && s.intensity === 1,
      );
      return {
        config: compact ? {} : { sequence: queue },
        attributes:
          (compact && queue.length
            ? ` sequence="${queue.map((s) => s.motion).join(",")}"`
            : "") + (loop ? " loop-sequence" : ""),
      };
    },
  };
}
