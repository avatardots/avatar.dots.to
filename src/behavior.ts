import { check, type Collection } from "./catalog.js";

export const durations = {
  blink: 190,
  "double-blink": 480,
  wink: 670,
  "look-around": 2200,
  smile: 1600,
  laugh: 1450,
  yawn: 2600,
  frown: 1400,
  nod: 850,
  shake: 790,
  tilt: 1350,
  "raise-brows": 930,
  surprise: 1250,
  celebrate: 1680,
  sleep: 3400,
  breathe: 3800,
  think: 2100,
  blush: 2300,
  skeptical: 1650,
  kiss: 1250,
  "ear-twitch": 770,
  "tail-wag": 1640,
  sniff: 1050,
  pant: 1900,
  purr: 2100,
  "boot-up": 1500,
  scan: 1750,
  glitch: 820,
  charging: 1950,
  processing: 2100,
  squish: 900,
  stretch: 1010,
  bounce: 1350,
  wobble: 1260,
  split: 1750,
};
export type Motion = keyof typeof durations;
export const motions = Object.keys(durations) as Motion[];
const special = {
  critters: ["ear-twitch", "tail-wag", "sniff", "pant", "purr"],
  bots: ["boot-up", "scan", "glitch", "charging", "processing"],
  blobs: ["squish", "stretch", "bounce", "wobble", "split"],
} as const;
const fallback: Partial<Record<Motion, Motion>> = {
  "ear-twitch": "raise-brows",
  "tail-wag": "celebrate",
  sniff: "think",
  pant: "laugh",
  purr: "smile",
  "boot-up": "surprise",
  scan: "look-around",
  glitch: "shake",
  charging: "breathe",
  processing: "think",
  squish: "blink",
  stretch: "yawn",
  bounce: "celebrate",
  wobble: "shake",
  split: "surprise",
};
const shared = motions.filter((m) => !Object.hasOwn(fallback, m));
export function motionsFor(collection: Collection = "humans"): Motion[] {
  return collection === "humans"
    ? [...shared]
    : [...special[collection], ...shared];
}
// Keep authored timelines playable when switching to another anatomy.
export function adaptMotion(
  m: Motion,
  collection: Collection = "humans",
): Motion {
  return motionsFor(collection).includes(m) ? m : (fallback[m] ?? m);
}
export const events = [
  "message-received",
  "loading",
  "success",
  "error",
  "user-idle",
  "achievement-unlocked",
] as const;
export type CompanionEvent = (typeof events)[number];
export function eventMotion(
  event: CompanionEvent,
  collection: Collection = "humans",
): Motion {
  check(events.includes(event), "event");
  const choices: Record<Collection, Motion[]> = {
    humans: ["raise-brows", "think", "smile", "frown", "sleep", "celebrate"],
    critters: ["ear-twitch", "sniff", "tail-wag", "frown", "purr", "celebrate"],
    bots: ["boot-up", "processing", "charging", "glitch", "sleep", "celebrate"],
    blobs: ["wobble", "stretch", "bounce", "squish", "sleep", "split"],
  };
  return choices[collection][events.indexOf(event)];
}
export const moods = [
  "neutral",
  "happy",
  "curious",
  "thinking",
  "listening",
  "sleeping",
  "sleepy",
  "excited",
  "sad",
  "surprised",
] as const;
export type Mood = (typeof moods)[number];
export type Reaction = Motion | "none";
export const personalities = {
  calm: ["blink", "breathe"],
  curious: ["blink", "breathe", "look-around", "raise-brows", "think"],
  cheerful: ["blink", "breathe", "smile", "nod"],
  sleepy: ["blink", "breathe", "yawn", "sleep"],
  energetic: ["blink", "breathe", "double-blink", "look-around", "celebrate"],
  shy: ["blink", "breathe", "tilt", "smile", "blush"],
  professional: ["blink", "breathe", "nod"],
  mischievous: [
    "blink",
    "breathe",
    "wink",
    "raise-brows",
    "look-around",
    "skeptical",
  ],
  custom: [],
} satisfies Record<string, Motion[]>;
export type Personality = keyof typeof personalities;
export interface Behavior {
  personality: Personality;
  mood: Mood;
  motions: Motion[];
  followCursor: boolean;
  speed: number;
  frequency: number;
  intensity: number;
  hover: Reaction;
  click: Reaction;
  idle: Reaction;
  idleSeconds: number;
}
export interface Cue {
  motion: Motion;
  duration?: number;
  delay?: number;
  intensity?: number;
}
export function bounded(value: number, min: number, max: number, name: string) {
  check(Number.isFinite(value) && value >= min && value <= max, name);
  return value;
}
export function behavior(options: Partial<Behavior> = {}): Behavior {
  const {
    personality = "calm",
    mood = "neutral",
    followCursor = false,
    speed = 1,
    frequency = 1,
    intensity = 1,
    hover = "none",
    click = "none",
    idle = "none",
    idleSeconds = 45,
  } = options;
  check(
    typeof personality === "string" &&
      Object.hasOwn(personalities, personality),
    "personality",
  );
  check(moods.includes(mood), "mood");
  check(typeof followCursor === "boolean", "followCursor");
  for (const reaction of [hover, click, idle])
    check(reaction === "none" || motions.includes(reaction), "reaction");
  const auto = options.motions ?? personalities[personality];
  check(
    Array.isArray(auto) &&
      auto.length <= motions.length &&
      auto.every((m) => motions.includes(m)),
    "motions",
  );
  return {
    personality,
    mood,
    followCursor,
    hover,
    click,
    idle,
    motions: [...new Set(auto)],
    speed: bounded(speed, 0.5, 2, "speed"),
    frequency: bounded(frequency, 0.25, 3, "frequency"),
    intensity: bounded(intensity, 0, 1, "intensity"),
    idleSeconds: bounded(idleSeconds, 2, 3600, "idleSeconds"),
  };
}

