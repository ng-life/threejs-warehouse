import type { Part } from "./types";
type Point = { x: number; z: number };
export const floorColors = ["#cbd5e1", "#f4bb46", "#6ba7ff"];
export function shape(o: Part, a: Point, b: Point) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  o.x = (a.x + b.x) / 2;
  o.z = (a.z + b.z) / 2;
  if (o.t < 9) {
    o.w = Math.hypot(dx, dz);
    o.angle = (-Math.atan2(dz, dx) * 180) / Math.PI;
  } else {
    o.w = Math.abs(dx);
    o.d = Math.abs(dz);
    o.color = floorColors[o.t - 9];
  }
  for (const k of ["x", "z", "w", "d", "angle"] as const)
    o[k] = +o[k].toFixed(3);
  return o;
}
export function bounds(o: Part) {
  const t = (o.angle * Math.PI) / 180,
    cos = Math.abs(Math.cos(t)),
    sin = Math.abs(Math.sin(t));
  const x = (cos * o.w + sin * o.d) / 2,
    z = (cos * o.d + sin * o.w) / 2;
  return [o.x - x, o.z - z, o.x + x, o.z + z];
}
export function dimensions(
  o: Part,
  others: Part[],
  project: (x: number, z: number, y?: number) => number[],
) {
  const t = (o.angle * Math.PI) / 180;
  function corner(x: number, z: number) {
    return project(
      o.x + Math.cos(t) * x + Math.sin(t) * z,
      o.z - Math.sin(t) * x + Math.cos(t) * z,
    );
  }
  function line(a: number[], b: number[], v: number, color = "#185edf") {
    const x = (a[0] + b[0]) / 2,
      y = (a[1] + b[1]) / 2;
    return `<g stroke="${color}" stroke-width="1.6"><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><circle cx="${a[0]}" cy="${a[1]}" r="2"/><circle cx="${b[0]}" cy="${b[1]}" r="2"/><rect x="${x - 33}" y="${y - 10}" width="66" height="20" rx="4" fill="white"/><text x="${x}" y="${y + 4}" fill="${color}" stroke="none" text-anchor="middle" font-size="12">${v.toFixed(2)} m</text></g>`;
  }
  const w = o.w / 2,
    d = o.d / 2;
  let result =
    line(corner(-w, d + 0.3), corner(w, d + 0.3), o.w) +
    line(corner(w + 0.3, -d), corner(w + 0.3, d), o.d);
  if (o.t >= 9) return result;
  if (o.h) {
    const x = o.x - Math.cos(t) * w + Math.sin(t) * d,
      z = o.z + Math.sin(t) * w + Math.cos(t) * d;
    const a = project(x, z, o.y || 0),
      b = project(x, z, (o.y || 0) + o.h);
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 42) result += line(a, b, o.h);
  }
  const a = bounds(o);
  let best = Infinity,
    gap = "";
  for (const v of others) {
    if (v.t >= 9 || v.hidden) continue;
    const b = bounds(v);
    for (let k = 0; k < 2; k++) {
      const j = 1 - k,
        l = Math.max(a[j], b[j]),
        r = Math.min(a[j + 2], b[j + 2]);
      if (l > r) continue;
      const p = Math.min(a[k + 2], b[k + 2]),
        q = Math.max(a[k], b[k]);
      if (q <= p || q - p >= best) continue;
      best = q - p;
      const point = (s: number) =>
        k ? project((l + r) / 2, s) : project(s, (l + r) / 2);
      gap = line(point(p), point(q), best, "#04765c");
    }
  }
  return result + gap;
}
