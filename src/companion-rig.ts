import type { Pose } from "./behavior.js";
const set = (el: SVGElement | undefined, k: string, value: string | number) => {
  if (el && el.getAttribute(k) !== String(value))
    el.setAttribute(k, String(value));
};
const transform = (el: SVGElement | undefined, v: string) =>
  set(el, "transform", v);
const opacity = (el: SVGElement | undefined, v: number) =>
  set(el, "opacity", Math.max(0, Math.min(v, 1)));
export function bindCompanion(
  collection: string,
  all: (name: string) => SVGElement[],
) {
  const one = (key: string) => all(key)[0];
  const head = one("nod"),
    shape = one("squash"),
    mouth = one("mouth"),
    expression = one("expression"),
    split = one("split"),
    ears = all("ear"),
    eyes = all("blink"),
    pupils = [one("left"), one("right")],
    lids = all("lid"),
    brows = all("brow"),
    cheeks = all("cheeks"),
    antenna = one("antenna"),
    tail = one("tail"),
    nose = one("nose"),
    arms = one("arms"),
    top = one("top"),
    lamp = one("lamp"),
    scan = one("scan"),
    charge = one("charge");
  const blob = collection === "blobs",
    bot = collection === "bots";
  const lips = expression.querySelector("path")!,
    tongue = expression.querySelector("ellipse")!;
  return (v: Required<Pose>) => {
    const { lift, tilt, shift, sway, smile, open, pucker } = v;
    transform(
      head,
      `translate(${shift + v.glitch * 4} ${lift * (blob ? 2.45 : 1)}) rotate(${tilt} 0 42)`,
    );
    transform(antenna, `rotate(${sway * 2 + v.glitch * 9} 0 -48)`);
    transform(tail, `rotate(${v.wag * 21 + sway * 1.3})`);
    transform(
      nose,
      `translate(0 ${-v.sniff * 3}) scale(${1 + v.sniff * 0.12})`,
    );
    transform(arms, `rotate(${sway * 1.5 + v.squash * 6})`);
    transform(top, `rotate(${sway * 3})`);
    const sx = 1 + 0.125 * v.squash - 0.32 * v.split,
      sy = 1 - 0.15 * v.squash - 0.26 * v.split;
    transform(shape, `translate(0 ${v.squash * 5}) scale(${sx} ${sy})`);
    opacity(split, v.split);
    transform(
      split,
      `translate(0 ${-12 * v.split}) scale(${0.75 + v.split * 0.25})`,
    );
    opacity(lamp, v.light);
    opacity(scan, Math.min(1, Math.abs(v.scan) * 14));
    transform(scan, `translate(0 ${v.scan * 27})`);
    opacity(charge, v.charge * 6);
    transform(charge, `scale(${Math.max(0.001, v.charge)} 1)`);
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1;
      const close = Math.max(v.close, i === 0 ? v.wink : 0);
      transform(eyes[i], `scale(1 ${1 - 0.95 * close})`);
      opacity(eyes[i], (1 - close) * 4);
      opacity(lids[i], (close - 0.7) * 4);
      transform(
        pupils[i],
        `translate(${v.x * 3.4 * sign + v.glitch * 8} ${v.y * 2.7})`,
      );
      const arch =
        v.brows + sign * v.asymmetry + (i === 0 ? v.leftBrow : v.rightBrow);
      opacity(brows[i], Math.abs(arch) * 3);
      transform(brows[i], `translate(0 ${-arch * 3}) rotate(${arch * 18})`);
      transform(
        ears[i],
        `rotate(${(i ? 0.62 : 1) * v.twitch * 19 + sway * sign * 1.5 - v.brows * 4})`,
      );
      opacity(cheeks[i], 0.8 * v.blush);
    }
    const blend = Math.min(1, Math.max(Math.abs(smile), open, pucker) * 2.5);
    opacity(mouth, 1 - blend);
    opacity(expression, blend);
    const w = (9 + 3 * Math.abs(smile)) * (1 - pucker * 0.63);
    const topY = smile * 9 - open * 8 - 5 * pucker;
    const lowY = smile * 9 + 5 + open * (bot ? 11 : 15) + 5 * pucker;
    set(lips, "d", `M-${w} 0Q0 ${topY} ${w} 0Q0 ${lowY} -${w} 0Z`);
    opacity(tongue, (open - 0.46) * 2);
    set(tongue, "cy", lowY * 0.33);
  };
}
