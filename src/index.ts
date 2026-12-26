import { drawCompanion } from "./companion.js";
import {
  pixelEyes,
  pixelNoses,
  contour,
  stairs,
  strands,
  tint,
} from "./art.js";
import { fringes, lengths, reflections } from "./hair.js";
import {
  catalog,
  check,
  resolve,
  openMouth,
  closedEyes,
  type Options,
  type Part,
  isCompanion,
} from "./catalog.js";
export * from "./catalog.js";
const seq = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join("");
const group = (transform: string, body: string) =>
  `<g transform="${transform}">${body}</g>`;
const at = (x: number, y: number, body: string) =>
  group(`translate(${x} ${y})`, body);
const scale = (x: number, y: number, body: string) =>
  group(`scale(${x} ${y})`, body);
const pair = (body: string) =>
  body + group("translate(240 0) scale(-1 1)", body);
const radial = (n: number, body: string) =>
  seq(n, (i) => group(`rotate(${(360 * i) / n})`, body));
const p = (d: string, fill = "none", w = 0) =>
  d ? `<path d="${d}" fill="${fill}" stroke-width="${w}"/>` : "";
const e = (x: number, y: number, r: number, h: number, fill: string, w = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${fill}" stroke-width="${w}"/>`;
const dot = (x: number, y: number, r: number, c: string) => e(x, y, r, r, c);
const rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  c: string,
  stroke = 0,
) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke-width="${stroke}"/>`;

const star = "M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10Z";
const heart = "M0 7Q-12 -1 -6 -5Q-3 -8 0 -4Q4 -9 7 -5Q11 -1 0 7Z";
const bolt = "M2 -9L-6 2H-1L-3 10L7 -3H2Z";
export function generateAvatar(o: Options = {}) {
  return draw(o, false);
}

// Motion targets exist only on interactive instances. The original, static
// renderer remains the source of truth for both artwork and saved identities.
export function generateRig(o: Options) {
  return draw({ ...o, animated: false }, true);
}
function draw(o: Options, rigged: boolean) {
  const target = (name: string, art: string) =>
    rigged ? `<g data-rig="${name}">${art}</g>` : art;
  const config = resolve(o);
  const { version, colors: c, style, shape, offset } = config;
  const size = o.size ?? 256,
    id = o.id ?? "av";
  check(Number.isInteger(size) && size >= 16 && size <= 2048, "size");
  check(/^[A-Za-z][A-Za-z0-9_-]{0,60}$/.test(id), "id");
  const modern = version >= 2,
    art = version >= 3,
    fourth = version === 4,
    sketch = style === "sketch",
    soft = style === "soft",
    retro = style === "retro",
    pixel = style === "pixel",
    ink = style === "ink",
    mono = modern && ink,
    white = mono ? "#ffffff" : "#fffdf6",
    pink = mono ? "#bcbcbc" : "#fc766d",
    dots = style === "dots",
    shade = (hex: string) =>
      soft
        ? tint(hex, "#fff1ea", 0.32)
        : retro
          ? tint(hex, "#fdb750", 0.14)
          : sketch
            ? tint(hex, "#fbf2df", 0.3)
            : hex,
    K = soft
      ? tint("#" + c.ink, "#985762", 0.5)
      : sketch
        ? tint("#" + c.ink, "#5a4841", 0.46)
        : mono
          ? "#101010"
          : ink
            ? "#171619"
            : "#" + c.ink,
    S = ink ? white : shade("#" + c.skin),
    H = ink ? K : shade("#" + c.hair),
    A = mono ? "#757575" : ink ? "#4262ed" : "#" + c.accent,
    T = ink ? K : shade("#" + c.shirt),
    B = "#" + c.background;
  const line = (d: string, w = 2) => p(d, "none", w);
  const black = (d: string) => p(d, K);
  const clip = (name: string, b: string) =>
    `<g clip-path="url(#${id}-${name})">${b}</g>`;
  let defs = "";
  function define(name: string, body: string) {
    defs += `<clipPath id="${id}-${name}">${body}</clipPath>`;
  }
  const motion = (name: string, body: string) =>
    rigged
      ? target(name, body)
      : o.animated
        ? `<g class="${id}-${name}">${body}</g>`
        : body;
  const puff = (x: number, y: number, R: number) =>
    at(x, y, radial(9, dot(0, -R * 0.69, R * 0.45, H)) + dot(0, 0, R * 0.8, H));
  const flower = radial(6, dot(0, -5, 4, white)) + dot(0, 0, 4, A);
  function scene() {
    const f = config.features;
    const sceneIndex = (key: "background" | "pattern" | "foreground") =>
      catalog[key].indexOf(f[key]);
    const bg = sceneIndex("background");
    const rays = (n: number) =>
      at(120, 120, radial(n, p("M0 0L-19 -200H26Z", white)));
    const sky = [
      "",
      dot(120, 118, 107, white),
      dot(120, 205, 127, A),
      pair(dot(0, 228, 138, A)),
      rect(0, 0, 120, 240, 0, A),
      p("M0 0L240 240H0Z", white),
      rect(0, 78, 240, 100, 0, white),
      dot(200, 40, 67, white),
      rays(14),
      rect(10, 10, 220, 220, 30, "none", 12),
      rect(0, 133, 240, 110, 0, A),
      p("M0 60Q120 139 240 60V240H0Z", white),
      rect(28, 16, 184, 340, 92, white),
      rect(18, 18, 204, 204, 8, A),
      p("M0 200H40V150H100V100H180V50H240V240H0Z", white),
      p("M0 180L120 0L240 180Z", A),
      at(
        120,
        120,
        seq(6, (l) => e(0, 0, 35 + l * 21, 35 + l * 21, "none", 9)),
      ),
      group("rotate(-45 120 120)", e(120, 120, 151, 64, "none", 14)),
      rect(0, 92, 240, 56, 0, A) + rect(92, 0, 56, 240, 0, A),
      p("M0 0L120 240L240 0Z", white),
      at(120, 240, radial(20, p("M0 0L-20 -300H25Z", A))),
      p("M0 130Q180 2 240 160V240H0Z", white),
      p("M0 180L240 80V240H0Z", A),
      dot(0, 0, 116, A) + dot(240, 240, 124, white),
      pair(puff(0, 160, 63)),
      seq(16, (l) =>
        dot(30 + (l % 4) * 60, 30 + Math.floor(l / 4) * 60, 29, white),
      ),
      at(120, 120, radial(9, e(0, -69, 28, 77, white))),
      p("M120 0L240 120L120 240L0 120Z", white),
      rays(7),
      seq(8, (l) => e(0, 240, 80 + l * 38, 80 + l * 38, "none", 14)),
      "",
    ][bg];
    const pattern = [
      dot(12, 12, 2, K),
      line("M0 24V0H24"),
      line("M8 12H16M12 8V16"),
      e(12, 12, 6, 6, "none", 2),
      line("M7 9L17 14", 3),
      line("M0 24L24 0", 4),
      rect(0, 0, 12, 12, 0, K) + rect(12, 12, 12, 12, 0, K),
      at(12, 12, p(star, K)),
      dot(6, 5, 3, K) + p("M13 18L15 10L20 17Z", K),
      rect(6, 0, 6, 24, 0, K),
      line("M0 6Q12 28 24 6"),
      dot(5, 5, 4, K) + dot(15, 15, 7, K),
      line("M0 12Q6 0 12 12T24 12"),
      p("M12 3L18 12L12 21L6 12Z", K),
      line("M8 8L16 16M8 16L16 8"),
      "",
    ][sceneIndex("pattern")];
    if (pattern)
      defs += `<pattern id="${id}-tile" patternUnits="userSpaceOnUse" width="24" height="24">${pattern}</pattern>`;
    const landscape: Record<string, string> = {
      sunrise:
        dot(168, 84, 48, white) +
        p("M0 105Q44 89 119 121T240 105V240H0Z", A) +
        p("M0 158Q103 198 240 124V240H0Z", K),
      hills:
        p("M0 109Q50 56 136 120T240 80V240H0Z", white) +
        p("M0 167Q76 105 145 146T240 123V240H0Z", A),
      peak:
        p("M0 161L39 66L94 141L183 51L240 130V240H0Z", K) +
        p("M22 108L39 66L62 105L41 94Z", white) +
        dot(212, 37, 19, white),
      moon:
        dot(188, 53, 35, white) +
        dot(175, 41, 33, B) +
        at(38, 66, p(star, white)) +
        at(206, 118, p(star, white)),
      cloud:
        pair(at(0, 73, p("M-5 0Q15 -11 18 2Q37 -8 42 13H-5Z", white))) +
        pair(at(0, 120, p("M-2 0Q9 -9 14 2Q30 -5 29 10H-5Z", white))),
    };
    const background =
      f.background === "transparent"
        ? ""
        : rect(0, 0, 240, 240, 0, B) +
          `<g opacity=".38">${art && Object.hasOwn(landscape, f.background) ? landscape[f.background] : sky}</g>` +
          (pattern
            ? `<g opacity=".13">${rect(0, 0, 240, 240, 0, "url(#" + id + "-tile)")}</g>`
            : "");
    const deco = [
      p(star, white, 1.8),
      radial(5, line("M0 -3V-10", 2.4)),
      p(heart, pink, 2),
      p(bolt, A, 2),
      p("M0 -10L3 -4L10 -3L5 2L6 9L0 6L-7 9L-5 2L-10 -3L-3 -4Z", A, 2),
      e(0, 0, 11, 6, "none", 2) + dot(9, 3, 3, white),
      flower,
      line("M-6 7V-7H6", 4),
      dot(0, 0, 5, white) + line("M3 -4L10 -12M6 1L12 -7"),
      p("M0 -8Q-12 8 0 8T0 -8", mono ? A : "#75bcf2", 2),
      dot(-4, 5, 4, K) + line("M0 5V-9L7 -7", 3),
      e(0, 0, 8, 8, white, 2) + dot(2, -2, 2, A),
      "",
    ][sceneIndex("foreground")];
    const foreground =
      at(27, 92, deco) +
      at(210, 152, scale(0.85, 0.85, deco)) +
      at(35, 163, scale(0.58, 0.58, deco));
    define(
      "crop",
      shape === "circle"
        ? dot(120, 120, 120, K)
        : rect(0, 0, 240, 240, shape === "square" ? 0 : 46, K),
    );
    const anim = o.animated
      ? `<style>@media(prefers-reduced-motion:no-preference){.${id}-blink{transform-box:fill-box;transform-origin:center;animation:${id}B 5s infinite}${modern ? "." + id + "-rear," : ""}.${id}-nod{transform-origin:120px 190px;animation:${id}N 8s ease-in-out infinite}@keyframes ${id}B{0%,43%,47%,100%{transform:scaleY(1)}45%{transform:scaleY(.08)}}@keyframes ${id}N{0%,36%,60%,100%{transform:${modern ? "translateY(0)" : "rotate(0)"}}48%{transform:${modern ? "translateY(-1.5px)" : "rotate(2deg)"}}}}</style>`
      : "";

    return { background, foreground, anim };
  }
  if (isCompanion(config)) {
    const { background, foreground, anim } = scene();
    const character = drawCompanion(config, id, motion, rigged);
    const drawing = background + character.body + foreground;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 240 240" data-collection="${config.collection}" stroke="${K}" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${config.features.species ?? config.features.body} avatar"><defs>${defs}${character.defs}</defs>${anim}${clip("crop", drawing)}</svg>`;
  }
  const f = config.features;
  const i = (key: Part) => catalog[key].indexOf(f[key]);
  const j = i("face");
  const [w, h, a, b] = [
    [60, 67, 48, 30],
    [65, 62, 66, 34],
    [62, 64, 61, 57],
    [63, 66, 51, 13],
    [53, 72, 48, 36],
    [59, 67, 71, 45],
    [57, 66, 68, 5],
    [64, 62, 65, 66],
    [64, 63, 76, 15],
    [59, 68, 44, 6],
    [56, 70, 53, 21],
    [70, 58, 66, 42],
    [61, 64, 58, 30],
    [60, 66, 76, 63],
    [62, 64, 42, 49],
    [66, 67, 48, 39],
  ][j];
  // Fuller temples, a cheek break and a short, flatter chin.
  const cheek = Math.round((w + a) / 2);
  const chin = Math.round(b * 0.8);
  const face = art
    ? contour(w, h, cheek, chin, j)
    : modern
      ? `M0 -${h}C${w * 0.84} -${h} ${w} -44 ${w} -6Q${w} 13 ${cheek} 27C${a} 47 ${chin} ${h} 0 ${h}C-${chin} ${h} -${a} 47 -${cheek} 27Q-${w} 13 -${w} -6C-${w} -44 -${w * 0.84} -${h} 0 -${h}Z`
      : `M0 -${h} C${w * 0.8} -${h} ${w} -42 ${w} -5 C${a} 36 ${b} ${h} 0 ${h} C-${b} ${h} -${a} 36 -${w} -5 C-${w} -42 -${w * 0.8} -${h} 0 -${h}Z`;
  const silhouette = dots
    ? rect(-w, -h, 2 * w, 2 * h, 15 + j * 2, S, 3)
    : p(
        pixel ? stairs(face) : face,
        S,
        soft
          ? 1.35
          : retro
            ? 4
            : pixel
              ? 3.5
              : sketch
                ? 1.65
                : modern
                  ? 2.45
                  : ink
                    ? 2
                    : 3,
      );
  const head = at(120, 121, silhouette);
  // A clipPath must contain the transformed geometry directly.
  define("head", silhouette.replace(" ", ' transform="translate(120 121)" '));
  const shadow = (body: string, alpha = 0.14) =>
    `<g opacity="${alpha}">${body}</g>`;
  const rim = at(
    120,
    121,
    p(
      `M0 ${h}Q${w - 10} ${h - 14} ${w - 9} -9L${w + 16} -5L${w + 12} ${h + 8}Z`,
      K,
    ),
  );
  const shading = art
    ? clip(
        "head",
        (pixel
          ? shadow(rect(120 + w - 10, 72, 15, 113, 0, K))
          : shadow(rim, mono ? 0.075 : soft ? 0.09 : 0.14)) +
          (retro || sketch
            ? shadow(
                seq(15, (n) =>
                  at(
                    120 + w - 22,
                    100 + 5 * n,
                    sketch
                      ? line("M0 16L26 -7", 1.3)
                      : seq(6, (x) => dot(x * 5 + (n % 2) * 2, 0, 1.3, K)),
                  ),
                ),
                0.43,
              )
            : ""),
      ) + (sketch ? at(121, 119, p(face, "none", 0.8)) : "")
    : "";
  const eyeY = 121 + offset,
    gap = Math.round(w * (modern ? 0.39 : 0.43));
  const ear = i("ears"),
    ex = 122 - w,
    ey = 131;
  const ears = pair(
    at(
      ex,
      ey,
      p(
        [
          "M3 -9C-12 -21 -24 6 -6 13Q1 16 6 9",
          "M4 -10C-18 -26 -18 2 -10 11Q-6 25 6 14",
          "M4 -8L-19 -19Q-16 13 3 14",
          "M4 -14C-24 -26 -14 24 2 17",
          "M3 -10Q-19 -16 -15 3Q-7 22 5 10",
          "M3 -8Q-12 -25 -17 -7Q-18 12 4 14",
          "M4 -5Q-11 -13 -10 3Q-5 13 4 8",
          "M4 -13C-25 -22 -23 9 -4 12L4 10",
        ][ear],
        S,
        2.7,
      ) + line("M-9 -3Q-4 -5 -3 4L-6 5", 1.8),
    ),
  );
  const q = i("eyes"),
    u = i("pupils");
  function eye(side: number) {
    const gaze = (art: string) => target(side === -1 ? "left" : "right", art);
    const closed = closedEyes.includes(f.eyes) || (q === 5 && side === 1);
    const pupil = [
      dot(-2, -3, 2, white),
      "",
      dot(-2, -3, 2, white) + dot(2, 1, 1, white),
      p("M-4 -2Q-4 5 3 4Q-2 2 -4 -2", white),
      scale(0.55, 0.55, p(star, white)),
      e(0, 0, 3, 3, "none", 1.6).replace("fill=", 'stroke="white" fill='),
      e(0, 0, 1.4, 6, white),
      p("M0 -5L3 0L0 5L-3 0Z", white),
      scale(0.6, 0.6, p(heart, white)),
      p("M-4 -1H-1V-4H1V-1H4V1H1V4H-1V1H-4Z", white),
      p("M-4 0C-4 -6 5 -5 4 1Q3 5 -1 3Q-4 1 -1 -1L1 0", "none", 1.5).replace(
        "fill=",
        'stroke="white" fill=',
      ),
      dot(2, -3, 2, white) + scale(0.37, 0.4, p(star, white)),
    ][u];
    const eyeShape = [
      "M-10 0C-10 -17 10 -17 10 0C10 16 -10 16 -10 0Z",
      "M-13 0A13 13 0 1 1 13 0A13 13 0 1 1 -13 0",
      "M-14 0Q0 -17 14 0Q0 15 -14 0",
      "M-12 -2L12 1Q0 17 -12 -2",
      "",
      "M-10 1Q-9 -17 8 -8Q15 6 2 10Q-10 11 -10 1",
      "M-12 0H12Q12 11 0 11Q-12 11 -12 0",
      "M-9 0A9 9 0 1 0 9 0A9 9 0 1 0 -9 0",
      "M-7 0C-7 -20 7 -20 7 0C7 20 -7 20 -7 0",
      "M-13 0Q0 -9 13 0Q0 9 -13 0",
      "M-13 -2Q-5 -14 12 0Q1 16 -13 -2",
      "M-11 0Q-11 -15 0 -15T11 0T0 15T-11 0",
      "M-12 -4Q0 -8 12 -4Q0 19 -12 -4",
      "M-12 -3Q5 -15 12 2Q-2 16 -12 -3",
      "M-15 -8Q-7 -3 0 -6Q10 -7 12 2Q-6 16 -15 -8",
      "",
      "M-12 -7L12 1Q-4 17 -12 -7",
      "M-6 0A6 8 0 1 0 6 0A6 8 0 1 0 -6 0",
      "M-6 0Q0 -13 6 0Q0 13 -6 0",
      "M-12 0Q-8 -15 4 -11Q15 -4 10 6Q-2 18 -12 0",
      "",
      "M-12 0Q-3 -12 10 -3Q10 10 -2 9Q-10 8 -12 0",
      "M-12 -5H12V2Q10 10 0 10T-12 2Z",
      "M-12 -1L8 -8Q12 7 -2 9Q-11 9 -12 -1",
      "M-12 -4Q-1 -15 12 0Q-2 18 -12 -4",
      "",
      "M-11 1Q-12 -11 0 -10Q8 -10 12 2Q0 18 -11 1",
      "M-12 -1Q-8 -18 8 -9Q17 4 3 10Q-9 12 -12 -1",
      "M-13 -1Q0 -6 12 2Q-4 12 -13 -1",
      "",
    ][q === 25 ? 26 : q];
    if (pixel && closed) return line(pixelEyes[q === 5 ? 4 : q][2], 3.2);
    if (closed)
      return line(
        f.eyes === "squint"
          ? "M-10 -5L7 0L-10 5"
          : q === 15
            ? "M-11 0Q0 12 11 0"
            : q === 29
              ? "M-12 2Q0 -14 12 2M-8 6L-11 9"
              : q === 20
                ? "M-13 0Q0 -8 13 0"
                : "M-10 2Q0 -11 10 2",
        3.5,
      );
    if (pixel) {
      const [radius, size, lid] = pixelEyes[q];
      const socket = rect(-radius, -size, 2 * radius, 2 * size, 0, white, 2);
      define("eye" + side, socket);
      return (
        socket +
        clip(
          "eye" + side,
          gaze(
            rect(-7, -size, 14, 2 * size, 0, "#" + c.iris) +
              rect(-4, -size, 8, 2 * size - 2, 0, K) +
              (u === 0
                ? rect(-3, -size + 2, 5, 4, 0, white)
                : `<g shape-rendering="geometricPrecision">${scale(0.72, 0.72, pupil)}</g>`),
          ),
        ) +
        line(lid, 3)
      );
    }
    if (art && dots)
      return gaze(
        e(0, 0, 5 + (q % 3), 7 + (q % 5), K) + dot(-1, -3, 1.7, white),
      );
    if (modern && !dots) {
      // Both pupils stay on the local optical axis, even for asymmetric lids.
      // Keep expression in the lids instead of changing the direction of gaze.
      const lid = [
        "",
        "M-9 -6Q0 -14 9 -6",
        "M-12 0Q-1 -13 12 0",
        "M-11 -3L10 -1",
        "",
        "M-8 -7Q0 -11 8 -6",
        "M-11 0H11",
        "M-9 2Q0 14 9 2",
        "",
        "M-11 0Q0 -6 11 0",
        "M-9 -4Q0 -12 9 -4M-5 7Q0 9 5 7",
        "M-12 -7Q0 -18 12 -7",
        "M-11 -4Q0 -8 11 -4",
        "M-11 -3Q4 -13 11 2",
        "M-16 -9Q-9 -4 -4 -6Q6 -8 11 1",
        "",
        "M-12 -7L12 1",
        "",
        "",
        "M-10 -3Q-7 -12 4 -11",
        "",
        "M-12 0Q-3 -12 10 -3",
        "M-12 -5H12",
        "M-12 -1L8 -8",
        "M-12 -4Q-1 -15 12 0",
        "M-13 0Q0 -15 12 2M-11 -3L-16 -9M-6 -6L-8 -13M0 -7L0 -14",
        "",
        "M-10 -5Q-4 -14 7 -9",
        "M-13 -1Q0 -6 12 2M-9 7Q0 12 6 8",
        "",
      ][q];
      define("eye" + side, p(eyeShape, K));
      const iris =
        e(0, 0, retro ? 9 : 7, retro ? 11 : 9, "#" + c.iris) +
        e(0, 0, retro ? 8 : soft ? 5 : 5.6, retro ? 10 : 7, K) +
        (fourth
          ? shadow(p("M-6 2Q0 10 6 2Q4 10 0 9Q-5 9 -6 2", white), 0.46) +
            dot(-2.7, -3.6, 1.8, white)
          : "") +
        (art
          ? retro
            ? p("M0 0L-9 -2L-5 -7Z", white)
            : u === 1
              ? dot(-2, -3, 1.35, white)
              : dot(2, 3, 0.9, white)
          : "") +
        scale(ink ? 0.6 : 0.82, ink ? 0.6 : 0.82, pupil);
      return (
        (ink
          ? gaze(
              clip(
                "eye" + side,
                f.eyes === "tall" ? scale(0.86, 1.35, iris) : iris,
              ),
            )
          : p(eyeShape, white, soft ? 1 : retro ? 3 : 1.7) +
            clip(
              "eye" + side,
              gaze(iris) +
                (art ? shadow(p("M-15 -16H15V0Q1 -10 -15 1Z", K), 0.14) : ""),
            )) +
        (art && !ink && [0, 1, 7, 8, 11, 19].includes(q)
          ? line("M-11 -4Q0 -15 11 -4", soft ? 1.5 : 2.4)
          : "") +
        (fourth && [2, 13, 24].includes(q) && !retro
          ? p("M-11 -2Q-4 -14 10 -4Q-4 -10 -11 -2", K)
          : "") +
        line(lid, retro ? 4 : fourth ? 2.45 : 3)
      );
    }
    if (dots) return gaze(e(0, 0, 4 + (q % 3), 6 + (q % 5), K));
    define("eye" + side, p(eyeShape, K));
    return (
      p(eyeShape, white, 2.1) +
      clip(
        "eye" + side,
        gaze(
          at(
            q === 10 ? side * 5 : side,
            0,
            e(0, 0, 7, 9, "#" + c.iris) + e(0, 0, 5.6, 7, K) + pupil,
          ),
        ),
      ) +
      (f.eyes === "lash"
        ? line("M-11 -4L-15 -9M-7 -7L-9 -13M-3 -8L-4 -14")
        : q === 28
          ? line("M-9 7Q-3 11 4 9", 1.4)
          : "")
    );
  }
  const brow = [
    "M-12 0Q0 -8 11 -1",
    "M-12 2Q-10 -6 12 -2L-10 1",
    "M-12 -1H12",
    "M-12 3Q-7 -11 11 0",
    "M-12 0Q-6 -6 0 -2T12 -2",
    "M-11 1L11 1",
    "M-8 -5Q-2 -10 9 -4",
    "M-12 3Q-2 -3 10 0",
    "M-12 3Q-12 -6 10 -1L6 2",
    "M-9 0L-11 -4M-6 0L-6 -5M-3 -1L2 -4",
    "M-13 0Q-6 -8 12 0L2 1Z",
    "M-5 0Q0 -3 5 0",
    "M-11 2L-8 -3H9V2Z",
    "M-12 0Q-15 -7 -8 -4L10 0",
    "M-11 -4L10 4",
    "M-13 -3Q-5 4 10 0",
    "M-11 0L-6 -5L-1 -1L4 -4L10 -1",
    "M-12 0L-6 -2M0 -3L11 -2",
    "M-13 0L-10 -3M-8 -1L-5 -4M-3 -2L10 0",
    "M-10 4L10 -4",
    "M-14 1Q-7 -8 14 1",
    "M-12 1L-4 -5L11 0",
    "M-10 -3H8M-5 1H11",
    "M-10 1L1 -5L-2 0L10 -2",
  ][i("brows")];
  const eyes = [-1, 1]
    .map((s) =>
      at(
        120 + s * gap,
        eyeY,
        scale(
          -s,
          1,
          (s === 1 && f.marks === "patch"
            ? ""
            : motion(
                "blink",
                modern
                  ? scale(
                      dots
                        ? 0.9
                        : ink
                          ? art
                            ? 0.73
                            : 0.59
                          : soft
                            ? 0.98
                            : retro
                              ? 0.9
                              : 0.77,
                      dots
                        ? 0.9
                        : ink
                          ? art
                            ? 0.78
                            : 0.67
                          : soft
                            ? 0.98
                            : retro
                              ? 0.9
                              : 0.76,
                      eye(s),
                    )
                  : eye(s),
              )) +
            at(
              0,
              -(modern ? 17 : 20) - (q === 27 && s === 1 ? 6 : 0),
              target(
                "brow",
                p(
                  brow,
                  [10, 12].includes(i("brows")) ? K : "none",
                  (modern ? 0.78 : 1) *
                    [3, 4, 6, 3, 3, 2, 4, 1.5][i("brows") % 8],
                ),
              ),
            ),
        ),
      ),
    )
    .join("");
  const nose = at(
    120,
    (modern ? 140 : 141) + offset,
    (art && !dots && !pixel
      ? shadow(p("M0 -9Q0 1 7 2Q3 7 -5 3Z", K), mono ? 0.085 : 0.16)
      : "") +
      (pixel
        ? line(pixelNoses[i("nose")], 2.7)
        : dots
          ? dot(0, 0, 2, K)
          : line(
              [
                modern
                  ? "M1 -13C0 -9 -7 -1 -5 1Q-4 3 3 3"
                  : "M0 -11Q-9 2 -3 3L3 3",
                "M-5 0Q0 5 5 0",
                "M1 -10L-6 2H4",
                "M0 -10Q8 5 -3 2",
                "M-5 1A5 4 0 1 1 4 2",
                modern ? "M-2 -18L-5 1Q-1 5 5 2" : "M-2 -15L-4 0Q0 5 4 1",
                "M0 -7L5 2L0 4",
                "M-4 -2L3 3H-4Z",
                "M-3 1h.1M3 1h.1",
                "M0 -6V2",
                "M-6 0Q0 -3 6 0",
                "M-1 -10C-2 -2 -8 0 1 2",
                "M-8 0Q-9 4 -5 2Q0 6 5 2Q9 4 8 0",
                "M-6 1H5",
                "M-6 2L-3 1M3 1L6 2",
                "M-6 1Q-6 -8 0 -6Q9 -5 4 2Q0 5 -6 1",
              ][i("nose")],
              2.3,
            )),
  );

  const m = i("mouth"),
    d = [
      "M-18 -4Q0 0 18 -4C16 20 -16 20 -18 -4",
      "M-12 -2Q0 10 12 -2",
      "M-16 -4H16Q10 19 -12 8Z",
      "M-8 2Q5 6 13 -4",
      "M-7 0Q0 4 7 0",
      "M-7 2A7 9 0 1 1 7 2A7 9 0 1 1 -7 2",
      "M-16 -2Q-4 -9 16 -1Q2 26 -16 -2",
      "M-13 0Q0 -7 12 0Q0 22 -13 0",
      "M-5 0A5 6 0 1 0 5 0A5 6 0 1 0 -5 0",
      "M-7 2Q-1 -5 6 2M-3 5H3",
      "M-4 -4Q7 -5 0 0Q7 6 -4 5",
      "M-10 0H10",
      "M-11 3Q0 -6 11 3",
      "M-8 1L0 -2L8 2",
      "M-3 0A3 3 0 1 0 3 0A3 3 0 1 0 -3 0",
      "M-5 1Q0 5 5 -1M-10 0L-8 -3",
      "M-16 0Q0 -7 16 0L12 7H-12Z",
      "M-13 -2Q0 12 13 -2M-15 0L-12 -5M15 0L12 -5",
      "M-12 -1L11 -3Q9 13 0 12Q-7 10 -12 -1",
      "M-13 -3H12V6H-13Z",
      "M-12 0Q-9 -5 -5 0T3 0T11 0",
      "M-14 -1Q0 3 14 -5Q12 11 0 10T-14 -1",
      "M-5 3Q-6 -4 1 -4Q6 -4 4 3Z",
      "M-6 0H6",
      "M1 0Q9 2 14 -2",
      "M-10 0Q-5 6 0 0Q5 6 10 0",
      "M-11 -2L16 -6Q9 19 -11 -2",
      "M2 -3Q10 0 2 3",
      "M-12 2Q-9 -8 3 -5Q12 -4 13 3Q0 20 -12 2",
      "M-9 0Q-9 -10 0 -10T9 0T0 12T-9 0",
      "M-10 1L6 -3",
      "M-9 0Q0 6 9 0M-3 6H2",
    ][m];
  const open = openMouth.includes(f.mouth);
  define("mouth", p(d, K));
  const tooth = i("teeth"),
    teeth = [
      rect(-20, -8, 40, 10, 3, white),
      rect(-6, -8, 5, 12, 1, white) + rect(0, -8, 5, 12, 1, white),
      rect(-3, -8, 6, 12, 1, white),
      p("M-10 -5L-6 4L-3 -5M3 -5L6 4L10 -5", white),
      e(0, 7, 9, 6, pink),
      p("M-20 -7H20V2H2L0 -3L-2 2H-20Z", white),
      rect(-16, 4, 32, 12, 2, white),
      p("M-15 -4L10 -6L6 2H-14Z", white),
      scale(0.8, 0.7, p(heart, pink)),
      rect(-20, -7, 40, 11, 2, white) +
        line("M-16 0H16M-5 -2V2M0 -2V2M5 -2V2", 1),
    ][tooth];
  const mouth = at(
    120,
    158 + offset,
    scale(
      fourth ? 0.98 : modern ? 0.88 : 1,
      (modern ? 0.82 : 1) * (h < 62 ? 0.76 : 1),
      open
        ? p(d, K, 3) +
            clip(
              "mouth",
              e(2, 12, 11, 6, pink) +
                (fourth ? shadow(e(0, 8, 4, 1, white), 0.6) : "") +
                teeth,
            )
        : p(d, [8, 14, 22].includes(m) ? K : "none", 2.8),
    ),
  );
  const mr = i("marks");
  const blush = pair(
    at(
      modern ? 120 - Math.round(w * 0.56) : 85,
      139 + offset,
      [
        mono
          ? line("M-6 2L-3 -2M-1 2L2 -2M4 2L7 -2", 1.3)
          : e(0, 0, 9, 5, pink),
        dot(-4, -2, 1.3, K) + dot(2, 2, 1.2, K) + dot(6, -2, 1, K),
        "",
        "",
        "",
        p(star, A),
        line("M-4 3L0 -4M1 3L5 -4"),
        p(heart, pink),
        scale(0.6, 0.6, p(star, mono ? K : white)) +
          dot(8, -5, 2, mono ? K : white),
        dot(0, 0, 4, A),
        "",
        "",
        line("M9 10Q6 13 8 15"),
        dot(0, 0, 4, A) + radial(8, line("M0 6V7", 1)),
        p("M0 -6Q-8 6 0 6T0 -6", mono ? A : "#70c6fe"),
        rect(-10, -3, 19, 6, 3, A),
        "",
        seq(7, (n) => dot(n * 3 - 9, (n * n) % 7, 1, pink)),
        e(0, 0, 10, 6, pink) + line("M-4 2L-2 -2M1 2L3 -2", 1),
        "",
        "",
      ][mr],
    ),
  );
  const marks =
    blush +
    at(
      120,
      139 + offset,
      (
        {
          2: dot(26, -4, 2, K),
          3: group(
            "rotate(-20 32 0)",
            rect(22, -4, 20, 8, 2, white, 1.5) + rect(28, -3, 8, 6, 0, A),
          ),
          4: line("M30 -44L36 -7M29 -15L38 -18"),
          10: rect(-10, -9, 20, 6, 2, pink),
          11: dot(-16, 16, 1.5, K),
          16: at(-37, 1, p(bolt, A)),
          19:
            line(`M-${w} -55Q0 -48 ${gap} -18L${w} -8`, 4) +
            e(gap, -18, 16, 14, K),
        } as Record<number, string>
      )[mr] ?? "",
    );
  const g = i("glasses");
  const lens = [
    modern ? e(0, 0, 20, 20, "none", 2.8) : e(0, 0, 21, 21, "none"),
    rect(-22, -17, 44, 34, 6, "none"),
    "M-25 -18L19 -11Q21 23 -10 14Z",
    "M-19 -11Q-6 -20 16 -12Q28 4 -9 18Q-25 18 -19 -11Z",
    e(0, 0, 21, 14, "none"),
    rect(-22, -13, 44, 26, 2, "none"),
    e(0, 0, 19, 16, "none"),
    "M-12 -17H12L20 -8V9L12 17H-12L-20 8V-8Z",
    "M-22 -13Q0 -23 20 -12Q20 16 0 16T-22 -13Z",
    modern
      ? "M-21 -4L-18 11H18L21 -1M18 11Q0 37 -18 11"
      : "M-18 2H18Q0 30 -18 2Z",
    "M-23 -17Q0 -17 18 -6Q22 18 -5 16Q-22 16 -23 -17Z",
    rect(-21, -7, 42, 16, 6, "none"),
    heart,
    "M-21 0L-11 -17H11L21 0L11 17H-11Z",
    e(0, 0, 18, 18, "none"),
    "M-22 -13H21L16 11Q0 18 -16 11Z",
    "M-20 -10Q0 -20 19 -10V3Q0 31 -20 3Z",
    "M-21 0L0 -18L21 0L0 18Z",
    rect(-21, -18, 42, 36, 13, "none"),
    rect(-21, -14, 42, 30, 8, K),
    "",
  ][g];
  const frame =
    (g !== 12 && g !== 20
      ? lens.startsWith("<")
        ? lens.replace(
            'stroke-width="0"',
            'stroke-width="' +
              [4, 4, 4, 2, 3, 4, 1, 3, 3, 3, 3, 4, 2, 3, 7, 4, 3, 3, 4, 4][g] +
              '"',
          )
        : p(lens, "none", g === 3 ? 2 : 4)
      : scale(2.5, 2.4, p(heart, "none", 1.4))) +
    ([8, 16].includes(g)
      ? line("M-21 -12Q0 -21 20 -12", 6)
      : g === 19
        ? line("M-10 4L-2 -5", 2).replace("fill=", 'stroke="white" fill=')
        : "");
  const temples =
    g === 20 ? "" : pair(line(`M${ex - 5} 120L${120 - gap} ${eyeY - 3}`, 3));
  const glasses =
    g === 20
      ? ""
      : pair(
          at(
            120 - gap,
            eyeY,
            scale(
              (gap - 4) / 22,
              modern ? 0.83 : 1,
              frame +
                (fourth && [0, 1, 2, 3, 4, 5, 8, 14, 15, 16, 18, 19].includes(g)
                  ? shadow(
                      p(
                        "M-15 -4L-9 -11H-5L-14 -1ZM-12 0L-3 -10H-1L-11 2Z",
                        white,
                      ),
                      g === 19 ? 0.64 : 0.42,
                    )
                  : "") +
                (modern
                  ? line(`M-21 -4L${((gap - w - 2) * 22) / (gap - 4)} -1`, 2.5)
                  : line("M-21 -4L-34 -8", 3)),
            ),
          ),
        ) +
        at(
          120,
          eyeY,
          modern ? line("M-6 -1Q0 -6 6 -1", 2.4) : line("M-6 0Q0 -5 6 0", 3),
        );

  const r = i("hair"),
    hat = i("hat");
  const hair = (d: string) => p(d, H, modern ? 2.3 : 3);
  const locks = (n: number, len: number, width: number) =>
    pair(
      seq(n, (k) =>
        at(
          52 - k * 6,
          85,
          seq(Math.ceil((len + k * 8) / width), (l) =>
            e((l % 2) * 4, l * width, width * 0.74, width, H, 1.5),
          ),
        ),
      ),
    );
  const plait = (count: number) =>
    seq(count, (k) =>
      at(
        k % 2 ? 3 : 0,
        k * 11,
        hair("M0 -7Q19 -4 5 13L0 19L-5 13Q-18 -4 0 -7Z") +
          (ink
            ? p(
                k % 2 ? "M-9 0Q-7 6 3 10Q-9 7 -9 0" : "M9 0Q7 6 -3 10Q9 7 9 0",
                white,
              )
            : ""),
      ),
    );
  const back =
    modern && r === 8
      ? pair(at(49, 87, plait(11)))
      : modern && r === 49
        ? at(182, 86, plait(11))
        : modern && r === 28
          ? pair(
              hair(
                "M61 94C8 74 42 167 20 189Q50 200 56 152L53 177Q66 167 61 94Z",
              ),
            )
          : modern && lengths[f.hair]
            ? hair(pixel ? stairs(lengths[f.hair]) : lengths[f.hair])
            : ((
                {
                  1: rect(47, 45, 146, 153, 39, H, 3),
                  4: puff(120, 98, 91),
                  7: at(
                    177,
                    96,
                    hair("M-16 -23Q47 -52 28 30T42 87Q-14 112 -14 23Z"),
                  ),
                  8: locks(2, 112, 11),
                  9: e(120, 45, 37, 29, H, 3),
                  12: pair(
                    seq(6, (k) => dot(59 - (k % 2) * 7, 74 + k * 23, 26, H)),
                  ),
                  13: locks(4, 97, 8),
                  15: pair(e(65, 53, 29, 28, H, 3)),
                  20: pair(
                    p("M68 57Q31 87 51 130L42 169L60 161L62 180L90 142Z", H, 3),
                  ),
                  23: puff(134, 53, 42),
                  25: dot(120, 33, 21, H),
                  27: pair(
                    seq(8, (k) => e(64 - (k % 2) * 10, 66 + k * 18, 27, 28, H)),
                  ),
                  28: pair(e(46, 149, 18, 53, H, 3)),
                  29: locks(5, 73, 6),
                  30: rect(46, 54, 148, 126, 56, H, 3),
                  34: pair(puff(57, 92, 42)),
                  38: hair("M60 66Q30 120 48 216Q99 182 181 219L177 70Z"),
                  39: rect(54, 48, 132, 174, 31, H, 3),
                  41: puff(120, 90, 78),
                  42: pair(
                    seq(7, (k) =>
                      e(52 + 6 * (k % 2), 78 + k * 18, 13, 16, H, 2),
                    ),
                  ),
                  43: pair(puff(50, 70, 34)),
                  44: puff(102, 49, 32),
                  46: pair(hair("M69 68Q60 163 29 159Q55 188 85 155Z")),
                  47: pair(e(62, 119, 19, 66, H)),
                  49: at(
                    180,
                    88,
                    seq(9, (k) => e((k % 2) * 7, k * 14, 13, 12, H, 2)),
                  ),
                } as Record<number, string>
              )[r] ?? "");
  const cap = "M58 123C35 14 207 8 182 124L172 94";
  const bangs = [
    "M58 119Q35 62 91 45Q170 13 187 86L181 122L164 92Q152 98 144 81Q116 101 105 81Q73 104 70 88Z",
    cap + "L130 74L124 94H74Z",
    cap + "L156 78L121 85L92 78L68 93Z",
    "M57 119Q32 61 80 61Q102 27 161 31L149 43L178 34Q198 86 136 84L87 77L70 96Z",
    cap + "Q154 68 80 86Z",
    cap + "Q122 43 68 92Z",
    "M58 124Q24 78 79 53Q172 12 185 85L181 122L156 72Q133 109 57 99Z",
    cap + "Q122 24 68 98Z",
    cap + "L119 55L71 88Z",
    cap + "Q132 89 120 55Q89 90 66 93Z",
    "M60 120L43 64L67 72L55 38L96 60L113 18L133 51L169 29L162 60L195 51L180 117L146 77L124 88L103 69L78 80Z",
    cap + "L169 101H135L129 85L124 101H70Z",
    cap + "Q156 50 131 69T70 93Z",
    cap + "L153 82L140 92L123 68L99 89L73 86Z",
    cap + "L151 60Q89 113 69 84Z",
    cap + "Q151 66 119 74Q85 56 70 93Z",
    cap + "Q156 72 66 89Z",
    cap + "L165 88Q120 44 79 91L69 113Z",
    cap + "Q170 114 142 86Q123 110 112 90Q78 116 66 92Z",
    cap + "Q161 61 128 65L74 79Z",
    cap + "L145 77L153 99L122 74L101 97L92 79L66 102Z",
    cap + "L163 79L149 93L123 77L94 90L82 81Z",
    cap + "L129 82Q95 104 68 90Z",
    cap + "Q120 78 72 94Z",
    cap + "L139 73L145 93L115 77L78 102Z",
    cap + "L127 61Q94 76 72 99Z",
    "M98 65L94 35L107 41L117 16L132 36L143 26L149 66L128 86Z",
    cap + "Q155 98 124 59Q106 97 64 102Z",
    cap + "L120 61L102 89L70 84Z",
    cap + "L136 73L107 71L70 90Z",
    cap + "Q118 107 66 87Z",
    "M59 123C9 -1 223 -19 181 125L161 84Q128 99 68 78Z",
    "M58 119Q35 78 86 60L157 40Q167 61 124 71L69 91Z",
    "M57 115L55 45Q60 31 68 33H166Q183 32 182 51L181 114L168 83H76Z",
    cap + "Q159 33 65 96Z",
    "M59 84Q46 25 133 40L189 54L171 68L197 67Q141 98 90 72Z",
    "M59 120Q15 45 102 49L166 15Q177 63 126 78L73 87Z",
    "M53 102Q44 35 121 35Q190 34 188 102Q110 85 53 102Z",
    cap + "Q203 100 161 151Q166 82 109 66L66 93Z",
    cap + "L124 61L70 91L66 143Z",
    "M106 60Q88 32 125 29Q113 46 149 35Q152 76 106 60Z",
    cap + "Q166 108 143 84Q121 108 93 86L68 96Z",
    cap + "L121 77L72 91Z",
    cap + "Q148 102 118 63Q82 109 66 98Z",
    cap + "Q148 74 105 64L59 107Z",
    "M58 121Q39 83 72 61Q55 16 117 29Q184 13 192 50Q196 81 153 85L76 79Z",
    cap + "Q138 53 99 91Q78 105 56 91L73 82Z",
    cap + "L155 65L157 89L122 66L111 84L94 70L66 95Z",
    cap + "Q120 93 117 50Q106 89 69 91Z",
    cap + "L117 59L73 85Z",
    "",
  ][r];
  const curly = [0, 4, 12, 16, 18, 21, 22, 29, 41, 42].includes(r);
  const lock = fringes[f.hair];
  const couture: Record<string, string> = {
    bob: "M49 129C35 62 56 26 101 29C149 8 199 44 192 119L199 136Q185 130 177 113L168 94L163 97L153 77L154 96Q139 100 117 96L111 85L110 96L82 91L81 79L76 93L65 95Q63 115 45 140Z",
    crop: "M59 122Q46 99 53 73L42 78Q45 57 77 48L64 45Q88 29 112 39Q147 16 179 41L165 42Q197 51 185 82L192 79L181 122L171 89L156 72Q155 85 134 87L141 77Q118 89 92 77L96 83L71 80Z",
    fringe:
      "M59 123Q41 90 61 54Q76 25 120 29C165 15 205 72 181 123L169 91Q157 99 134 96L127 78L128 96Q105 100 86 90L82 80L80 93L68 95Z",
    ponytail:
      "M59 122Q32 61 80 38Q104 22 143 34Q189 39 186 94L181 122L170 88Q148 66 137 62Q122 84 89 88Q105 77 107 70Q81 85 68 85L62 121Z",
    bun: "M59 123C35 70 70 31 109 33Q147 17 176 55Q196 77 181 123L170 93Q149 79 136 62Q116 92 69 88L64 116Z",
  };
  const fringe = pixel
    ? stairs(lock)
    : fourth
      ? (couture[f.hair] ?? lock)
      : lock;
  // A small group of loose hairs follows the temple or crown of the cut.
  const loose =
    !fourth ||
    !lock ||
    coveredByCap() ||
    pixel ||
    (!curly && ![2, 3, 6, 11, 14, 20, 24, 32, 36, 45, 46].includes(r))
      ? ""
      : curly
        ? pair(
            p(
              "M62 65C39 51 35 82 48 78C59 74 47 62 44 71C51 68 51 77 45 75C37 72 46 55 60 71Z",
              H,
              1,
            ),
          )
        : [3, 6, 14, 24, 32, 36, 45, 46].includes(r)
          ? p("M87 54Q104 10 160 23Q113 23 98 57Z", H, 1.2)
          : p(
              "M98 49Q114 25 101 17Q117 19 115 38Q120 18 143 24Q128 26 121 46Z",
              H,
              1.4,
            );

  if (art && fringe) define("fringe", p(fringe, K));
  const grain = sketch
    ? shadow(
        seq(39, (n) =>
          line(
            `M${n * 4 + 32} ${106 - ((n * 31) % 19)}l${29 + (n % 6)} -${55 + ((n * 17) % 38)}`,
            0.86,
          ),
        ),
        0.66,
      )
    : "";
  const texture =
    art && fringe && !coveredByCap()
      ? clip(
          "fringe",
          shadow(p("M32 44Q41 110 207 55V151H28Z", K), 0.2) +
            (pixel
              ? shadow(
                  rect(70, 50, 15, 5, 0, white) + rect(85, 45, 20, 5, 0, white),
                  0.6,
                )
              : shadow(p(strands(r, curly), white), mono ? 0.84 : 0.55) +
                grain),
        )
      : "";
  function coveredByCap() {
    return hat < 20 && ![5, 6, 7, 12, 13, 19].includes(hat);
  }
  const crown = modern
    ? loose +
      hair(fringe) +
      (fourth && fringe && !pixel
        ? clip(
            "fringe",
            shadow(
              curly
                ? seq(13, (n) =>
                    at(
                      48 + n * 12,
                      72 - 29 * Math.sin(n * 0.26) + (n % 3) * 5,
                      p("M-7 6C-11 -7 5 -11 8 -1C0 -9 -6 -2 -7 6Z", white),
                    ),
                  )
                : p(
                    "M39 109Q56 25 121 31Q66 39 39 109M44 120Q74 37 108 45Q69 51 44 120M130 24Q186 25 196 103Q172 41 130 24M144 40Q174 49 177 81Q161 48 144 40",
                    white,
                  ),
              mono ? 0.34 : 0.24,
            ),
          )
        : "") +
      texture +
      (!pixel && (!art || !curly) && reflections[f.hair]
        ? `<g opacity="${ink ? 0.88 : 0.48}">${p(reflections[f.hair], white)}</g>`
        : "")
    : hair(bangs) +
      (curly
        ? seq([0, 4, 41].includes(r) ? 8 : 13, (k) => {
            const t = (k * Math.PI) / ([0, 4, 41].includes(r) ? 7 : 12),
              R = [22, 14, 9, 16, 12][r % 5];
            return e(
              120 + Math.cos(t) * 60,
              87 - Math.sin(t) * (r === 4 ? 43 : 37) + Math.sin(k * 21) * 5,
              R,
              R + 3,
              H,
              1.6,
            );
          })
        : "");
  const sheen = `<g opacity=".23" stroke="white">${curly ? seq(6, (l) => at(59 + l * 21, 70 - 32 * Math.sin(l * 0.62), line("M-5 5Q-4 -5 5 -4", 2.4))) : [5, 26, 32, 35, 36, 40, 50].includes(r) ? "" : line("M76 71Q87 55 113 51M80 76Q88 67 95 65", 2.5)}</g>`;
  const fit = (body: string) =>
    at(120, 121, scale(w / 60, h / 67, at(-120, -121, body)));
  const covered = coveredByCap();
  const tendrils =
    art &&
    !covered &&
    [0, 4, 12, 16, 18, 21, 22, 29, 41, 42].includes(r) &&
    !pixel
      ? pair(
          p("M61 80C43 84 54 102 44 106Q55 106 54 92Q54 86 61 80", H, 1.1) +
            line("M63 91Q45 111 62 113", 1.3),
        )
      : "";
  const front = fit(
    covered && r !== 50
      ? hair(
          cap +
            [
              "Q127 68 69 94Z",
              "L151 95L121 72L67 98Z",
              "Q144 104 86 82L68 93Z",
            ][r % 3],
        )
      : modern
        ? crown + tendrils
        : crown + sheen,
  );
  const beard = i("beard");
  const stache = [
    "",
    "",
    "",
    "M-16 0Q0 -7 16 0L0 -2Z",
    "M0 -3C-10 -10 -17 12 -23 -4Q-24 13 0 2Q24 13 23 -4Q18 7 0 -3",
    "M-19 4L-6 -5L0 -2L6 -5L19 4L1 1Z",
    "",
    "",
    "",
    "",
    "",
    "",
    modern
      ? "M-22 8Q-19 -9 -1 -3L0 1L1 -3Q19 -9 22 8Q13 3 0 3Q-13 3 -22 8"
      : "M-20 8Q-21 -10 0 -3Q22 -10 20 8Q0 0 -20 8",
    "M-17 18V2Q0 -13 17 2V18L12 12V3H-12V12Z",
    "M-15 0Q-7 -6 -2 -1Q6 -6 15 0L4 -1Z",
    "M-13 3Q-7 -7 0 -2Q7 -7 13 3L0 0Z",
    "M-22 -4Q-25 6 -19 4Q-7 -9 0 -1Q8 -9 19 4Q25 6 22 -4Q25 14 0 2Q-25 14 -22 -4",
    "",
    "M-16 2V-3H16V2Z",
    "M-14 2Q-14 -7 0 -1Q14 -7 14 2Z",
    "",
    "",
    "M-9 -4H9V2H-9Z",
    "M-17 -2L-29 -6Q-10 10 0 0Q10 10 29 -6L17 -2L6 -5L0 -2L-6 -5Z",
    "",
  ][beard];
  const jaw = (
    {
      0: "M58 131Q120 218 182 131V195H58Z",
      1: "M58 110Q77 174 99 158Q120 190 141 158Q169 169 182 110V206H58Z",
      2: "M103 169L120 176L137 169L132 193H108Z",
      6: "M112 175L120 184L128 175Z",
      7: "M58 119Q120 235 182 119V200H58Z",
      9: "M56 100H70V153L56 147ZM184 100H170V153L184 147Z",
      10: "M88 166L115 180L120 172L125 180L152 166L123 197Z",
      11: "M61 130L113 176L120 169L127 176L179 130V164L144 208L120 189L97 208L61 163Z",
      15: "M99 152L109 180H131L141 152V196H99Z",
      17: "M62 128Q120 223 178 128L165 185Q119 246 75 185Z",
      18: "M93 149L102 173H138L147 149L144 192H96Z",
      19: "M85 162Q120 193 155 162L145 191H95Z",
      20: "M109 175H131V187H109Z",
      21: "M83 164Q120 188 157 164L120 207Z",
    } as Record<number, string>
  )[beard];
  const beardCut =
    art && beard === 11
      ? "M61 128Q79 175 108 172L120 180L131 171Q166 171 179 128L169 179Q157 199 139 204L120 190L102 204Q69 190 61 161Z"
      : jaw;
  const facial =
    at(
      120,
      (modern ? 150 : 151) + offset,
      modern ? scale(1, 0.72, p(stache, H, 1)) : p(stache, H, 1),
    ) +
    (beard === 8
      ? clip(
          "head",
          seq(38, (k) => dot(75 + ((k * 43) % 90), 164 + ((k * 7) % 25), 1, H)),
        )
      : jaw
        ? [11, 17, 21].includes(beard)
          ? fit(p(beardCut, H, 2))
          : clip(
              "head",
              `<g opacity="${beard === 0 ? 0.45 : 1}">${fit(p(jaw, H))}</g>`,
            )
        : "");

  const moon = p("M2 -8A8 8 0 1 0 8 4Q-4 6 2 -8", A);
  const jewel = pair(
    at(
      ex - 5,
      ey + (ear === 6 ? 6 : 11),
      ((body) =>
        [
          "hoop",
          "drop",
          "star",
          "chain",
          "triangle",
          "moon",
          "flower",
          "bolt",
          "diamond",
          "bar",
        ].includes(f.jewelry)
          ? target("jewel", body)
          : body)(
        [
          e(0, 6, 6, 8, "none", 2.5),
          dot(0, 0, 3, K),
          line("M0 0V6") + e(0, 9, 3, 5, A),
          p(star, A, 1),
          line("M-8 -14L-2 -15", 4),
          dot(0, 1, 3, K) + dot(-5, -4, 2, K),
          e(0, 2, 4, 4, white, 1.5),
          seq(4, (l) => e(0, l * 4, 2, 3, "none", 1)),
          p("M0 0L6 10H-6Z", A, 2),
          moon,
          flower,
          p(bolt, A),
          p("M0 -4L5 2L0 10L-5 2Z", white, 1.5),
          e(0, 1, 6, 6, K),
          rect(-2, -2, 4, 14, 2, A, 1),
          p("M-5 -3Q-18 -26 -2 -25Q6 -23 3 -9L-1 -8Q1 -22 -7 -17L-2 -5Z", A, 2),
          "",
        ][i("jewelry")],
      ),
    ),
  );
  const clothingLine = (d: string, width: number) =>
    `<g stroke="${white}">${line(d, width)}</g>`;
  const headphones =
    line("M44 121C28 4 212 4 196 121", 9) +
    (fourth ? clothingLine("M46 96C53 17 187 17 194 96", 1.3) : "") +
    pair(
      rect(37, 103, 23, 48, 9, A, 3) +
        rect(34, 112, 11, 30, 5, T, 3) +
        (fourth ? clothingLine("M39 118v13M48 109h4", 1.7) : ""),
    );
  const capart = (d: string) => p(d, A, 3);
  const hatArt = [
    rect(51, 26, 138, 68, 33, A, 3) +
      rect(47, 73, 146, 23, 8, T, 3) +
      seq(13, (k) => line(`M${59 + 10 * k} 79v10`, 1.5)),
    capart("M53 85Q50 22 120 22Q190 22 187 85Z") +
      p("M52 82H184L213 98H131Z", T, 3) +
      dot(120, 51, 10, white),
    capart("M56 85Q0 24 122 26Q196 23 185 70Z") + line("M102 25L97 15", 6),
    capart("M63 74L81 25L120 38L164 25L178 74Z") + rect(32, 66, 176, 15, 7, K),
    capart("M39 97L70 36H166L202 97Z") + line("M57 69H185", 7),
    capart("M77 69L64 25L99 45L120 13L141 45L176 25L163 69Z") +
      dot(120, 53, 7, white),
    capart("M84 60L121 6L155 60Z") +
      dot(120, 10, 9, T) +
      line("M98 41L130 28", 6),
    at(
      67,
      63,
      p("M0 0L-25 -22Q-42 5 -25 22L0 0L25 -22Q42 3 25 22Z", A, 3) +
        dot(0, 0, 10, T),
    ),
    capart("M53 77H183L211 93H50Z"),
    rect(60, 27, 120, 56, 8, white, 3) +
      rect(56, 60, 128, 20, 2, T) +
      rect(27, 75, 186, 12, 6, white, 3),
    capart(
      "M64 74L81 22Q120 44 159 22L176 74Q227 38 211 71Q120 117 29 71Q13 38 64 74Z",
    ),
    p("M61 79Q18 14 120 29Q222 14 179 79Z", white, 3) +
      rect(56, 67, 128, 16, 6, T, 3),
    (mono
      ? clothingLine("M69 69Q120 28 171 69", 4)
      : line("M69 69Q120 28 171 69", 5)) +
      seq(5, (n) =>
        at(80 + n * 20, 54 - Math.sin(n * 0.78) * 13, p(star, A, 2)),
      ),
    line("M53 99Q119 9 187 99", 13) +
      (mono ? clothingLine("M53 99Q119 9 187 99", 9) : ""),
    capart("M53 96Q25 23 117 22Q211 23 186 96Q125 67 53 96") +
      line("M71 37L126 79L171 38"),
    capart("M41 94Q55 18 115 18Q185 18 199 97Q121 63 41 94") +
      at(172, 70, flower),
    capart("M47 116C-3 -17 243 -17 193 116L158 72L84 72Z") +
      pair(at(50, 87, flower)),
    rect(64, 50, 112, 32, 5, K) +
      p("M25 42L120 11L215 42L120 70Z", K) +
      line("M191 48V98", 3) +
      dot(191, 98, 6, A),
    capart("M79 65L86 16H152L160 65Z") + line("M119 18Q168 9 172 66", 5),
    headphones,
    "",
  ][hat];
  const neck = i("neck"),
    nw = [23, 32, 17, 28, 30, 20, 25, 24][neck];
  const width = Math.round(nw * 0.7);
  const trunk = modern
    ? p(
        `M${120 - width} 138Q${122 - width} 188 96 195L79 203Q119 237 161 203L144 195Q${118 + width} 188 ${120 + width} 138Z`,
        S,
        2.2,
      ) +
      p(
        `M${120 - width} 152H${120 + width}L${119 + width} 172Q119 174 ${119 - width} 190Z`,
        K,
      )
    : p(
        `M${120 - nw} 154V${[194, 191, 201, 187, 190, 207, 192, 198][neck]} L70 222Q120 ${[240, 221, 233, 210, 239, 226, 217, 243][neck]} 170 222L${120 + nw} 193V154Z`,
        S,
        3,
      ) + p(`M${121 - nw} 165H${119 + nw}V183L${121 - nw} 200Z`, K);
  const body = p(
    pixel
      ? "M15 245V230H25V220H40V210H65V205H80V195H95V205H105V210H135V205H145V195H160V205H175V210H200V220H215V230H225V245Z"
      : modern
        ? "M14 246C24 208 58 207 92 194C99 211 137 216 148 194C187 209 215 204 226 246Z"
        : "M26 246Q36 204 91 196Q120 227 149 196Q204 204 214 246Z",
    T,
    3,
  );
  define("shirt", body);
  const collar = pair(p("M92 191L120 211L94 226L81 199Z", white, 2.4));
  const zip = line("M120 210V242", 3);
  const stripes = seq(4, (n) => rect(0, 210 + n * 10, 240, 4, 0, white));
  const hoodie = pair(
    p("M120 222Q29 209 71 185L93 181Q80 199 120 214Z", T, 3) +
      line("M96 215L92 235", 4) +
      dot(96, 215, 3, white),
  );
  const bowtie =
    p("M120 216L99 205V229L120 216L141 205V229Z", A, 2) + dot(120, 216, 5, K);
  const wardrobeArt = [
    hoodie,
    line("M87 199Q120 235 153 199", 4),
    clip("shirt", stripes),
    collar +
      (mono
        ? clothingLine("M120 212V226", 2) + dot(125, 219, 1.7, white)
        : line("M120 212V226")),
    pair(p("M66 204L91 196L120 240L74 228L86 219Z", K, mono ? 2 : 0)),
    pair(p("M60 209Q57 233 76 241H40Z", S, 2)),
    rect(87, 190, 66, 28, 8, T, 3),
    zip +
      dot(126, 218, 2, mono ? white : K) +
      dot(126, 231, 2, mono ? white : K),
    pair(rect(76, 201, 13, 39, 4, A, 2) + dot(82, 218, 4, K)) +
      rect(74, 221, 92, 24, 3, A, 2),
    pair(p("M74 202L120 231L95 198Z", white, 2)),
    hoodie + zip,
    rect(78, 191, 84, 27, 12, A, 3) + rect(139, 206, 16, 40, 3, A, 2),
    p("M89 196L120 232L151 196Q120 211 89 196", S, 3),
    clip("shirt", pair(line("M39 207L77 240M47 202L84 234", 4))),
    clip(
      "shirt",
      seq(55, (l) => dot((l * 17) % 231, 203 + ((l * 19) % 41), 3, white)),
    ),
    zip + rect(115, 210, 10, 10, 3, A, 2),
    clip("shirt", pair(line("M65 193L88 242", 2))),
    collar,
    clip(
      "shirt",
      seq(16, (l) => line(`M${38 + l * 11} 201l4 40`, 1)),
    ),
    pair(p("M84 200L120 241L69 232Z", A, 2)),
    bowtie,
    collar + bowtie + zip,
    clip(
      "shirt",
      stripes + seq(14, (l) => rect(40 + l * 12, 202, 3, 40, 0, K)),
    ),
    pair(line("M87 200L115 240", 6)) + dot(120, 233, 3, white),
    line("M91 196Q119 251 149 196") + dot(120, 224, 6, A),
  ][i("shirt")];
  // Separate garment seams and pins from a solid black shirt.
  const clothing = (art: string) =>
    mono ? `<g stroke="${white}">${art}</g>` : art;
  const seams = modern
    ? clip(
        "shirt",
        pair(
          p(
            "M42 220Q52 228 54 242L51 242Q50 230 42 220M47 217L57 229Q55 222 47 217",
            ink ? white : K,
          ),
        ),
      )
    : "";
  const tailored: Record<string, string> = {
    hoodie: pair(
      p("M120 218Q80 199 92 181C56 178 46 202 70 211L96 220L85 206Z", T, 2.4) +
        line("M96 214L93 237", 2.4) +
        dot(96, 214, 3, white) +
        rect(91, 233, 4, 6, 1, white),
    ),
    blazer:
      p("M88 195L120 243L152 195Q120 222 88 195Z", white, 2) +
      pair(
        p("M90 190L120 244L70 216L81 211L69 204Z", T, 2.4) +
          line("M78 205L89 210", 1),
      ),
    scarf:
      p(
        "M81 187Q120 204 159 187Q170 201 159 218Q119 228 80 216Q73 197 81 187Z",
        A,
        2.6,
      ) +
      line("M82 201Q120 216 160 193M88 213Q117 221 159 206", 1.7) +
      p("M147 214L162 210L174 240H152Z", A, 2),
    jacket:
      pair(
        p("M68 203L91 184L119 221L108 241Z", T, 2.5) +
          line("M79 201L108 230M62 227L78 230", 2),
      ) + zip,
    turtleneck:
      rect(86, 189, 68, 27, 6, T, 2) +
      seq(11, (n) => line(`M${92 + 5.5 * n} 194v17`, 1.2)),
    collar:
      collar +
      zip +
      dot(125, 220, 1.6, mono ? white : K) +
      dot(125, 234, 1.6, mono ? white : K),
  };
  const folds = clip(
    "shirt",
    shadow(
      pair(p("M14 241Q35 212 76 202L55 220Q42 219 41 244Z", mono ? white : K)),
      0.16,
    ),
  );
  const stitching =
    fourth &&
    ["crew", "sweater", "hoodie", "polo", "jacket"].includes(f.shirt) &&
    !pixel
      ? clip(
          "shirt",
          shadow(
            pair(
              clothingLine("M54 217Q66 223 65 240M58 215Q70 220 70 240", 1.4),
            ),
            0.64,
          ),
        )
      : "";
  const wardrobe =
    stitching +
    (fourth
      ? clip(
          "shirt",
          pixel
            ? shadow(pair(rect(48, 221, 13, 20, 0, white)), 0.23)
            : shadow(
                pair(
                  p(
                    "M28 247Q44 202 88 199Q58 210 51 243ZM62 244Q69 222 62 213Q77 227 74 244Z",
                    white,
                  ),
                ),
                0.22,
              ) +
                shadow(
                  pair(p("M87 186Q115 216 120 222V209L100 187Z", K)),
                  0.19,
                ),
        )
      : "") +
    (art ? folds : "") +
    seams +
    (art && Object.hasOwn(tailored, f.shirt)
      ? f.shirt === "collar"
        ? tailored[f.shirt]
        : clothing(tailored[f.shirt])
      : [3, 5, 9, 12, 17].includes(i("shirt"))
        ? wardrobeArt
        : clothing(wardrobeArt));
  const extra = i("extra");
  const accessory = [
    e(0, 0, 7, 7, A, 2),
    flower,
    rect(-10, -5, 20, 10, 3, white, 2),
    p("M-10 -5H10V6L0 10L-10 6Z", T, 2),
    p(heart, A),
    p(star, A),
    moon,
    p(bolt, A, 1),
    "",
    "",
    "",
    p("M-6 10V-9H6V10L0 4Z", A),
    "",
    "",
    p("M-5 6Q-10 -6 8 -8Q8 6 -5 6", mono ? A : "#7bc566", 1),
    "",
    "",
    "",
    p("M-10 -4H10L3 6H-3Z", A, 2),
    dot(0, 0, 9, A) +
      dot(-3, -2, 1, K) +
      dot(3, -2, 1, K) +
      line("M-4 1Q0 7 4 1", 1.5),
    "",
  ][extra];
  const details =
    (
      {
        8: headphones,
        9: pair(line("M70 203L78 240", 8)),
        10: bowtie,
        12: seq(15, (n) =>
          dot(86 + 5 * n, 201 + Math.sin(n * 0.224) * 19, 3, white),
        ),
        13: pair(rect(69, 191, 22, 44, 10, K) + rect(62, 202, 12, 23, 6, A)),
        15: line("M90 197L120 228L150 197", 5) + dot(120, 228, 10, A),
        16: rect(96, 190, 48, 8, 3, K) + dot(120, 195, 5, A),
        17: line("M88 196Q112 226 157 199L146 241", 12),
      } as Record<number, string>
    )[extra] ?? at(165, 226, accessory);

  const { background, foreground, anim } = scene();
  const dark = !ink && parseInt(c.skin.slice(0, 2), 16) < 120;
  // Reserve space inside a dense beard for the mouth, including at the
  // maximum feature offset. Closed expressions still read on black hair.
  const lipSpace =
    modern && [1, 11, 15, 17, 18, 19, 21].includes(beard)
      ? at(120, 158 + offset, open ? e(0, 3, 17, 11, S) : e(0, 1, 14, 6, S))
      : "";
  if (rigged) define("aperture", '<path data-rig="aperture"/>');
  const reactions = rigged
    ? at(
        120,
        158 + offset,
        `<g data-rig="expression" data-mouth="${f.mouth}" opacity="0">` +
          (lipSpace ? e(0, 2, 17, 11, S) : "") +
          `<path data-rig="pucker" d="M-3 -6C5 -8 6 -1 0 0C6 1 5 8 -3 6" fill="none" stroke-width="2.5"/><path data-rig="lips" fill="none" stroke-width="2.5"/><path data-rig="creases" fill="none" stroke-width="1.8"/>` +
          clip(
            "aperture",
            `<path data-rig="tongue" fill="${pink}" stroke-width="0"/>` +
              target("bite", teeth),
          ) +
          "</g>",
      )
    : "";
  const cheeks = rigged
    ? `<g data-rig="cheeks" opacity="0">` +
      clip(
        "head",
        pair(
          at(
            120 - gap - 7,
            eyeY + 17,
            e(0, 0, 10, 5, pink) + line("M-5 1l2 -3M-1 2l2 -4M3 2l2 -3", 1.3),
          ),
        ),
      ) +
      "</g>"
    : "";
  const expression =
    cheeks + eyes + nose + lipSpace + target("mouth", mouth) + reactions;
  const portrait =
    ears +
    temples +
    head +
    shading +
    (fourth
      ? clip(
          "head",
          pixel
            ? shadow(
                pair(rect(120 - gap - 13, eyeY + 14, 11, 5, 0, pink)),
                0.45,
              )
            : shadow(
                pair(
                  at(
                    120 - gap - 8,
                    eyeY + 16,
                    p(
                      "M-14 3Q-9 -6 10 -3Q17 2 6 5Q-10 9 -14 3Z",
                      mono ? K : "#ed5363",
                    ),
                  ),
                ),
                mono ? 0.065 : 0.23,
              ) +
                shadow(
                  at(
                    120,
                    121,
                    p(
                      `M-${w} 10Q-${w - 3} 56 12 ${h}Q-${w} ${h + 7} -${w} 10Z`,
                      mono ? K : "#732941",
                    ),
                  ),
                  0.14,
                ) +
                shadow(
                  pair(
                    at(
                      120 - gap - 8,
                      eyeY + 15,
                      p("M-9 3L-4 -2L-7 3ZM-4 3L1 -2L-2 3Z", mono ? K : white),
                    ),
                  ),
                  0.56,
                ) +
                shadow(
                  at(120, 158 + offset, p("M-8 12Q1 15 8 11Q2 18 -8 12", K)),
                  0.24,
                ),
        )
      : "") +
    (art && soft
      ? clip(
          "head",
          shadow(
            pair(at(120 - gap - 9, eyeY + 16, e(0, 0, 13, 7, "#ff8192"))),
            0.27,
          ),
        )
      : "") +
    (art && !covered && fringe
      ? clip("head", shadow(at(2, 4, fit(p(fringe, K))), mono ? 0.1 : 0.18))
      : "") +
    (art && g !== 20 ? clip("head", shadow(at(1, 3, glasses), 0.12)) : "") +
    (f.marks === "patch" ? "" : marks) +
    facial +
    (dark
      ? '<g stroke="#100910">' +
        expression.replaceAll('fill="' + K + '"', 'fill="#100910"') +
        "</g>"
      : expression) +
    (f.marks === "patch" ? clip("head", marks) : "") +
    jewel +
    target("fringe", front) +
    glasses +
    fit(hatArt) +
    (modern && extra === 8 ? fit(headphones) : "");
  // Rear hair and anything anchored to the ears must follow the same lift.
  const headLayer = (art: string) =>
    group(
      version >= 3
        ? `translate(120 116) scale(${soft ? 0.96 : retro ? 0.94 : 0.9} ${Math.min(0.95, 65 / h)}) translate(-120 -121)`
        : "translate(120 112) scale(.8 .92) translate(-120 -121)",
      art,
    );
  const drawing =
    background +
    (modern
      ? motion("rear", headLayer(fit(back)))
      : target("rear", fit(back))) +
    trunk +
    target("shoulders", body + wardrobe) +
    motion("nod", modern ? headLayer(portrait) : portrait) +
    target("accessory", modern && extra === 8 ? "" : clothing(details)) +
    foreground;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 240 240" stroke="${K}" stroke-linecap="${pixel ? "square" : "round"}" stroke-linejoin="${pixel ? "miter" : "round"}"${pixel ? ' shape-rendering="crispEdges"' : ""} role="img" aria-label="Illustrated portrait"><defs>${defs}</defs>${anim}${clip("crop", drawing)}</svg>`;
}
