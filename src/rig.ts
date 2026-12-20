import type { Pose } from "./behavior.js";

// Bind once. An animation frame never rebuilds the SVG or changes its IDs.
export function bindRig(svg: SVGSVGElement) {
  const all = (name: string) =>
    Array.from(svg.querySelectorAll<SVGElement>(`[data-rig="${name}"]`));
  const [head] = all("nod"),
    [hair] = all("rear"),
    lids = all("blink"),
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
    [lips] = all("lips"),
    [tongue] = all("tongue");
  const ink =
    expression.parentElement?.parentElement?.getAttribute("stroke") ??
    svg.getAttribute("stroke")!;
  function set(el: SVGElement, key: string, value: string) {
    if (el.getAttribute(key) !== value) el.setAttribute(key, value);
  }
  const move = (el: SVGElement, x: number, y: number) =>
    set(el, "transform", `translate(${x} ${y})`);
  return (pose: Pose) => {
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
    } = pose;
    const transform = `translate(${shift} ${lift}) rotate(${tilt} 120 175)`;
    for (const layer of [head, hair]) set(layer, "transform", transform);
    for (const brow of brows) move(brow, 0, -raise * 5);
    // The right eye's parent is mirrored. Local motion must be mirrored too.
    if (left) move(left, x * 3.6, y * 2.7);
    if (right) move(right, -x * 3.6, y * 2.7);
    for (const [index, { lid, arc }] of eyes.entries()) {
      const amount = Math.max(close, index === 0 ? wink : 0);
      const closed = Math.max(0, (amount - 0.6) * 2.5);
      set(arc, "opacity", String(closed));
      set(lid, "opacity", String(1 - closed));
      set(lid, "transform", `scale(${1 + 0.1 * amount} ${1 - 0.91 * amount})`);
    }

    // Crossfade the saved mouth with a curve driven by corner height and jaw opening.
    const blend = Math.min(1, Math.max(Math.abs(smile), open) * 3);
    set(mouth, "opacity", String(1 - blend));
    set(expression, "opacity", String(blend));
    if (!blend) return;
    const w = 9 + Math.abs(smile) * 5 - open * 2,
      corner = -3.6 * smile;
    const center = smile * 9;
    const top = center - open * 13,
      bottom = center + open * 23;
    const curve = w * (0.33 + 0.67 * open * (1 - Math.abs(smile)));
    set(
      lips,
      "d",
      `M-${w} ${corner}C-${curve} ${top * 0.72} ${curve} ${top * 0.72} ${w} ${corner}C${curve} ${bottom * 0.72} -${curve} ${bottom * 0.72} -${w} ${corner}Z`,
    );
    set(lips, "fill", ink);
    set(
      tongue,
      "d",
      open > 0.45
        ? `M-${w * 0.48} ${(corner + bottom) * 0.41} Q0 ${(corner + bottom) * 0.18} ${w * 0.48} ${(corner + bottom) * 0.41} Q0 ${(corner + bottom) * 0.55} -${w * 0.48} ${(corner + bottom) * 0.41}Z`
        : "",
    );
  };
}
