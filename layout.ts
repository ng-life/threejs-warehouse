import type { Part } from "./types";
function axes(o: Part) {
  const t = (o.angle * Math.PI) / 180,
    c = Math.cos(t),
    s = Math.sin(t);
  return [
    [c, -s],
    [s, c],
  ];
}
function radius(o: Part, [x, z]: number[]) {
  const [u, v] = axes(o);
  return (
    (Math.abs(u[0] * x + u[1] * z) * o.w +
      Math.abs(v[0] * x + v[1] * z) * o.d) /
    2
  );
}
export function collision(all: Part[], moving: Part[]) {
  return moving.some((a) =>
    all.some(
      (b) =>
        a !== b &&
        (Math.min((a.y || 0) + a.h, (b.y || 0) + b.h) >
          Math.max(a.y || 0, b.y || 0) + 1e-7 ||
          ![1, 2].includes(a.t) ||
          ![1, 2].includes(b.t)) &&
        a.t < 9 &&
        b.t < 9 &&
        !(a.t >= 6 && b.t >= 6) &&
        [...axes(a), ...axes(b)].every(
          (axis) =>
            Math.abs((a.x - b.x) * axis[0] + (a.z - b.z) * axis[1]) <
            radius(a, axis) + radius(b, axis) - 1e-7,
        ),
    ),
  );
}
export function behind(all: Part[]) {
  return Math.max(0, ...all.map((o) => o.z + radius(o, [0, 1])));
}
export function array(
  source: Part,
  rows: number,
  cols: number,
  gap: number,
  all: Part[],
  columnGap = gap,
) {
  const start = behind(all) + gap + radius(source, [0, 1]),
    result = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const o = structuredClone(source);
      o.x = source.x + i * (2 * radius(o, [1, 0]) + columnGap);
      o.z = start + j * (2 * radius(o, [0, 1]) + gap);
      result.push(o);
    }
  return result;
}