// A pose describes the drawing, independent of how it was triggered.
// Future visemes or external tracking can drive these same channels.
export const rest = {
  x: 0,
  y: 0,
  close: 0,
  wink: 0,
  brows: 0,
  lift: 0,
  tilt: 0,
  shift: 0,
  smile: 0,
  open: 0,
  blush: 0,
  asymmetry: 0,
  leftBrow: 0,
  rightBrow: 0,
  sway: 0,
  pucker: 0,
  twitch: 0,
  wag: 0,
  sniff: 0,
  squash: 0,
  split: 0,
  scan: 0,
  light: 0,
  charge: 0,
  glitch: 0,
};
type SecondaryChannels =
  | "twitch"
  | "wag"
  | "sniff"
  | "squash"
  | "split"
  | "scan"
  | "light"
  | "charge"
  | "glitch"
  | "leftBrow"
  | "rightBrow"
  | "sway";
// Keep complete poses authored for the original SDK assignable.
export type Pose = Omit<typeof rest, SecondaryChannels> &
  Partial<Pick<typeof rest, SecondaryChannels>>;
export const moodPoses: Record<Mood, Partial<Pose>> = {
  neutral: {},
  listening: {
    tilt: -3.2,
    brows: 0.45,
    asymmetry: 0.32,
    smile: 0.18,
    lift: -1,
  },
  thinking: { x: 0.8, y: -0.88, brows: 0.25, asymmetry: 0.7, tilt: -3 },
  sleeping: { close: 1, lift: 2, tilt: 3 },
  happy: { smile: 0.86, brows: 0.25, blush: 0.36 },
  curious: { brows: 0.52, asymmetry: 0.75, tilt: 2.5 },
  sleepy: { close: 0.56, brows: -0.35, lift: 1.8 },
  excited: { brows: 1, smile: 1, open: 0.6 },
  sad: { smile: -0.9, brows: -0.48 },
  surprised: { brows: 1, open: 0.78 },
};
const wave = (t: number) => Math.sin(Math.PI * t);
// Smooth anticipation, hold and release with independent attack and decay.
const ease = (n: number) => {
  const u = Math.max(0, Math.min(1, n));
  return u * u * (3 - 2 * u);
};
const hold = (t: number, attack = 0.21, release = 0.25) =>
  ease(Math.min(t / attack, (1 - t) / release));
