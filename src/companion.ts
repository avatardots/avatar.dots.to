import type { Character } from "./catalog.js";
import {
  at,
  scale,
  pair,
  p,
  oval,
  dot,
  box,
  alpha,
  g,
  heart,
  star,
  bolt,
  mirror,
  type Layer,
} from "./vector.js";
import { critter } from "./critters.js";
import { shells, silhouettes } from "./shells.js";
import { tint } from "./art.js";
const white = "#fffcf2",
  pink = "#ff7786";
export function drawCompanion(
  config: Character,
  id: string,
  motion: Layer,
  rigged: boolean,
) {
  const hidden = new Set([
    "lid",
    "cheeks",
    "expression",
    "split",
    "scan",
    "charge",
    "lamp",
    "brow",
  ]);
  const rig: Layer = (name, art) => {
    const effect = hidden.has(name);
    if (!rigged) return effect ? "" : art;
    return `<g data-rig="${name}"${effect ? ' opacity="0"' : ""}>${art}</g>`;
  };
  const { collection, features: f, colors, style, offset } = config;
  const bot = collection === "bots",
    pet = collection === "critters",
    ink = style === "ink",
    soft = style === "soft";
  const c = ink
    ? white
    : soft
      ? tint("#" + colors.skin, white, 0.28)
      : "#" + colors.skin;
  const k = ink ? "#101010" : "#" + colors.ink;
  const a = ink ? "#949494" : "#" + colors.accent,
    w = soft ? 2 : ink ? 4 : 3.6;
  const iris = "#" + colors.iris;
  const face = bot && f.panel !== "light" ? iris : k;
  const material = ink ? k : tint(c, k, 0.34);
  let defs = "",
    back = "",
    base = "",
    trim = "",
    snout = "",
    front = "";
  if (pet) {
    const layers = critter(f, c, a, k, w, id, rig);
    defs = layers.defs;
    back = layers.back;
    base = layers.head;
    front = layers.front;
    snout = layers.snout;
  } else {
    const path = (bot ? shells : silhouettes)[f.body!];
    defs = `<clipPath id="${id}-shell"><path d="${path}"/></clipPath>`;
    const clip = (art: string) => `<g clip-path="url(#${id}-shell)">${art}</g>`;
    const highlight = alpha(
      ink ? 0.05 : 0.48,
      p(path, white) + at(0, 7, p(path, c)),
    );
    const shade = alpha(
      ink ? 0.13 : 0.24,
      p(path, k) + at(-3, -10, p(path, c)),
    );
    // Keep shaded and reflective bands inside the actual outline.
    base = p(path, c) + clip(shade + highlight) + p(path, "none", w);
    if (bot) {
      const antenna: Record<string, string> = {
        orb: p("M0 -46V-84", "none", 5) + dot(0, -88, 9, a, w),
        spring:
          p("M0 -47L-5 -62L5 -70L-5 -78L5 -86", "none", 3.5) +
          dot(5, -89, 8, a, w),
        twin: pair(p("M-12 -38L-42 -82", "none", 4) + dot(-42, -82, 7, a, w)),
        radar:
          p("M0 -50V-87", "none", 4) +
          g(
            "rotate(-24 0 -82)",
            p("M-18 -86Q0 -53 18 -86Z", a, w) +
              p("M0 -95V-85", "none", 2) +
              dot(0, -95, 5, k),
          ),
        fins: pair(p("M-40 -35L-62 -81Q-27 -82 -21 -34Z", a, w)),
        none: "",
      };
      const sides: Record<string, string> = {
        disc: dot(-74, 0, 21, material, w) + dot(-76, 0, 12, a, 2),
        pad: box(-91, -24, 31, 48, 11, a, w) + p("M-84 -12V12", "none", 3),
        wings: p("M-63 -15L-102 -30L-84 10L-54 15Z", a, w),
        vents:
          box(-91, -15, 28, 33, 6, material, w) +
          p("M-86 -7H-70M-86 0H-70M-86 7H-70", "none", 2.4),
        bolts: dot(-77, 0, 13, a, w) + p("M-85 0H-70", "none", 3),
        none: "",
      };
      const badge: Record<string, string> = {
        bolt: p(bolt, a, 2),
        heart: p(heart, a, 2),
        star: p(star, a, 2),
        bars:
          box(-11, -3, 6, 7, 2, k) +
          box(-2, -6, 6, 10, 2, k) +
          box(7, -9, 6, 13, 2, k),
        power: dot(0, 0, 7, a, 2.4) + p("M0 -8V-1", "none", 3),
        none: "",
      };
      const screen = (
        {
          dark: "#211e39",
          light: white,
          lagoon: "#143e44",
          plum: "#472447",
        } as Record<string, string>
      )[f.panel!];
      back =
        rig("antenna", antenna[f.antenna!]) +
        pair(sides[f.side!]) +
        pair(
          box(-40, 37, 29, 44, 13, material, w) + box(-45, 72, 37, 15, 7, c, w),
        );
      const lcd = box(-54, -34, 108, 68, 24, screen, w);
      trim =
        lcd +
        alpha(
          0.1,
          p("M-47 -18Q-43 -31 -29 -31H28Q41 -30 46 -20Q-11 -24 -47 -3Z", white),
        ) +
        rig("scan", alpha(0.8, box(-48, -2, 96, 4, 2, face))) +
        at(0, 44, scale(0.75, badge[f.insignia!])) +
        pair(dot(-24, 40, 2.3, k)) +
        rig("lamp", box(-25, -45, 50, 5, 2.5, iris)) +
        rig(
          "charge",
          box(-24, -47, 48, 9, 4, white, 1.4) + box(-21, -45, 42, 5, 2, iris),
        );
    } else {
      const fingers = oval(-85, 16, 12, 17, c, w);
      const arms: Record<string, string> = {
        wave:
          g("rotate(-34 -72 0)", oval(-76, -7, 14, 30, c, w)) + mirror(fingers),
        mittens: pair(p("M-54 5Q-94 1 -95 28Q-94 48 -68 29Z", c, w)),
        nubs: pair(oval(f.body === "cloud" ? -86 : -67, 5, 23, 14, c, w)),
        float: pair(fingers),
        none: "",
      };
      const feet: Record<string, string> = {
        boots: box(-43, 28, 25, 48, 10, a, w) + box(-51, 64, 35, 18, 9, a, w),
        dots: oval(-29, 61, 15, 20, k, w),
        paddles: oval(-33, 65, 21, 11, a, w),
        none: "",
      };
      back = rig("arms", arms[f.arms!]) + pair(feet[f.feet!]);
      const shine = oval(-27, -32, 10, 5, white) + dot(-13, -36, 3.5, white);
      const finish: Record<string, string> = {
        gloss: alpha(0.8, shine),
        pearl:
          alpha(
            0.65,
            shine + pair(dot(-47, -17, 4, white) + dot(-58, -3, 2, white)),
          ) + alpha(0.2, oval(13, 52, 47, 19, white)),
        speckle: pair(
          dot(-48, -17, 4, a) +
            dot(-54, -5, 2, a) +
            dot(-47, 1, 2.8, a) +
            dot(-20, 41, 4, a) +
            dot(-10, 36, 2, a),
        ),
        band: p("M-90 13Q0 68 90 13V90H-90Z", a),
        matte: "",
      };
      base += clip(finish[f.finish!]) + p(path, "none", w);
      const decor: Record<string, string> = {
        leaf:
          p("M0 0Q-22 -23 12 -23Q18 -8 0 0Z", "#80d882", w) +
          p("M1 -4L8 -16", "none", 2),
        cherry:
          p("M-9 0Q-6 -15 5 -19L11 1", "none", 2.8) +
          pair(dot(-9, 0, 8, pink, w)),
        bow:
          pair(p("M0 0Q-24 -19 -20 1Q-24 19 0 0Z", a, w)) +
          dot(0, 0, 6, white, 2),
        flower:
          Array.from({ length: 6 }, (_, i) =>
            g("rotate(" + i * 60 + ")", dot(0, -9, 6, white, 2)),
          ).join("") + dot(0, 0, 6, "#ffca44", 2),
        bolt: scale(1.6, p(bolt, a, 1.7)),
        none: "",
      };
      trim = at(21, -47, rig("top", decor[f.accessory!]));
    }
  }
  const eye = (left: boolean) => {
    const pupils = bot
      ? ({
          led: box(-5, -10, 10, 20, 5, face),
          ring:
            dot(0, 0, 10, face) +
            dot(0, 0, 5, f.panel === "light" ? white : "#17142c"),
          dash: box(-10, -3, 20, 6, 3, face),
          square: box(-8, -8, 16, 16, 3, face),
          pixels: pair(box(-8, -7, 7, 6, 1, face) + box(-8, 1, 7, 6, 1, face)),
          happy: p("M-10 3Q0 -12 10 3L6 7Q0 -1 -6 7Z", face),
          cross: p(
            "M-9 -5L-5 -9L0 -4L5 -9L9 -5L4 0L9 5L5 9L0 4L-5 9L-9 5L-4 0Z",
            face,
          ),
          visor: box(-12, -7, 24, 14, 7, face) + box(-7, -3, 14, 6, 3, k),
        } as Record<string, string>)
      : ({
          button: dot(0, 0, 9, k) + dot(-2, -3, 2.5, white),
          oval: oval(0, 0, 7, 12, k) + dot(-2, -5, 2.7, white),
          spark:
            dot(0, 0, 12, k) + dot(-4, -4, 4, white) + dot(5, 3, 2.5, iris),
          sleepy: p("M-10 -2Q0 5 10 -2Q0 13 -10 -2Z", k, 2),
          wide:
            dot(0, 0, 13, white, 2.4) +
            dot(0, 0, 9, iris) +
            dot(0, 0, 6, k) +
            dot(-3, -3, 2, white),
          star: dot(0, 0, 12, k) + scale(0.85, p(star, white)),
          dot: dot(0, 0, 5, k),
          lash:
            dot(0, 0, 9, k) +
            dot(-3, -3, 3, white) +
            p("M-7 -4L-13 -8M-5 -7L-8 -12", "none", 2.5),
        } as Record<string, string>);
    const x = pet ? 30 : bot ? 24 : 23;
    const held = f.eyes === "wink" && left;
    const eyeArt =
      pupils[f.eyes === "wink" ? (bot ? "led" : "button") : f.eyes];
    const outline =
      pet && ["dog", "panda", "cow", "raccoon"].includes(f.species!)
        ? oval(0, 0, 14, 15, white)
        : "";
    return at(
      -x,
      bot ? -4 : -6,
      (held
        ? outline +
          p("M-10 3Q0 -10 10 3Q0 -3 -10 3", face) +
          rig("blink", "") +
          rig("lid", "")
        : motion("blink", rig(left ? "left" : "right", outline + eyeArt)) +
          rig("lid", p("M-9 -1Q0 6 9 -1Q0 12 -9 -1", face))) +
        at(0, -17, rig("brow", p("M-7 0Q0 -7 7 0Q0 -1 -7 0", face, 0))),
    );
  };
  const cheek = (
    {
      blush: oval(0, 0, 8, 4, pink),
      freckles:
        dot(-4, 1, 1.6, face) + dot(0, -2, 1.5, face) + dot(4, 2, 1.4, face),
      bars: `<g stroke="${face}">${p("M-5 2L-2 -3M1 2L4 -3", "none", 2.1)}</g>`,
      hearts: scale(0.62, p(heart, pink)),
      none: "",
    } as Record<string, string>
  )[f.cheeks!];
  const blush = pair(
    at(
      bot ? -36 : -38,
      bot ? 11 : 13,
      alpha(0.7, cheek) + rig("cheeks", oval(0, 0, 10, 6, pink)),
    ),
  );
  const mouthArt: Record<string, string> = {
    smile: p("M-10 -2Q0 12 10 -2Q0 6 -10 -2Z", face),
    grin:
      p("M-11 -3Q0 0 11 -3C10 12 -10 12 -11 -3Z", face) +
      oval(0, 4, 5, 2, pink),
    tiny: oval(0, 1, 3, 3, face),
    smirk: p("M-10 0Q1 3 9 -5Q7 6 -10 0Z", face),
    surprised: oval(0, 1, 6, 7, face),
    mellow: box(-7, -1, 14, 3, 1.5, face),
    pout: p("M-9 4Q0 -9 9 4Q0 -2 -9 4Z", face),
    cat: pair(p("M-12 -1Q-6 7 0 -1V3Q-7 10 -12 -1Z", face)),
  };
  const mouth = at(
    0,
    pet ? (["cow", "pig"].includes(f.species!) ? 30 : 25) : bot ? 16 : 14,
    rig("mouth", mouthArt[f.mouth]) +
      rig(
        "expression",
        `<path fill="${face}" stroke-width="0"/>` + oval(0, 0, 5, 2, pink),
      ),
  );
  const features = at(
    0,
    offset,
    eye(true) + mirror(eye(false)) + blush + snout + mouth,
  );
  const drawing = back + base + trim + features + front;
  // Desaturate decorative fills in Ink without changing the editable display.
  const toy = ink
    ? drawing.replace(/#[a-fA-F0-9]{6}(?=")/g, (value) => {
        if (value === iris) return value;
        const [r, g, b] = value
          .slice(1)
          .match(/../g)!
          .map((x) => parseInt(x, 16));
        return (
          "#" +
          Math.round(0.28 * r + 0.57 * g + 0.15 * b)
            .toString(16)
            .padStart(2, "0")
            .repeat(3)
        );
      })
    : drawing;
  return {
    defs,
    body: at(
      120,
      pet ? 125 : 122,
      motion(
        "nod",
        rig("squash", toy) +
          (!pet && !bot
            ? rig(
                "split",
                pair(
                  at(
                    -90,
                    -32,
                    scale(
                      0.38,
                      dot(0, 0, 34, c, w * 2) +
                        pair(dot(-11, 0, 4, k)) +
                        at(0, 9, mouthArt.smile),
                    ),
                  ),
                ),
              )
            : ""),
      ),
    ),
  };
}
