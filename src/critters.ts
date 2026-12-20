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
  type Layer,
} from "./vector.js";
import type { Selection } from "./catalog.js";
const cream = "#fff6de",
  pink = "#ffac9f",
  dark = "#393245";
const ears: Record<string, string> = {
  pointed: "M-19 8Q-28 -29 -16 -46Q10 -38 23 -6Z",
  round: "M-18 7C-39 -37 20 -48 21 -10L19 7Z",
  floppy: "M20 -8C-1 -39 -37 -27 -36 21Q-31 70 -12 47L4 14Z",
  tall: "M-13 9C-24 -6 -37 -66 -14 -68C8 -71 18 -15 12 4Z",
  folded: "M22 -3Q14 -36 -25 -19Q-38 -11 -17 22L2 6Z",
  tuft: "M-23 13L-31 4L-24 0Q-42 -24 -20 -27L-22 -34Q6 -39 20 -12L17 5Z",
  wide: "M-12 16C-58 6 -29 -53 3 -36Q26 -26 18 2Z",
  fin: "M-12 16Q-34 -3 -32 -23Q14 -30 20 -2Z",
};
const natural: Record<string, string> = {
  dog: "floppy",
  rabbit: "tall",
  koala: "tuft",
  mouse: "wide",
  deer: "fin",
  pig: "folded",
  cow: "fin",
  sheep: "floppy",
  fox: "pointed",
  wolf: "pointed",
  husky: "pointed",
  cat: "pointed",
  shiba: "pointed",
  squirrel: "pointed",
};
const heads: Record<string, string> = {
  round: "M0 -60C94 -60 101 62 0 62S-94 -60 0 -60Z",
  fluff:
    "M0 -60Q52 -61 64 -19L76 -25L71 -6L83 -2L72 10L78 15Q52 59 0 59T-78 15L-72 10L-83 -2L-71 -6L-76 -25L-64 -19Q-52 -61 0 -60Z",
  long: "M0 -65C78 -65 78 21 43 48Q0 80 -43 48C-78 21 -78 -65 0 -65Z",
  cheek:
    "M0 -58Q53 -58 62 -20C68 -3 90 12 71 38Q55 61 0 61T-71 38C-90 12 -68 -3 -62 -20Q-53 -58 0 -58Z",
};
export function critter(
  f: Selection,
  c: string,
  a: string,
  k: string,
  w: number,
  id: string,
  rig: Layer,
) {
  const s = f.species!,
    is = (...names: string[]) => names.includes(s);
  const face = is("fox", "wolf", "husky", "red-panda")
    ? "fluff"
    : is("deer", "cow", "rabbit", "sheep")
      ? "long"
      : is("cat", "squirrel", "hamster", "shiba", "beaver", "pig", "otter")
        ? "cheek"
        : "round";
  const head =
    heads[f.fur === "fluffy" ? "fluff" : f.fur === "sleek" ? "round" : face];
  const kind = f.ears === "natural" ? (natural[s] ?? "round") : f.ears!;
  const earColor = is("panda", "red-panda")
    ? dark
    : s === "dog"
      ? "#884d38"
      : s === "lion"
        ? "#d77b32"
        : c;
  const ear =
    p(ears[kind], earColor, w) +
    at(
      0,
      -2,
      scale(
        0.62,
        p(
          ears[kind],
          is("panda", "bear", "lion", "dog")
            ? "#bf8063"
            : is("koala", "fox", "red-panda")
              ? cream
              : pink,
        ),
      ),
    );
  const antlers =
    s === "deer"
      ? pair(p("M-29 -44Q-49 -66 -39 -88M-42 -69Q-59 -70 -59 -84", "none", 9))
      : "";
  const back =
    antlers +
    pair(
      at(
        kind === "tall" ? -28 : -46,
        kind === "tall" ? -37 : -35,
        rig("ear", ear),
      ),
    );
  const mane =
    s === "lion"
      ? Array.from({ length: 12 }, (_, i) =>
          g("rotate(" + i * 30 + ")", oval(0, -62, 26, 29, "#dc6230", w)),
        ).join("") + dot(0, 0, 77, "#dc6230")
      : "";
  const patches = pair(p("M-86 12Q-65 -12 -39 6Q-17 18 0 14V69H-78Z", cream));
  const mask = pair(g("rotate(22 -29 -6)", oval(-29, -6, 20, 25, dark)));
  const stripe =
    pair(
      p(
        "M-73 -26L-47 -19L-74 -13ZM-77 -6L-49 1L-77 8ZM-62 -54L-37 -36L-48 -60Z",
        dark,
      ),
    ) + p("M-17 -65L-11 -37L-4 -65L1 -28L8 -65L15 -38L21 -65Z", dark);
  const spots = pair(
    dot(-54, -24, 6, dark) +
      dot(-46, -35, 4, dark) +
      dot(-61, -9, 4, dark) +
      oval(-18, -45, 5, 7, dark, 1) +
      dot(-31, -39, 3, dark),
  );
  const blaze = p("M-10 -66Q-4 -35 -16 -6L-8 15H8L16 -6Q4 -35 10 -66Z", cream);
  const brows = pair(g("rotate(-24 -26 -28)", oval(-26, -28, 9, 5, cream)));
  const bib = p("M-72 -18Q-9 -43 0 0Q9 -43 72 -18V72H-72Z", cream);
  const species: Record<string, string> = {
    fox: patches + pair(p("M-76 -2L-52 10L-79 9Z", cream)),
    cat:
      pair(p("M-65 -25L-44 -13L-71 -16ZM-68 -5L-47 0L-70 5Z", dark)) +
      p("M-17 -64L-9 -34L0 -47L9 -34L17 -64Z", dark),
    dog:
      p("M-77 -30Q-49 -67 -18 -31Q-4 -3 -26 16Q-70 29 -77 -30Z", "#91553d") +
      blaze,
    panda: mask,
    rabbit: oval(0, 25, 40, 28, cream),
    bear: pair(oval(-32, -30, 8, 4, "#e8b786")),
    tiger: patches + stripe,
    raccoon:
      patches + pair(p("M-80 -23Q-32 -36 -5 -8V6Q-29 37 -80 2Z", dark)) + blaze,
    koala: pair(oval(-30, -31, 10, 5, cream)),
    lion: pair(p("M-62 -45Q-28 -36 -24 -53L-10 -46L0 -65L-75 -76Z", "#ce7024")),
    wolf: bib + pair(p("M-65 -57L-7 -5L-25 -50Z", dark)),
    otter: patches + pair(oval(-32, -27, 8, 4, cream)),
    "red-panda":
      patches + brows + pair(p("M-60 -25Q-26 15 -13 8L-26 41Z", "#77352e")),
    hamster: patches + blaze,
    deer: pair(
      dot(-42, -33, 4, cream) +
        dot(-32, -40, 3, cream) +
        dot(-48, -24, 3, cream),
    ),
    mouse: oval(0, 25, 33, 26, cream),
    pig: pair(oval(-38, -28, 7, 3, "#e16d73")),
    cow:
      p("M-73 -58Q-2 -63 -10 -17T-69 17Z", dark) +
      p("M29 -63Q33 -28 65 -29V-60Z", dark),
    sheep: oval(0, 5, 57, 54, "#dfbda2"),
    shiba: patches + brows,
    beaver: patches + pair(oval(-23, -24, 8, 3, cream)),
    leopard: spots + patches,
    squirrel: patches + pair(p("M-31 -66L-12 -27L-15 -61Z", cream)),
    husky: bib + blaze + pair(p("M-4 -61L-20 -17L-58 -53Z", dark)),
  };
  const coat =
    f.fur === "striped"
      ? alpha(0.4, stripe)
      : f.fur === "spotted"
        ? alpha(0.48, spots)
        : f.fur === "blaze"
          ? alpha(0.7, blaze)
          : "";
  const clip = `<clipPath id="${id}-face"><path d="${head}"/></clipPath>`;
  const wool =
    s === "sheep"
      ? Array.from({ length: 9 }, (_, i) =>
          dot(-48 + i * 12, -42 - Math.sin(i * 0.39) * 12, 15, c, w),
        ).join("") + oval(0, -47, 53, 18, c)
      : "";
  const layer =
    mane +
    back +
    p(head, c) +
    `<g clip-path="url(#${id}-face)">${species[s]}${coat}${alpha(0.12, p("M-80 -2Q-8 94 82 -8V73H-80Z", k))}</g>` +
    p(head, "none", w) +
    wool;
  const naturalNose = is("cow", "pig")
    ? oval(0, 10, 22, 12, pink, w * 0.66) + pair(oval(-8, 10, 2.6, 4, k))
    : s === "koala"
      ? oval(0, 5, 10, 15, k)
      : s === "cat" || s === "rabbit" || s === "mouse"
        ? p("M-7 6Q0 3 7 6Q0 17 -7 6", pink, 1.8)
        : p("M-10 5Q-11 0 0 1Q11 0 10 5Q0 21 -10 5", k) +
          oval(-3, 4, 3, 1.5, cream);
  const noses: Record<string, string> = {
    natural: naturalNose,
    button: dot(0, 8, 7, k) + dot(-2, 6, 2, cream),
    heart: at(0, 8, p(heart, pink, 2)),
    oval: oval(0, 7, 10, 6, k),
    petite: oval(0, 9, 4, 3, k),
  };
  const nose = noses[f.snout!];
  const whiskers =
    f.whiskers === "natural"
      ? is("cat", "otter", "mouse", "tiger", "lion", "rabbit", "leopard")
        ? "long"
        : "dots"
      : f.whiskers;
  const muzzle = is("cow", "pig", "koala")
    ? ""
    : pair(oval(-10, 22, 19, 18, cream));
  const hairs =
    whiskers === "none"
      ? ""
      : pair(
          whiskers === "dots"
            ? dot(-19, 18, 1.4, k) + dot(-24, 22, 1.4, k) + dot(-17, 24, 1.4, k)
            : p(
                whiskers === "long"
                  ? "M-39 17L-81 9M-38 23L-84 27M-39 29L-71 41"
                  : "M-34 17L-54 15M-34 24L-55 27",
                "none",
                2.3,
              ),
        );
  const teeth = is("beaver", "rabbit")
    ? box(-7, 29, 14, s === "beaver" ? 14 : 10, 3, "#fff", 2) +
      p("M0 30V38", "none", 1.3)
    : "";
  const neckwear: Record<string, string> = {
    scarf:
      p("M-45 60Q-47 84 -67 94L-39 103L-14 66Z", a, w) +
      box(-54, 48, 108, 24, 12, a, w) +
      p("M-34 63Q0 69 37 61", "none", 1.7),
    bow:
      pair(p("M0 66Q-36 37 -31 67Q-34 95 0 66Z", a, w)) + dot(0, 66, 9, a, w),
    bandana: p("M-46 54H46L0 90Z", a, w) + at(0, 70, p(heart, cream)),
    bell:
      box(-42, 52, 84, 14, 7, a, w) +
      dot(0, 73, 11, "#ffcc4b", w) +
      p("M-8 73H8M0 73V83", "none", 2.5),
    pendant:
      p("M-46 51Q0 94 46 51", "none", w) +
      at(0, 74, scale(1.3, p(heart, a, 2))),
    none: "",
  };
  const tailColor = is("panda", "raccoon") ? dark : c;
  const tuft =
    p("M-16 -4C-7 -34 26 -18 25 -63C64 -39 38 14 -16 -4Z", tailColor, w) +
    p("M25 -63Q46 -47 41 -25L21 -34Q27 -47 25 -63", cream, 1.8);
  const curved = "M-5 0Q41 -3 32 -39T40 -66";
  const stripes =
    f.tail === "striped" ||
    (f.tail === "natural" && is("raccoon", "red-panda", "tiger", "leopard"))
      ? p("M32 -27L32 -33M20 -11L24 -14", "none", 14)
      : "";
  const tails: Record<string, string> = {
    bob: dot(21, -8, 15, is("rabbit", "sheep") ? cream : c, w),
    brush: tuft,
    plume: p(
      "M-8 -2C80 -5 43 -100 14 -74C-1 -63 6 -40 23 -48Q2 -44 3 -18Z",
      c,
      w,
    ),
    paddle: g(
      "rotate(32)",
      oval(6, -26, 15, 37, "#835035", w) +
        p("M-5 -43H18M-6 -30H18M-5 -17H18M2 -50V-17M12 -50V-17", "none", 2),
    ),
    curled: p("M0 0C45 -8 19 -46 15 -29S47 -23 39 -44", "none", 5),
    thin: p(curved, "none", 5),
    long:
      p(curved, "none", 21) +
      `<g stroke="${tailColor}">${p(curved, "none", 14)}</g>`,
  };
  tails.striped = tails.long + stripes;
  const naturalTail = is(
    "rabbit",
    "bear",
    "panda",
    "hamster",
    "koala",
    "sheep",
    "deer",
  )
    ? "bob"
    : is("fox", "wolf", "husky", "shiba")
      ? "brush"
      : s === "squirrel"
        ? "plume"
        : s === "beaver"
          ? "paddle"
          : s === "pig"
            ? "curled"
            : is("mouse", "cow")
              ? "thin"
              : stripes
                ? "striped"
                : "long";
  const tail = at(
    50,
    85,
    rig("tail", tails[f.tail === "natural" ? naturalTail : f.tail!]),
  );
  const torso =
    p("M-65 118Q-74 35 0 32Q74 35 65 118V145H-65Z", c, w) +
    oval(0, 103, 34, 41, cream);
  return {
    defs: clip,
    back: tail + torso,
    head: layer,
    front: neckwear[f.accessory!],
    snout: muzzle + hairs + teeth + rig("nose", nose),
  };
}
