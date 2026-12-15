import { Vector3 as V } from "three";
export const clamp = (x: number, m = 1) => Math.min(m, Math.max(-m, x));
const fade = (x: number) => {
  let a = Math.max(0, clamp(x));
  return a * a * (3 - 2 * a);
};
export const spots = [
  [0, 0],
  [0, 72],
  [-15, 70],
  [14, 76],
  [24, 260],
  [0, 375],
];
export const rails = [
  [14, 102, 14, 0, 0.95],
  [15, 151, 18, 0.19, 0.34],
  [12, 213, 11, 0.08, 0.44],
  [12, 224, 12, 0.31, 0.44],
  [16, 287, 21, 0.2, 1.3],
];
export function deck(r: number[], d: number) {
  let [x, start, len, s] = r;
  return -0.2 * start + 0.46 - (d - start) * s - (start === 224 ? -1.32 : 0);
}
export const jumps = [
  [0, 39, 7, 1.45],
  [0, 110, 10, 2.6],
  [2, 192, 13, 4],
  [-2, 292, 15, 5],
  [-15, 126, 14, 5],
  [-18, 252, 18, 7],
  [0, 419, 14, 4],
];
export function height(x: number, d: number) {
  let y = -0.2 * d;
  for (let [a, b, l, h] of jumps) {
    let t = (d - b) / l;
    if (t >= -1 && t < 2)
      y +=
        fade((7 - Math.abs(x - a)) / 3) *
        h *
        (t < 0
          ? (1 + t) ** 2
          : 1 -
            fade(t / 0.32) -
            0.45 * fade(t / 0.65) * (1 - fade((t - 0.65) / 1.35)));
  }
  for (let [a, b] of rails)
    if (b !== 224 && d < b)
      y +=
        0.52 *
        fade((d - b + 5) / 5) *
        fade((b - d) / 0.6) *
        fade(3 - Math.abs(x - a));
  let side = Math.abs(x - 2 * Math.sin(d * 0.038));
  y +=
    fade((side - 19) / 7) * (1.1 + Math.sin(d * 0.18)) +
    0.08 * Math.max(0, side - 27) ** 2;
  y +=
    fade((d - 300) / 24) *
    fade((383 - d) / 27) *
    3 *
    fade((Math.abs(x - 21) - 2) / 6);
  return y;
}
export function normal(x: number, d: number) {
  return new V(
    height(x - 0.1, d) - height(x + 0.1, d),
    0.2,
    height(x, d + 0.1) - height(x, d - 0.1),
  ).normalize();
}
