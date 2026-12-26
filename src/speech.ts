import { check } from "./catalog.js";

// Timings use media seconds. Optional hand-authored tracks can come from TTS.
export type Viseme = {
  at: number;
  open: number;
  round?: number;
  smile?: number;
};
export function speechTrack(points: readonly Viseme[]) {
  check(points.length > 0 && points.length <= 36000, "speech length");
  const track = points.map(({ at, open, round = 0, smile = 0 }, i) => {
    check(
      [at, open, round, smile].every(Number.isFinite) &&
        at >= 0 &&
        (!i || at > points[i - 1].at) &&
        open >= 0 &&
        open <= 1 &&
        round >= 0 &&
        round <= 1 &&
        Math.abs(smile) <= 1,
      "speech cue",
    );
    return { at, open, round, smile };
  });
  return (seconds: number) => {
    let lo = 0,
      hi = track.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (track[mid].at <= seconds) lo = mid + 1;
      else hi = mid;
    }
    const a = track[lo - 1],
      b = track[lo];
    if (!a || (!b && seconds > a.at + 0.05)) return {};
    const t = b ? (seconds - a.at) / (b.at - a.at) : 0;
    const mix = (x: number, y = x) => x + (y - x) * t;
    return {
      open: mix(a.open, b?.open),
      smile: mix(a.smile, b?.smile),
      pucker: mix(a.round, b?.round),
    };
  };
}
// Read a short clip separately so normal playback, seeking and volume are untouched.
export async function analyzeSpeech(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  check(
    response.ok &&
      Number(response.headers.get("content-length") || 0) <= 16 * 1024 * 1024,
    "audio source",
  );
  check(response.body, "audio body");
  const reader = response.body.getReader();
  const chunks: BlobPart[] = [];
  let bytes = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    bytes += chunk.value.byteLength;
    if (bytes > 16 * 1024 * 1024) {
      await reader.cancel();
      throw new RangeError("Audio exceeds 16 MiB");
    }
    chunks.push(chunk.value);
  }
  const data = await new Blob(chunks).arrayBuffer();
  signal.throwIfAborted();

  const audio = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(
    data,
  );
  signal.throwIfAborted();
  check(audio.duration <= 300, "audio duration");
  const channels = Array.from({ length: audio.numberOfChannels }, (_, i) =>
    audio.getChannelData(i),
  );
  const points: Viseme[] = [];
  // Use the loudest channel per frame so panned or out-of-phase voices survive.
  for (let i = 0; i < audio.length; i += 640) {
    let sum = 0,
      edges = 0;
    for (const samples of channels) {
      let power = 0,
        crossings = 0;
      for (let j = i; j < Math.min(i + 640, samples.length); j++) {
        power += samples[j] ** 2;
        if (j > i && samples[j] * samples[j - 1] < 0) crossings++;
      }
      if (power > sum) {
        sum = power;
        edges = crossings;
      }
    }
    const open = Math.min(1, Math.max(0, (Math.sqrt(sum / 640) - 0.008) * 7));
    points.push({
      at: i / audio.sampleRate,
      open,
      round: edges < 25 ? open * 0.35 : 0,
      smile: edges > 75 ? open * 0.4 : 0,
    });
  }
  return speechTrack(points);
}
