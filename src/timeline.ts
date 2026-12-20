import { check } from "./catalog.js";
import { cue, type Motion, type Cue } from "./behavior.js";

export type Step = Motion | Cue;
export type SequenceOptions = { loop?: boolean };

// All positions are in playback milliseconds, so changing speed during a
// sequence leaves its position intact. Loops never schedule additional timers.
export function timeline(
  items: readonly Step[],
  { loop = false }: SequenceOptions = {},
) {
  check(Array.isArray(items) && items.length <= 64, "sequence");
  check(typeof loop === "boolean", "loop");
  let duration = 0;
  const steps = Array.from(items, (item, index) => {
    const value = cue(item);
    const start = duration + value.delay;
    duration = start + value.duration;
    return Object.freeze({ ...value, start, index, end: duration });
  });
  return {
    duration,
    at(elapsed: number) {
      if (
        !duration ||
        !Number.isFinite(elapsed) ||
        elapsed < 0 ||
        (!loop && elapsed >= duration)
      )
        return;
      const time = elapsed % duration;
      const step = steps.find((s) => s.end > time)!;
      return {
        step,
        waiting: time < step.start,
        progress: time / duration,
        phase: Math.max(0, (time - step.start) / step.duration),
      };
    },
  };
}
