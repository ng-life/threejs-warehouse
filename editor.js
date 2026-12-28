import { bounds } from "./drafting.ts";
export function envelope(list) {
  const b = list.map(bounds);
  const [l, f, r, t] = [0, 1, 2, 3].map((i) =>
    (i < 2 ? Math.min : Math.max)(...b.map((a) => a[i])),
  );
  return { x: (l + r) / 2, z: (f + t) / 2, w: r - l, d: t - f, angle: 0, t: 0 };
}
export function units(list) {
  const map = new Map();
  for (const v of list) {
    const key = v.bundle || v;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(v);
  }
  return [...map.values()];
}
export function rotate(list) {
  for (const members of units(list)) {
    const { x, z } = envelope(members);
    for (const v of members) {
      const dx = v.x - x;
      v.x = x + v.z - z;
      v.z = z - dx;
      v.angle = (v.angle + 90) % 360;
    }
  }
}
export function arrange(list, key) {
  const axis = key[0],
    size = axis === "x" ? "w" : "d",
    side = Number(key.slice(1));
  const blocks = units(list).map((items) => ({ ...envelope(items), items }));
  const edge = (b) => b[axis] + (side * b[size]) / 2;
  function move(b, delta) {
    for (const v of b.items) v[axis] += delta;
  }
  if (Number.isFinite(side)) {
    const target = edge(blocks.at(-1));
    blocks.forEach((b) => move(b, target - edge(b)));
    return true;
  }
  blocks.sort((a, b) => a[axis] - b[axis]);
  const first = blocks[0],
    last = blocks.at(-1);
  let pos = first[axis] - first[size] / 2;
  const gap =
    (last[axis] +
      last[size] / 2 -
      pos -
      blocks.reduce((a, b) => a + b[size], 0)) /
    (blocks.length - 1);
  if (gap < -1e-7) return false;
  for (const b of blocks) {
    move(b, pos + b[size] / 2 - b[axis]);
    pos += b[size] + gap;
  }
  return true;
}
export function magnet(box, others, project) {
  let svg = "";
  for (const [k, s, j] of [
    ["x", "w", "z"],
    ["z", "d", "x"],
  ]) {
    let best = 0.125,
      hit;
    for (const o of others) {
      if (o.hidden || o.t >= 9) continue;
      const b = envelope([o]);
      for (const [a, c] of [
        [0, 0],
        [-1, -1],
        [1, 1],
        [-1, 1],
        [1, -1],
      ]) {
        const target = b[k] + (c * b[s]) / 2,
          delta = target - box[k] - (a * box[s]) / 2;
        if (Math.abs(delta) < best) {
          best = Math.abs(delta);
          hit = { target, delta, b };
        }
      }
    }
    if (!hit) continue;
    box[k] += hit.delta;
    const point = (v) =>
      k === "x" ? project(hit.target, v) : project(v, hit.target);
    const [x, y] = point(Math.min(box[j], hit.b[j]) - 1),
      [u, v] = point(Math.max(box[j], hit.b[j]) + 1);
    svg +=
      '<line x1="' +
      x +
      '" y1="' +
      y +
      '" x2="' +
      u +
      '" y2="' +
      v +
      '" stroke="#df368f" stroke-width="2" stroke-dasharray="6 4"/>';
  }
  return svg;
}
export function cleanRack(source) {
  const o = structuredClone(source);
  delete o.bundle;
  o.stock = false;
  o.x = o.z = o.y = 0;
  o.name = "";
  o.cells = o.cells.map(({ i, n, rows }) => ({ i, n, rows }));
  return o;
}
