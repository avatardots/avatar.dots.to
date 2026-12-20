import { generateRig, check, type Options } from "./index.js";

// Script-free image embeds support a small independent set of ambient loops.
// Scope selectors and keyframes when several exported SVGs are inlined together.
export const loops = ["blink", "breathe", "look-around"] as const;
export type Loop = (typeof loops)[number];
export function generateLoop(
  options: Options = {},
  motions: readonly Loop[] = ["blink", "breathe"],
) {
  const rig = generateRig(options);
  const id = options.id ?? "av";
  const prefix = `[data-loop="${id}"] `;
  check(
    motions.every((motion) => loops.includes(motion)),
    "motions",
  );
  let css = "";
  if (motions.includes("blink"))
    css += `${prefix}[data-rig="blink"]{animation:${id}Blink 5s infinite;transform-origin:0 0}@keyframes ${id}Blink{0%,43%,47%,100%{transform:scaleY(1)}45%{transform:scaleY(.08)}}`;
  if (motions.includes("breathe"))
    css += `${prefix}[data-rig="nod"],${prefix}[data-rig="rear"]{animation:${id}Lift 4.5s ease-in-out infinite}@keyframes ${id}Lift{50%{transform:translateY(-2px)}}`;
  if (motions.includes("look-around")) {
    for (const side of ["left", "right"]) {
      const x = side === "left" ? 3 : -3;
      css += `${prefix}[data-rig="${side}"]{animation:${id}${side} 9s ease-in-out infinite}@keyframes ${id}${side}{0%,40%,70%,100%{transform:translate(0)}44%,52%{transform:translateX(${x}px)}57%,65%{transform:translateX(${-x}px)}}`;
    }
  }
  return rig
    .replace("<svg ", `<svg data-loop="${id}" `)
    .replace(
      "</defs>",
      `</defs><style>@media(prefers-reduced-motion:no-preference){${css}}</style>`,
    );
}
