import { bindCompanion } from "./companion-rig.js";
import { mouthProfile } from "./lips.js";
import type { Pose } from "./behavior.js";

// Bind once. An animation frame never rebuilds the SVG or changes its IDs.
export function bindRig(svg: SVGSVGElement) {
  const all = (name: string) =>
    Array.from(svg.querySelectorAll<SVGElement>(`[data-rig="${name}"]`));
  if (svg.dataset.collection) return bindCompanion(svg.dataset.collection, all);
  const [head] = all("nod"),
    [hair] = all("rear"),
    [shoulders] = all("shoulders"),
    [accessory] = all("accessory"),
    [fringe] = all("fringe"),
    jewels = all("jewel"),
    lids = all("blink"),
    [cheeks] = all("cheeks"),
    brows = all("brow");
  const [left] = all("left"),
    [right] = all("right");
  // Close the lids over visible pupils. Leave deliberately closed eyes alone.
  const eyes = lids.flatMap((lid) => {
    const pupil = lid.querySelector("[data-rig=left],[data-rig=right]");
    if (!pupil) return [];
    const arc = document.createElementNS("http://www.w3.org/2000/svg", "path");
    arc.setAttribute("d", "M-7 0Q0 5 7 0");
    arc.setAttribute("fill", "none");
    arc.setAttribute("stroke-width", "2.6");
    arc.setAttribute("opacity", "0");
    lid.after(arc);
    return [{ lid, arc }];
  });
  const [mouth] = all("mouth"),
    [expression] = all("expression"),
    [kiss] = all("pucker"),
    [lips] = all("lips"),
    [aperture] = all("aperture"),
    [bite] = all("bite"),
    [creases] = all("creases"),
    [tongue] = all("tongue");
  const lipsModel = mouthProfile(expression.dataset.mouth!);
  creases.setAttribute("d", lipsModel.detail);
  const ink =
    expression.parentElement?.parentElement?.getAttribute("stroke") ??
    svg.getAttribute("stroke")!;
  function set(el: SVGElement, key: string, value: string) {
    if (el.getAttribute(key) !== value) el.setAttribute(key, value);
  }
  const move = (el: SVGElement, x: number, y: number) =>
    set(el, "transform", `translate(${x} ${y})`);
  return (pose: Required<Pose>) => {
    const {
      x,
      y,
      close,
      wink,
      brows: raise,
      lift,
      tilt,
      shift,
      smile,
      open,
      asymmetry,
      pucker,
      blush,
    } = pose;
    const transform = `translate(${shift} ${lift}) rotate(${tilt} 120 175)`;
    set(head, "transform", transform);
    set(hair, "transform", transform + ` rotate(${pose.sway * 0.5} 120 90)`);
    set(fringe, "transform", `rotate(${-pose.sway * 0.24} 120 100)`);
    for (const [i, jewel] of jewels.entries())
      set(
        jewel,
        "transform",
        `rotate(${(i ? -1 : 1) * (pose.sway * 3 - tilt)})`,
      );
    for (const layer of [shoulders, accessory])
      set(
        layer,
        "transform",
        `translate(${shift * 0.22} ${lift * 0.32}) rotate(${tilt * 0.18} 120 205)`,
      );
    for (const [i, brow] of brows.entries()) {
      const arch =
        asymmetry * (i === 0 ? 1 : -1) +
        (i === 0 ? pose.leftBrow : pose.rightBrow);
      set(
        brow,
        "transform",
        `translate(0 ${-raise * 5 - arch * 4}) rotate(${arch * 11})`,
      );
    }
    set(cheeks, "opacity", String(blush * 0.68));
    // The right eye's parent is mirrored. Local motion must be mirrored too.
    if (left) move(left, x * 3.6, y * 2.7);
    if (right) move(right, -x * 3.6, y * 2.7);
    for (const [index, { lid, arc }] of eyes.entries()) {
      const amount = Math.max(close, index === 0 ? wink : 0);
      const closed = Math.max(0, (amount - 0.6) * 2.5);
      set(arc, "d", `M-7 0Q0 ${5 - 11 * Math.max(0, smile)} 7 0`);
      set(arc, "opacity", String(closed));
      set(lid, "opacity", String(1 - closed));
      set(lid, "transform", `scale(${1 + 0.1 * amount} ${1 - 0.91 * amount})`);
    }

    // Crossfade the saved mouth with a curve driven by corner height and jaw opening.
    const blend = Math.min(1, Math.max(Math.abs(smile), open, pucker) * 3);
    set(mouth, "opacity", String(1 - blend));
    set(expression, "opacity", String(blend));
    if (!blend) return;
    // Crossfade the two lip shapes when a kiss overlaps a speaking or smiling pose.
    const weight = pucker / (pucker + Math.max(Math.abs(smile), open));
    set(kiss, "opacity", String(weight));
    set(lips, "opacity", String(1 - weight));
    set(creases, "opacity", String((1 - weight) * (1 - open)));
    if (pucker > 0)
      set(
        kiss,
        "transform",
        `scale(${1.5 - 0.5 * pucker} ${0.5 + 0.5 * pucker})`,
      );
    const { path, space, upper, lower } = lipsModel.draw(smile, open);
    set(lips, "d", path);
    set(lips, "fill", ink);
    set(aperture, "d", path);
    set(
      bite,
      "opacity",
      String(Math.min(1, space / 3) * (1 - weight) * (1 - open * 0.75)),
    );
    set(
      bite,
      "transform",
      `translate(0 ${upper}) scale(.85 ${Math.min(1, space / 7)})`,
    );
    set(tongue, "opacity", String(1 - weight));
    set(
      tongue,
      "d",
      open > 0.45 ? `M-8 ${lower}Q0 ${lower - space * 0.72} 8 ${lower}Z` : "",
    );
  };
}
