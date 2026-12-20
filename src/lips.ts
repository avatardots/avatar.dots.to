// Mouth-local dimensions measured from each resting drawing. The two sides
// can have different spans and corner heights. Preserve the cupid's bow,
// bite, smirk and dimples even when the jaw is moving.
type Profile = [
  left: number,
  right: number,
  slant: number,
  curve: number,
  gap: number,
  bow: number,
  detail?: string,
];
const profiles: Record<string, Profile> = {
  grin: [17, 17, 0, 1, 7, 0],
  smile: [12, 12, 0, 3, 0, 0],
  beam: [16, 16, -0.6, 0, 6, 0],
  smirk: [8, 14, -3, 1.8, 0, 0],
  soft: [7, 7, 0, 1.3, 0, 0],
  open: [7, 7, 0, 0, 11, 0],
  laugh: [16, 16, 0.5, 1, 8, 1.4],
  delight: [13, 12, 0, 1, 7, 1],
  gasp: [5, 5, 0, 0, 6, 0],
  pout: [7, 6, 0, -1.7, 0, 0.7, "M-3 6H3"],
  kiss: [5, 5, 0, 0, 0, 2],
  flat: [10, 10, 0, 0, 0, 0],
  down: [11, 11, 0, -3, 0, 0],
  crooked: [8, 8, 0.5, -1, 0, 1.6],
  whistle: [4, 4, 0, 0, 4, 0],
  shy: [6, 5, -0.5, 2, 0, 0, "M-11 0l2 -3"],
  teeth: [16, 16, 0, -0.7, 5, 0.3],
  dimple: [13, 13, 0, 3.8, 0, 0, "M-18 0l2 -5M18 0l-2 -5"],
  tongue: [12, 11, -1, 1, 8, 0],
  gap: [13, 12, 0, 0, 6, 0.5],
  wave: [11, 11, 0, 0, 0, 2.1],
  giggle: [14, 14, -2, 2, 7, 0.2],
  oops: [5, 4, 0, -2, 4, 0],
  line: [6, 6, 0, 0, 0, 0],
  side: [2, 14, -1, 2, 0, 0],
  sweet: [10, 10, 0, 2, 0, 1.7],
  cheeky: [11, 16, -2, 1.5, 6, 0],
  "whistle-small": [2, 6, 0, 0.5, 2, 0],
  cheer: [12, 13, 0.4, 1, 9, 1.3],
  amazed: [9, 9, 0, 0, 13, 0],
  unsure: [10, 6, -2, 0, 0, 0],
  relaxed: [9, 9, 0, 2.4, 0, 0, "M-3 7h5"],
};

export function mouthProfile(name: string) {
  const [left, right, slant, curve, gap, bow, detail = ""] = profiles[name];
  return {
    detail,
    draw(smile: number, open: number) {
      const round = open * (1 - Math.abs(smile));
      const span = (width: number) =>
        width * 0.86 + 2.6 * Math.abs(smile) + round * (7 - width * 0.77);
      const a = span(left),
        b = span(right);
      const base = curve * (1 - 0.6 * open);
      const corner = -0.52 * base - 4 * smile;
      const mid = 0.5 * base + 4.4 * smile;
      const lift = slant * (1 - round * 0.7);
      const space =
        gap * 0.82 * (1 - open) * (1 + Math.min(0, smile)) +
        open * (18 - 6 * Math.abs(smile));
      const upper = mid - space * 0.42,
        lower = mid + space * 0.58;
      const edge = 0.34 + round * 0.26;
      const side = 0.74 + round * 0.26;
      const dip = bow * (1 - open * 0.75);
      const x1 = -a * edge,
        x2 = b * edge;
      const l = corner - lift,
        r = corner + lift;
      const path = `M${-a} ${l}C${-a * side} ${upper - lift + dip} ${x1} ${upper + dip} 0 ${upper - dip}C${x2} ${upper + dip} ${b * side} ${upper + lift + dip} ${b} ${r}C${b * side} ${lower + lift + dip} ${x2} ${lower + dip} 0 ${lower - dip}C${x1} ${lower + dip} ${-a * side} ${lower - lift + dip} ${-a} ${l}Z`;
      return { path, space, upper, lower };
    },
  };
}
