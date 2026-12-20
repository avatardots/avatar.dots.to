// The new editions share anchors, including the two temples at x = ±w.
export function contour(
  w: number,
  h: number,
  cheek: number,
  chin: number,
  j: number,
) {
  const slope = [
    0.6, 0.54, 0.79, 0.51, 0.71, 0.83, 0.44, 0.84, 0.59, 0.56, 0.63, 0.54, 0.65,
    0.82, 0.71, 0.5,
  ][j];
  const x = Math.round(w * slope),
    y = Math.round(h * 0.82);
  const plane = [2, 6, 7, 9, 13, 15].includes(j);
  const jaw = plane
    ? `L${x} ${y} Q${chin * 0.55} ${h} 0 ${h}Q-${chin * 0.55} ${h} -${x} ${y}L-${cheek} 24`
    : `C${cheek - 4} ${y} ${chin * 0.85} ${h} 0 ${h}C-${chin * 0.85} ${h} -${cheek - 4} ${y} -${cheek} 24`;
  return `M0 -${h}C${w * 0.81} -${h} ${w} -47 ${w} -7Q${w} 10 ${cheek} 24${jaw}Q-${w} 10 -${w} -7C-${w} -47 -${w * 0.81} -${h} 0 -${h}Z`;
}

// Trace the large closed Bézier silhouettes on a five-unit staircase grid.
// Small facial details are separately drawn on a finer grid.
export function stairs(path: string, grid = 5) {
  let result = "",
    x = 0,
    y = 0,
    sx = 0,
    sy = 0;
  const snap = (n: number) => Math.round(n / grid) * grid;
  let px = 0,
    py = 0;
  for (const [, cmd, coords] of path.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const [a, b, c, d, e, f] = coords.trim().split(/[ ,]+/).map(Number);
    if (cmd === "M") {
      x = sx = a;
      y = sy = b;
      px = snap(x);
      py = snap(y);
      result += `M${px} ${py}`;
      continue;
    }
    const X = cmd === "C" ? e : cmd === "Q" ? c : cmd === "Z" ? sx : a;
    const Y = cmd === "C" ? f : cmd === "Q" ? d : cmd === "Z" ? sy : b;
    const steps = Math.max(
      4,
      Math.ceil(
        (Math.hypot(X - x, Y - y) + Math.hypot(a - x, (b ?? y) - y)) / grid,
      ),
    );
    for (let i = 1; i <= steps; i++) {
      const t = i / steps,
        u = 1 - t;
      const project = (start: number, q: number, r: number, end: number) =>
        snap(
          cmd === "C"
            ? u ** 3 * start +
                3 * u * u * t * q +
                3 * u * t * t * r +
                t ** 3 * end
            : cmd === "Q"
              ? u * u * start + 2 * u * t * q + t * t * end
              : u * start + t * end,
        );
      const nx = project(x, a, c, X),
        ny = project(y, b, d, Y);
      if (nx !== px) result += "H" + nx;
      if (ny !== py) result += "V" + ny;
      px = nx;
      py = ny;
    }
    x = X;
    y = Y;
    if (cmd === "Z") result += "Z";
  }
  return result;
}

export function tint(hex: string, base: string, fraction: number) {
  return (
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(hex.slice(i, i + 2), 16) * (1 - fraction) +
            parseInt(base.slice(i, i + 2), 16) * fraction,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

export function strands(hair: number, curly: boolean) {
  if (curly)
    return "M46 81C37 65 57 53 69 63Q44 61 46 81M52 77Q54 66 66 68Q57 69 52 77M72 48C70 24 95 18 105 35Q82 20 72 48M79 44Q81 34 92 34Q82 37 79 44M99 62C95 39 134 40 122 67C127 47 102 44 99 62M142 49Q139 24 164 38Q145 33 142 49M147 45Q151 37 158 43Q153 40 147 45M152 76Q162 52 178 72Q164 63 152 76M53 109Q40 92 58 89Q46 94 53 109";
  if ([5, 17, 33].includes(hair))
    return "M66 79l4 -6l-2 7ZM76 72l5 -7l-3 8ZM85 67l7 -6l-4 7ZM96 64l6 -6l-3 6Z";
  if ([3, 6, 14, 24, 32, 36, 45, 46].includes(hair))
    return "M52 91Q78 33 143 37Q83 40 52 91M65 85Q98 46 132 48Q94 54 65 85M85 79Q140 67 166 32Q149 65 85 79M170 58Q175 72 163 78Q171 68 170 58";
  return "M52 109Q53 49 105 39Q65 48 52 109M67 82Q73 51 115 41Q79 55 67 82M158 57Q180 69 183 108Q176 77 158 57M139 46Q164 58 166 80Q158 59 139 46";
}

// Each socket keeps a centered pupil. The final path is a stepped lid or lash.
export const pixelEyes: [number, number, string][] = [
  [12, 9, ""],
  [14, 11, "M-10 -13H10"],
  [14, 7, "M-14 -4H-10V-9H10V-4H14"],
  [12, 5, "M-14 -7H2V-4H12"],
  [0, 0, "M-11 2V-2H-6V-5H6V-2H11V2"],
  [12, 9, "M-12 -7H-8V-10H9"],
  [12, 6, "M-14 -5H14"],
  [11, 11, "M-7 12H7"],
  [8, 13, ""],
  [12, 4, "M-8 -6H8"],
  [12, 9, "M-8 12H6M-12 -10H3"],
  [13, 13, "M-8 -15H8"],
  [12, 7, "M-14 -7H14"],
  [12, 8, "M-13 -10H-4V-7H11"],
  [12, 8, "M-16 -12H-10V-9H6V-6H12"],
  [0, 0, "M-10 -2V2H-6V5H6V2H10V-2"],
  [12, 6, "M-12 -10H-4V-7H5V-4H12"],
  [8, 8, ""],
  [7, 6, ""],
  [12, 10, "M-15 -5H-11V-10H-6V-13H2"],
  [0, 0, "M-13 0H-8V-4H8V0H13"],
  [11, 8, "M-11 -6V-9H9"],
  [12, 7, "M-7 -10V-6M7 -10V-6"],
  [13, 6, "M-13 -4H-5V-7H5V-10H12"],
  [13, 9, "M-13 -6V-10H-5V-13H9"],
  [12, 9, "M-16 -13V-9H12M-8 -13V-9M0 -13V-9"],
  [0, 0, "M-10 -5H-4V-2H5V2H-4V5H-10"],
  [10, 10, "M-10 -7V-11H-6V-14H5"],
  [11, 5, "M-11 8H-5V11H6M-13 -5H13"],
  [0, 0, "M-12 3V-2H-7V-6H7V-2H12V3M-10 7H-6"],
];
export const pixelNoses = [
  "M0 -10V-5H-3V2H4",
  "M-5 0V3H5V0",
  "M0 -8V-3H-4V2H6",
  "M1 -10V-4H4V3H-3",
  "M-5 1V-4H4V2H-2",
  "M-2 -15V3H5",
  "M0 -7V-3H4V2H0",
  "M-4 -1H1V2H-4Z",
  "M-4 1h1M3 1h1",
  "M0 -6V2",
  "M-6 0H-3V-3H3V0H6",
  "M-1 -9V-3H-4V1H2",
  "M-8 -1V2H-4V4H4V2H8V-1",
  "M-6 1H5",
  "M-7 2V0H-4M7 2V0H4",
  "M-5 2V-3H-2V-6H4V-2H7V2H3V4H-2",
];
