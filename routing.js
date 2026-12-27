import { axis } from "./rack";
export function destination({ o, c }) {
  const X = axis(o, "w"),
    Y = axis(o, "h"),
    col = c.i % o.c,
    row = Math.floor(c.i / o.c);
  const a = (o.angle * Math.PI) / 180,
    x = (X[col] + X[col + c.n] - o.w) / 2,
    z = o.d / 2 + 1.12;
  return {
    x: o.x + x * Math.cos(a) + z * Math.sin(a),
    z: o.z - x * Math.sin(a) + z * Math.cos(a),
    yaw: a + Math.PI,
    y: (o.y || 0) + 0.2 + Y[row],
    width: X[col + c.n] - X[col],
    height: Y[row + (c.rows || 1)] - Y[row],
  };
}
export function obstacles(parts) {
  const blocks = parts
    .filter((o) => o.t < 9 && o.t !== 7)
    .map((o) => {
      const a = (o.angle * Math.PI) / 180;
      return { ...o, C: Math.cos(a), S: Math.sin(a) };
    });
  return (x, z, r = 0.97) =>
    blocks.some((o) => {
      const u = x - o.x,
        v = z - o.z;
      return (
        Math.hypot(
          Math.max(0, Math.abs(u * o.C - v * o.S) - o.w / 2),
          Math.max(0, Math.abs(u * o.S + v * o.C) - o.d / 2),
        ) < r
      );
    });
}
// A* on a target-aligned lattice. Check the swept segment before shortening turns.
export function route(start, end, blocked) {
  const step = 0.35,
    point = (i, j) => ({ x: end.x + i * step, z: end.z + j * step });
  function clear(a, b) {
    const count = Math.max(
      1,
      Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.12),
    );
    for (let i = 0; i <= count; i++)
      if (
        blocked(
          a.x + ((b.x - a.x) * i) / count,
          a.z + ((b.z - a.z) * i) / count,
        )
      )
        return false;
    return true;
  }
  if (blocked(end.x, end.z) || blocked(start.x, start.z)) return null;
  if (clear(start, end)) return [start, end];
  const open = [],
    cost = new Map();
  function push(i, j, g, prev) {
    const key = i + "," + j;
    if ((cost.get(key) ?? Infinity) <= g) return;
    cost.set(key, g);
    const n = { i, j, g, key, prev, f: g + Math.hypot(i, j), p: point(i, j) };
    let k = open.length;
    while (k && open[(k - 1) >> 1].f > n.f) {
      open[k] = open[(k - 1) >> 1];
      k = (k - 1) >> 1;
    }
    open[k] = n;
  }
  function pop() {
    const n = open[0],
      tail = open.pop();
    if (open.length) {
      let k = 0;
      while (2 * k + 1 < open.length) {
        let j = k * 2 + 1;
        if (open[j + 1]?.f < open[j].f) j++;
        if (open[j].f >= tail.f) break;
        open[k] = open[j];
        k = j;
      }
      open[k] = tail;
    }
    return n;
  }
  const i = Math.round((start.x - end.x) / step),
    j = Math.round((start.z - end.z) / step);
  push(i, j, 0, null);
  while (open.length && cost.size < 30000) {
    const n = pop();
    if (n.g !== cost.get(n.key)) continue;
    if (!n.i && !n.j) {
      const path = [];
      for (let v = n; v; v = v.prev) path.push(v.p);
      path.push(start);
      path.reverse();
      const out = [start];
      for (let a = 0; a < path.length - 1;) {
        let b = path.length - 1;
        while (b > a && !clear(path[a], path[b])) b--;
        if (b === a) return null;
        out.push(path[b]);
        a = b;
      }
      return out;
    }
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const x = n.i + a,
          z = n.j + b,
          g = n.g + Math.hypot(a, b);
        if ((cost.get(x + "," + z) ?? Infinity) <= g) continue;
        if (clear(n.p, point(x, z))) push(x, z, g, n);
      }
  }
  return null;
}