const blink = (t: number) => hold(t, 0.38, 0.5);
export function sample(
  motion: Motion,
  t: number,
  collection: Collection = "humans",
): Partial<Pose> {
  const pulse = wave(t) ** 2,
    arc = hold(t);
  switch (motion) {
    case "ear-twitch":
      return {
        twitch: wave(t * 5) * arc,
        brows: 0.45 * pulse,
        tilt: 1.6 * pulse,
      };
    case "tail-wag":
      return {
        wag: wave(t * 7) * arc,
        smile: arc,
        shift: 1.3 * wave(t * 7) * arc,
      };
    case "sniff":
      return { sniff: wave(t * 5) * arc, lift: -2 * pulse, y: -0.45 * arc };
    case "pant":
      return {
        smile: arc,
        open: (0.62 + 0.32 * wave(t * 9)) * arc,
        lift: 1.8 * wave(t * 9) * arc,
      };
    case "purr":
      return {
        close: 0.92 * arc,
        smile: 0.76 * arc,
        shift: 1.7 * wave(t * 17) * arc,
        tilt: 3 * pulse,
      };
    case "boot-up":
      return {
        close: hold(t, 0.13, 0.61),
        light: arc,
        lift: 4 * wave(t * 2) * arc,
        brows: arc,
      };
    case "scan":
      return { scan: (t * 2 - 1) * arc, light: arc, y: (t * 2 - 1) * arc };
    case "glitch":
      return {
        glitch: arc * wave(t * 13),
        shift: 4 * wave(t * 13) * arc,
        asymmetry: arc,
      };
    case "charging":
      return {
        charge: Math.min(1, t * 1.35) * hold(t, 0.08, 0.14),
        light: pulse,
        smile: pulse,
      };
    case "processing":
      return {
        x: arc * wave(t * 4),
        y: -arc * Math.cos(t * 4 * Math.PI),
        light: arc * (0.55 + 0.45 * wave(t * 5)),
        brows: pulse,
      };
    case "squish":
      return { squash: arc, close: pulse, blush: arc };
    case "stretch":
      return { squash: -arc, y: -pulse, open: 0.72 * arc };
    case "bounce":
      return {
        lift: -5 * Math.abs(wave(t * 3)) * arc,
        squash: Math.cos(t * 6 * Math.PI) * arc,
        smile: arc,
      };
    case "wobble":
      return {
        tilt: 5 * wave(t * 5) * arc,
        squash: 0.38 * wave(t * 6) * arc,
        shift: 3 * wave(t * 5) * arc,
      };
    case "split":
      return { split: arc, open: 0.56 * pulse, brows: arc };

    case "blink":
      return { close: blink(t) };
    case "double-blink":
      return { close: Math.max(blink(t / 0.41), blink((t - 0.53) / 0.47)) };
    case "wink":
      return {
        wink: hold(t, 0.22, 0.33),
        asymmetry: -0.72 * arc,
        tilt: -2.2 * pulse,
        smile: 0.64 * arc,
      };
    case "breathe":
      return { lift: -2.3 * pulse };
    case "look-around":
      return {
        x:
          ease(t / 0.11) - 2 * ease((t - 0.38) / 0.12) + ease((t - 0.8) / 0.13),
        y: -0.48 * hold(t, 0.22, 0.42),
        asymmetry: 0.54 * pulse,
      };
    case "smile":
      return { smile: arc, open: 0, blush: 0.45 * pulse, brows: 0.23 * pulse };
    case "frown":
      return { smile: -arc, open: 0, brows: -0.5 * arc };
    case "think":
      return {
        x: 0.95 * arc,
        y: -arc,
        brows: 0.32 * arc,
        asymmetry: 0.77 * arc,
        tilt: -4 * pulse,
        smile: -0.25 * pulse,
      };
    case "blush":
      return {
        blush: hold(t, 0.31, 0.36),
        smile: 0.85 * arc,
        y: 0.94 * pulse,
        tilt: 3 * pulse,
        lift: 2 * pulse,
      };
    case "skeptical":
      return {
        asymmetry: arc,
        brows: 0.12 * arc,
        close: 0.28 * pulse,
        smile: -0.52 * arc,
        tilt: 4 * arc,
      };
    case "kiss":
      return {
        pucker: hold(t, 0.24, 0.32),
        open: 0,
        smile: 0,
        close: hold(t, 0.35, 0.37),
        blush: 0.84 * pulse,
        lift: -2 * pulse,
      };
    case "yawn":
      return {
        open: hold(t, 0.45, 0.39),
        smile: 0,
        close: hold(t, 0.29, 0.26),
        lift: -3 * pulse,
        brows: 0.6 * pulse,
      };
    case "nod":
      return { lift: (4.8 * wave(t * 3) - 0.7) * arc * (1 - 0.45 * t) };
    case "shake":
      return { shift: 3.6 * wave(t * 4) * arc, tilt: 2.5 * wave(t * 4) * arc };
    case "tilt":
      return { tilt: 5 * pulse };
    case "raise-brows":
      return { brows: arc };
    case "surprise":
      return { brows: arc, open: 0.85 * arc, smile: 0, lift: -2 * arc };
    case "laugh":
      return {
        open: (0.62 + 0.23 * wave(t * 8)) * arc,
        smile: arc,
        close: 0.98 * arc,
        blush: 0.65 * arc,
        lift: 2 * wave(t * 8) * arc,
      };
    case "celebrate":
      return {
        ...(collection === "critters"
          ? { wag: wave(t * 7) * arc, twitch: 0.7 * wave(t * 3) * arc }
          : collection === "bots"
            ? { light: arc * (0.7 + 0.3 * wave(t * 5)), charge: arc }
            : collection === "blobs"
              ? { squash: 0.75 * Math.cos(t * 6 * Math.PI) * arc }
              : {}),
        smile: arc,
        open: 0.54 * arc,
        blush: 0.72 * arc,
        lift: -5 * arc * Math.abs(wave(t * 3)),
        tilt: 3 * wave(t * 4) * arc,
        brows: arc,
      };
    case "sleep":
      return {
        close: arc,
        tilt: 4 * arc,
        lift: 3 * arc,
        open: 0.2 * arc,
        smile: 0,
      };
  }
}
export function cue(input: Motion | Cue): Required<Cue> {
  check(
    typeof input === "string" || (!!input && typeof input === "object"),
    "cue",
  );
  const {
    motion,
    duration,
    delay = 0,
    intensity = 1,
  } = typeof input === "string" ? { motion: input } : input;
  check(motions.includes(motion), "motion");
  return {
    motion,
    delay: bounded(delay, 0, 60000, "delay"),
    duration: bounded(duration ?? durations[motion], 80, 60000, "duration"),
    intensity: bounded(intensity, 0, 1, "intensity"),
  };
}
