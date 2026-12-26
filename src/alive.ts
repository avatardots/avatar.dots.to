import { analyzeSpeech, speechTrack, type Viseme } from "./speech.js";
export { speechTrack, type Viseme } from "./speech.js";
import { timeline, type SequenceOptions, type Step } from "./timeline.js";
export * from "./timeline.js";
import { generateRig, type Options, check } from "./index.js";
import {
  behavior,
  adaptMotion,
  eventMotion,
  type CompanionEvent,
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
  personality?: Personality;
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
export function createAvatar(
  target: Element | AliveOptions,
  setup: AliveOptions = {},
) {
  // An iframe's elements have their own constructor. Check the DOM node kind.
  const isHost = (value: Element | AliveOptions): value is Element =>
    "nodeType" in value &&
    value.nodeType === 1 &&
    typeof value.querySelector === "function";
  const mounted = isHost(target);
  const host = mounted ? target : document.createElement("span");
  const options = mounted ? setup : target;
  const collection = options.collection ?? "humans";
  let settings = behavior({
    personality: options.personality,
    ...options.alive,
  });
  let track = timeline(options.sequence ?? [], { loop: options.loopSequence }),
    origin = 0;
  const id = options.id ?? "dots" + ++instance;
  host.innerHTML = generateRig({ ...options, id });
  const svg = host.querySelector("svg")!;
  const label = svg.getAttribute("aria-label")!;
  const paint = bindRig(svg);
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const { signal } = events;
  let visible = mounted,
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
  let fade: { from: typeof rest; start: number; duration: number } | undefined;
  function moodFrame() {
    const next = { ...rest, ...moodPoses[temporary?.mood ?? settings.mood] };
    if (fade) {
      const t = Math.min(1, (elapsed - fade.start) / fade.duration);
      const ease = t * t * (3 - 2 * t);
      for (const key of keys)
        next[key] = fade.from[key] + (next[key] - fade.from[key]) * ease;
      if (t === 1) fade = undefined;
    }
    return next;
  }
  let driven: Partial<Pose> = {};
  // A tracker or future speech adapter can own only the channels it supplies.
  // Empty input releases all channels back to normal behavior.
  function setPose(pose: Partial<Pose>) {
    const checked: Partial<Pose> = {};
    for (const name of Object.keys(pose)) {
      check(Object.hasOwn(rest, name), "channel");
      const key = name as keyof Pose;
      const limit = ["lift", "tilt", "shift", "sway"].includes(key) ? 5 : 1;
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
  let drift = { x: 0, y: 0 },
    nextGlance = 0,
    releasePointer = 0;
  // Personality sets the pace of spontaneous movements. Explicit cues
  // always use authored timing. All deadlines use the existing visible clock.
  const pace = () =>
    ({
      calm: 1,
      curious: 0.83,
      cheerful: 0.93,
      sleepy: 1.43,
      energetic: 0.7,
      shy: 1.08,
      professional: 1,
      mischievous: 0.91,
      custom: 1,
    })[settings.personality];
  const delay = (ms: number) =>
    (ms * (0.7 + Math.random() * 0.6)) / settings.frequency;
  function schedule() {
    nextBlink = time + delay(4200) * pace();
    nextAction = time + delay(7600) * pace();
    nextGlance = time + delay(2100) * pace();
    drift = { x: 0, y: 0 };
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
  let focusTarget: Element | undefined;
  let analysis: AbortController | undefined;
  let voice: (() => Partial<Pose>) | undefined;
  function stopSpeaking() {
    analysis?.abort();
    analysis = undefined;
    voice = undefined;
  }
  async function speak(audio: HTMLMediaElement, cues?: readonly Viseme[]) {
    check(!signal.aborted, "destroyed");
    stopSpeaking();
    const job = (analysis = new AbortController());
    const url = audio.src || audio.currentSrc;
    check(cues || url, "speech source");
    try {
      const sample = cues
        ? speechTrack(cues)
        : await analyzeSpeech(url, job.signal);
      if (job.signal.aborted) return;
      voice = () =>
        audio.paused || audio.ended || url !== (audio.src || audio.currentSrc)
          ? {}
          : sample(audio.currentTime);
    } catch (error) {
      if (!job.signal.aborted) throw error;
    }
  }
  function stop() {
    stopSpeaking();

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
        start(
          cue({
            motion: "blink",
            duration: (165 + Math.random() * 40) * pace(),
          }),
          true,
        );
      nextBlink = time + delay(4200) * pace();
    }
    if (
      motions.includes("look-around") &&
      !busy() &&
      !gaze &&
      !focusTarget?.isConnected &&
      time >= nextGlance
    ) {
      // A quick glance, then a return to the viewer. Shy eyes tend down.
      const away = drift.x === 0;
      drift = away
        ? {
            x: (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.38),
            y:
              settings.personality === "shy"
                ? 0.62
                : Math.random() * 0.7 - 0.35,
          }
        : { x: 0, y: 0 };
      nextGlance = time + delay(away ? 640 : 2350) * pace();
    }
    if (time >= nextAction) {
      const pool = motions.filter((m) => m !== "blink" && m !== "breathe");
      if (pool.length && !busy())
        start(cue(pool[Math.floor(Math.random() * pool.length)]), true);
      nextAction = time + delay(7600) * pace();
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
    if (releasePointer && elapsed >= releasePointer) {
      gaze = undefined;
      releasePointer = 0;
      drift = { x: 0, y: 0 };
      nextGlance = time + delay(2300);
    }
    automate();
    const pose = moodFrame();
    if (settings.motions.includes("breathe")) {
      const phase = (time * Math.PI) / (2100 * pace());
      const breath = (1 - Math.cos(phase)) * 0.5;
      pose.lift -= breath * (2.15 + 0.28 * Math.sin(0.47 * phase));
      pose.tilt += 0.65 * Math.sin(phase * 0.52) * breath;
      pose.shift += 0.6 * Math.sin(phase * 0.47);
    }
    if (
      !active &&
      !busy() &&
      drift.x !== 0 &&
      settings.motions.includes("look-around")
    ) {
      Object.assign(pose, drift);
      pose.leftBrow += 0.17 * Math.abs(drift.x);
      pose.rightBrow -= 0.09 * Math.abs(drift.x);
    }
    if (focusTarget?.isConnected) {
      const a = svg.getBoundingClientRect(),
        b = focusTarget.getBoundingClientRect();
      pose.x = clamp(
        (b.left + b.width / 2 - a.left - a.width / 2) /
          Math.max(1, a.width * 0.65),
      );
      pose.y = clamp(
        (b.top + b.height / 2 - a.top - a.height / 2) /
          Math.max(1, a.height * 0.65),
      );
    } else if (gaze) Object.assign(pose, gaze);
    // Explicit calls overlay the sequence. Ease each affected channel back
    // into the mood that is playing underneath, including during interruption.
    function blend(action: Required<Cue>, phase: number, automatic = false) {
      const values = sample(
        adaptMotion(action.motion, collection),
        phase,
        collection,
      );
      if ("smile" in values) values.pucker ??= 0;
      const mix = action.intensity * Math.min(1, phase * 9, (1 - phase) * 9);
      for (const key of keys) {
        if (
          automatic &&
          (gaze || focusTarget?.isConnected) &&
          (key === "x" || key === "y")
        )
          continue;
        const value = values[key];
        // An automatic blink may close a relaxed eyelid further, never reopen it.
        if (
          automatic &&
          key === "close" &&
          value !== undefined &&
          value < pose.close
        )
          continue;
        if (value !== undefined) pose[key] += (value - pose[key]) * mix;
      }
    }
    if (active && !active.waiting) blend(active.step, active.phase);
    for (const action of actions) {
      if (time < action.start) continue;
      blend(action, (time - action.start) / action.duration, action.automatic);
    }
    // Secondary motion trails the head during acceleration and settles
    // independently. Small displacements keep the hairline and ears attached.
    if (voice) Object.assign(pose, voice());
    Object.assign(pose, driven);
    pose.sway =
      driven.sway ??
      Math.max(
        -5,
        Math.min(
          5,
          (current.tilt - pose.tilt * settings.intensity) * 1.15 +
            (current.shift - pose.shift * settings.intensity) * 0.8,
        ),
      );
    let changed = false;
    for (const key of keys) {
      const before = current[key];
      const fast = key === "close" || key === "wink";
      const target = pose[key] * settings.intensity;
      current[key] = fast
        ? target
        : current[key] +
          (target - current[key]) *
            (1 -
              Math.exp(
                -dt /
                  (key === "sway" ? 122 : key === "x" || key === "y" ? 44 : 65),
              ));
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
      releasePointer = 0;
      fade = undefined;
      temporary = gaze = undefined;
      activity();
    } else if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function syncTrigger() {
    const clickable = !media.matches && !paused && settings.click !== "none";
    svg.setAttribute("role", clickable ? "button" : "img");
    svg.setAttribute(
      "aria-label",
      clickable ? "Play " + settings.click.replaceAll("-", " ") : label,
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
    if (change.followCursor === false && releasePointer) {
      gaze = undefined;
      releasePointer = 0;
    }
    if (change.mood) {
      temporary = undefined;
      fade = undefined;
    }
    // A site may update mood every frame. That is not user activity.
    if (
      previous.frequency !== next.frequency ||
      previous.personality !== next.personality ||
      previous.motions.includes("look-around") !==
        next.motions.includes("look-around")
    )
      schedule();
    if (
      previous.idle !== next.idle ||
      previous.idleSeconds !== next.idleSeconds
    )
      activity();
  }
  function setMood(
    mood: Mood,
    options: { duration?: number; transition?: number } = {},
  ) {
    const duration = bounded(options.transition ?? 0, 0, 60000, "transition");
    const from = moodFrame();
    check(moods.includes(mood), "mood");
    if (options.duration !== undefined)
      temporary = {
        mood,
        until: elapsed + bounded(options.duration, 1, 3600000, "duration"),
      };
    else configure({ mood });
    fade = duration ? { from, start: elapsed, duration } : undefined;
  }
  function activity() {
    lastActivity = elapsed;
    idled = false;
  }
  function pointer(event: PointerEvent) {
    if (!visible || paused || media.matches) return;
    activity();
    if (!settings.followCursor) return;
    releasePointer =
      elapsed + (settings.personality === "curious" ? 4200 : 2600);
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
      if (releasePointer) {
        gaze = undefined;
        releasePointer = 0;
      }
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
    mount(target: string | Element) {
      const root =
        typeof target === "string" ? document.querySelector(target) : target;
      check(root && !signal.aborted, "mount");
      root.replaceChildren(svg);
      visible = true;
      sync();
      // Moving a drawing between two offscreen places reports no change.
      // Observe it again to learn whether the new container is on screen.
      observer?.unobserve(svg);
      observer?.observe(svg);
    },
    play,
    react(event: CompanionEvent) {
      activity();
      play(eventMotion(event, collection));
    },
    followCursor(enabled: boolean) {
      configure({ followCursor: enabled });
    },
    sequence,
    configure,
    setMood,
    setPose,
    setPersonality(personality: Personality) {
      configure({ personality });
    },
    speak,
    stopSpeaking,
    listen() {
      setMood("listening");
    },
    think() {
      play("think");
    },
    celebrate() {
      play("celebrate");
    },
    lookAt(...args: [number, number] | [string | Element]) {
      const [x, y] = args;
      if (typeof x !== "number") {
        const target =
          typeof x === "string" ? svg.ownerDocument.querySelector(x) : x;
        const elementType = svg.ownerDocument.defaultView?.Element;
        check(
          elementType &&
            target instanceof elementType &&
            target.ownerDocument === svg.ownerDocument,
          "look target",
        );
        focusTarget = target;
        gaze = undefined;
        releasePointer = 0;
        return;
      }
      focusTarget = undefined;

      gaze = { x: bounded(x, -1, 1, "x"), y: bounded(y!, -1, 1, "y") };
      releasePointer = 0;
    },
    center() {
      focusTarget = undefined;
      releasePointer = 0;
      gaze = undefined;
    },
    reset() {
      focusTarget = undefined;
      driven = {};
      stop();
      releasePointer = 0;
      fade = undefined;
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
      focusTarget = undefined;
      stop();
      events.abort();
      observer?.disconnect();
      sync();
      svg.remove();
    },
  };
}
