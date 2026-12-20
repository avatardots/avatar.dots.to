import { timeline, type SequenceOptions, type Step } from "./timeline.js";
export * from "./timeline.js";
import { generateRig, type Options, check } from "./index.js";
import {
  behavior,
  bounded,
  cue,
  moods,
  moodPoses,
  rest,
  sample,
  type Pose,
  type Motion,
  type Mood,
  type Personality,
  type Cue,
  type Behavior,
} from "./behavior.js";
import { bindRig } from "./rig.js";
export * from "./behavior.js";

export type AliveOptions = Omit<Options, "animated"> & {
  alive?: Partial<Behavior>;
  paused?: boolean;
  sequence?: readonly Step[];
  loopSequence?: boolean;
};
export type AvatarController = ReturnType<typeof createAvatar>;
type Playing = Required<Cue> & { start: number; automatic?: boolean };
const keys = Object.keys(rest) as (keyof Pose)[];
const clamp = (n: number) => Math.max(-1, Math.min(1, n));
let instance = 0;

// All deadlines use visible, unpaused time. No timers run in the background.
export function createAvatar(host: Element, options: AliveOptions = {}) {
  let settings = behavior(options.alive);
  let track = timeline(options.sequence ?? [], { loop: options.loopSequence }),
    origin = 0;
  const id = options.id ?? "dots" + ++instance;
  host.innerHTML = generateRig({ ...options, id });
  const svg = host.querySelector("svg")!;
  const paint = bindRig(svg);
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const { signal } = events;
  let visible = true,
    paused = !!options.paused,
    frame = 0,
    last = 0;
  let time = 0,
    elapsed = 0,
    lastActivity = 0,
    idled = false;
  let nextBlink = 0,
    nextAction = 0;
  let actions: Playing[] = [];
  let gaze: { x: number; y: number } | undefined;
  let temporary: { mood: Mood; until: number } | undefined;
  let driven: Partial<Pose> = {};
  // A tracker or future speech adapter can own only the channels it supplies.
  // Empty input releases all channels back to normal behavior.
  function setPose(pose: Partial<Pose>) {
    const checked: Partial<Pose> = {};
    for (const name of Object.keys(pose)) {
      check(Object.hasOwn(rest, name), "channel");
      const key = name as keyof Pose;
      const limit = ["lift", "tilt", "shift"].includes(key) ? 5 : 1;
      checked[key] = bounded(
        pose[key]!,
        ["open", "wink", "close", "blush", "pucker"].includes(key) ? 0 : -limit,
        limit,
        key,
      );
    }
    driven = checked;
  }
  let current = { ...rest };
  const delay = (ms: number) =>
    (ms * (0.7 + Math.random() * 0.6)) / settings.frequency;
  function schedule() {
    nextBlink = time + delay(4200);
    nextAction = time + delay(7600);
  }
  schedule();

  function start(item: Required<Cue>, automatic = false) {
    if (paused || media.matches || signal.aborted) return;
    // A reaction can replace a playing gesture without cancelling a scheduled one.
    if (!automatic)
      actions = actions.filter(
        (a) => a.motion !== item.motion || (a.start > time && !item.delay),
      );
    const action = { ...item, start: time + item.delay, automatic };
    if (automatic) actions.unshift(action);
    else actions.push(action);
  }
  function play(motion: Motion, params: Omit<Cue, "motion"> = {}) {
    start(cue({ ...params, motion }));
  }
  function sequence(items: readonly Step[], options: SequenceOptions = {}) {
    const next = timeline(items, options);
    if (paused || media.matches || signal.aborted) return;
    actions = [];
    track = next;
    origin = time;
  }
  function stop() {
    actions = [];
    track = timeline([]);
    schedule();
  }
  const position = () => track.at(time - origin);
  const busy = () => actions.some((a) => a.start <= time);
  function automate() {
    const { motions, idle, idleSeconds } = settings;
    // Keep an authored sequence's timing (including intentional gaps) intact.
    if (track.duration) return;
    if (time >= nextBlink) {
      if (
        motions.includes("blink") &&
        !actions.some((a) => {
          if (a.start > time) return false;
          const channels = sample(a.motion, 0);
          return "close" in channels || "wink" in channels;
        })
      )
        start(cue("blink"), true);
      nextBlink = time + delay(4200);
    }
    if (time >= nextAction) {
      const pool = motions.filter((m) => m !== "blink" && m !== "breathe");
      if (pool.length && !busy())
        start(cue(pool[Math.floor(Math.random() * pool.length)]), true);
      nextAction = time + delay(7600);
    }
    if (
      !idled &&
      idle !== "none" &&
      elapsed - lastActivity >= idleSeconds * 1000 &&
      !busy()
    ) {
      idled = true;
      start(cue(idle), true);
    }
  }
  function tick(now: number) {
    const runningFrame = frame;
    const dt = last ? Math.min(now - last, 100) : 0;
    last = now;
    elapsed += dt;
    time += dt * settings.speed;
    if (temporary && elapsed >= temporary.until) temporary = undefined;
    const active = position();
    if (track.duration && !active) {
      track = timeline([]);
      schedule();
      svg.dispatchEvent(
        new CustomEvent("dots-sequence-end", { bubbles: true, composed: true }),
      );
      if (signal.aborted || paused || media.matches || frame !== runningFrame)
        return;
    }
    actions = actions.filter((a) => time < a.start + a.duration);
    automate();
    const pose: Pose = {
      ...rest,
      ...moodPoses[temporary?.mood ?? settings.mood],
    };
    if (settings.motions.includes("breathe"))
      pose.lift += -1.1 * (1 - Math.cos((time * Math.PI) / 2100));
    if (gaze) Object.assign(pose, gaze);
    // Explicit calls overlay the sequence. Ease each affected channel back
    // into the mood that is playing underneath, including during interruption.
    function blend(action: Required<Cue>, phase: number, automatic = false) {
      const values = sample(action.motion, phase);
      if ("smile" in values) values.pucker ??= 0;
      const mix = action.intensity * Math.min(1, phase * 9, (1 - phase) * 9);
      for (const key of keys) {
        if (automatic && gaze && (key === "x" || key === "y")) continue;
        const value = values[key];
        if (value !== undefined) pose[key] += (value - pose[key]) * mix;
      }
    }
    if (active && !active.waiting) blend(active.step, active.phase);
    for (const action of actions) {
      if (time < action.start) continue;
      blend(action, (time - action.start) / action.duration, action.automatic);
    }
    Object.assign(pose, driven);
    let changed = false;
    for (const key of keys) {
      const before = current[key];
      const fast = key === "close" || key === "wink";
      const target = pose[key] * settings.intensity;
      current[key] = fast
        ? target
        : current[key] + (target - current[key]) * (1 - Math.exp(-dt / 65));
      if (Math.abs(target - current[key]) < 0.001) current[key] = target;
      changed ||= before !== current[key];
    }
    // Avoid unnecessary DOM work for a settled face with no active motion.
    if (changed) paint(current);
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame = last = 0;
    if (signal.aborted) return;
    syncTrigger();
    if (media.matches || paused) {
      current = { ...rest };
      paint(rest);
      stop();
      temporary = gaze = undefined;
      activity();
    } else if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function syncTrigger() {
    const clickable = !media.matches && !paused && settings.click !== "none";
    svg.setAttribute("role", clickable ? "button" : "img");
    svg.setAttribute(
      "aria-label",
      clickable
        ? "Play " + settings.click.replaceAll("-", " ")
        : "Illustrated portrait",
    );
    if (clickable) svg.setAttribute("tabindex", "0");
    else svg.removeAttribute("tabindex");
    svg.style.cursor = clickable ? "pointer" : "";
  }
  function configure(change: Partial<Behavior>) {
    const next = behavior({
      ...settings,
      ...change,
      motions:
        change.motions ?? (change.personality ? undefined : settings.motions),
    });
    const previous = settings;
    settings = next;
    syncTrigger();
    if (change.followCursor === false) gaze = undefined;
    if (change.mood) temporary = undefined;
    // A site may update mood every frame. That is not user activity.
    if (previous.frequency !== next.frequency) schedule();
    if (
      previous.idle !== next.idle ||
      previous.idleSeconds !== next.idleSeconds
    )
      activity();
  }
  function setMood(mood: Mood, options: { duration?: number } = {}) {
    check(moods.includes(mood), "mood");
    if (options.duration !== undefined)
      temporary = {
        mood,
        until: elapsed + bounded(options.duration, 1, 3600000, "duration"),
      };
    else configure({ mood });
  }
  function activity() {
    lastActivity = elapsed;
    idled = false;
  }
  function pointer(event: PointerEvent) {
    if (!visible || paused || media.matches) return;
    activity();
    if (!settings.followCursor) return;
    const box = svg.getBoundingClientRect();
    gaze = {
      x: clamp(((event.clientX - box.left) / Math.max(1, box.width)) * 2 - 1),
      y: clamp(((event.clientY - box.top) / Math.max(1, box.height)) * 2 - 1),
    };
  }
  function react(event: "hover" | "click") {
    activity();
    const reaction = settings[event];
    if (!paused && !media.matches && reaction !== "none") play(reaction);
  }
  window.addEventListener("pointermove", pointer, { signal, passive: true });
  window.addEventListener("keydown", activity, { signal });
  window.addEventListener("pointerdown", activity, { signal });
  document.addEventListener(
    "pointerleave",
    () => {
      if (settings.followCursor) gaze = undefined;
    },
    { signal },
  );
  svg.addEventListener("pointerenter", () => react("hover"), { signal });
  svg.addEventListener(
    "keydown",
    (event) => {
      if (
        settings.click !== "none" &&
        (event.key === "Enter" || event.key === " ")
      ) {
        event.preventDefault();
        react("click");
      }
    },
    { signal },
  );
  svg.addEventListener("click", () => react("click"), { signal });
  document.addEventListener("visibilitychange", sync, { signal });
  media.addEventListener("change", sync, { signal });
  const observer =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver((entries) => {
          visible = entries[entries.length - 1].isIntersecting;
          sync();
        })
      : undefined;
  observer?.observe(svg);
  sync();

  return {
    stop,
    get playback() {
      const slot = position();
      if (!slot) return;
      return {
        motion: slot.step.motion,
        index: slot.step.index,
        waiting: slot.waiting,
        progress: slot.progress,
      };
    },
    svg,
    play,
    sequence,
    configure,
    setMood,
    setPose,
    setPersonality(personality: Personality) {
      configure({ personality });
    },
    lookAt(x: number, y: number) {
      gaze = { x: bounded(x, -1, 1, "x"), y: bounded(y, -1, 1, "y") };
    },
    center() {
      gaze = undefined;
    },
    reset() {
      driven = {};
      stop();
      gaze = temporary = undefined;
      current = { ...rest };
      paint(rest);
      activity();
    },
    pause() {
      paused = true;
      sync();
    },
    resume() {
      paused = false;
      sync();
    },
    destroy() {
      stop();
      events.abort();
      observer?.disconnect();
      sync();
      svg.remove();
    },
  };
}
