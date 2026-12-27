import type { Part } from "./types";
export type Vertex = [number, number];
const cross = ([x, y]: Vertex, [a, b]: Vertex, [c, d]: Vertex) =>
  (a - x) * (d - y) - (b - y) * (c - x);
function between(p: Vertex, a: Vertex, b: Vertex) {
  return (
    Math.abs(cross(a, b, p)) < 1e-9 &&
    p.every(
      (n, i) =>
        n >= Math.min(a[i], b[i]) - 1e-9 && n <= Math.max(a[i], b[i]) + 1e-9,
    )
  );
}
export function valid(points: Vertex[]) {
  if (
    !Array.isArray(points) ||
    points.length < 3 ||
    points.length > 128 ||
    points.some(
      (p) =>
        !Array.isArray(p) ||
        p.length !== 2 ||
        p.some((n) => !Number.isFinite(n) || Math.abs(n) > 0.50001),
    )
  )
    return false;
  const n = points.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = points[i],
      b = points[(i + 1) % n];
    area += cross([0, 0], a, b);
    if (
      between(points[(i + 2) % n], a, b) ||
      between(a, b, points[(i + 2) % n])
    )
      return false;
    for (let j = i + 2; j < n; j++) {
      if (!i && j === n - 1) continue;
      const c = points[j],
        d = points[(j + 1) % n];
      if (
        between(c, a, b) ||
        between(d, a, b) ||
        between(a, c, d) ||
        between(b, c, d) ||
        (cross(a, b, c) * cross(a, b, d) < 0 &&
          cross(c, d, a) * cross(c, d, b) < 0)
      )
        return false;
    }
  }
  return Math.abs(area) > 1e-6;
}
export function polygon(points: Vertex[]) {
  const X = points.map((p) => p[0]),
    Z = points.map((p) => p[1]);
  const w = +(Math.max(...X) - Math.min(...X)).toFixed(4),
    d = +(Math.max(...Z) - Math.min(...Z)).toFixed(4);
  const x = Math.min(...X) + w / 2,
    z = Math.min(...Z) + d / 2;
  const outline = points.map(([a, b]): Vertex => [(a - x) / w, (b - z) / d]);
  if (Math.min(w, d) < 0.1 || Math.max(w, d) > 50 || !valid(outline))
    return null;
  return { x, z, w, d, outline, color: "#5a9bf4" };
}
function contains(zone: Part, rack: Part) {
  const t = (zone.angle * Math.PI) / 180,
    dx = rack.x - zone.x,
    dz = rack.z - zone.z;
  const x = (dx * Math.cos(t) - dz * Math.sin(t)) / zone.w,
    y = (dx * Math.sin(t) + dz * Math.cos(t)) / zone.d;
  if (Math.max(Math.abs(x), Math.abs(y)) > 0.500001) return false;
  const points = zone.outline;
  if (!points) return true;
  let inside = false;
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    if (between([x, y], a, b)) return true;
    if (
      a[1] > y !== b[1] > y &&
      x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside;
}
const zones = new WeakMap<Part, string>();
export const zoneId = (o: Part) =>
  o.t === 11 ? "Z" + String(o.id).padStart(2, "0") : zones.get(o) || "A";
export function assignZones(objects: Part[]) {
  const areas = objects.filter((o) => o.t === 11).sort((a, b) => b.id - a.id);
  for (const o of objects)
    if (!o.t) {
      const zone = areas.find((v) => contains(v, o));
      zones.set(o, zone ? zoneId(zone) : "A");
    }
}
