export type Layer = (name: string, art: string) => string;
export const g = (transform: string, art: string) =>
  `<g transform="${transform}">${art}</g>`;
export const at = (x: number, y: number, art: string) =>
  g(`translate(${x} ${y})`, art);
export const scale = (s: number, art: string) => g(`scale(${s})`, art);
export const mirror = (art: string) => g("scale(-1 1)", art);
export const pair = (art: string) => art + mirror(art);
export const alpha = (a: number, art: string) => `<g opacity="${a}">${art}</g>`;
const paint = (fill: string, w: number) =>
  ` fill="${fill}" stroke-width="${w}"/>`;
export const p = (d: string, c = "none", w = 0) =>
  `<path d="${d}"` + paint(c, w);
export const oval = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  c: string,
  w = 0,
) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"` + paint(c, w);
export const dot = (x: number, y: number, r: number, c: string, w = 0) =>
  oval(x, y, r, r, c, w);
export const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  c: string,
  line = 0,
) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"` +
  paint(c, line);
export const star = "M0 -10Q1 -2 9 0Q1 2 0 10Q-1 2 -9 0Q-1 -2 0 -10Z";
export const heart = "M0 7Q-12 0 -7 -5Q-4 -8 0 -4Q4 -8 7 -5Q12 0 0 7Z";
export const bolt = "M2 -10L-7 1H-1L-3 10L7 -2H1Z";
