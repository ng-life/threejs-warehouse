import type { Part, Bin } from "./types";
export function axis(o: Part, key: "w" | "h") {
  const count = key === "w" ? o.c : o.r;
  const weights: number[] =
    o[key === "w" ? "wParts" : "hParts"] || Array(count).fill(1);
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.reduce(
    (a, b) => [...a, a.at(-1)! + (o[key] * b) / total],
    [0],
  );
}
export function slots(cell: Bin, c: number) {
  return Array.from(
    { length: cell.n * (cell.rows || 1) },
    (_, j) => cell.i + (j % cell.n) + Math.floor(j / cell.n) * c,
  );
}
export function rectangle(c: number, list: Bin[]) {
  const ids = list.flatMap((a) => slots(a, c)),
    xs = ids.map((i) => i % c),
    ys = ids.map((i) => Math.floor(i / c));
  const x = Math.min(...xs),
    y = Math.min(...ys),
    n = Math.max(...xs) - x + 1,
    rows = Math.max(...ys) - y + 1;
  return n * rows === ids.length ? { i: y * c + x, n, rows } : null;
}
export function resize(o: Part, key: "r" | "c", value: number) {
  const { r, c } = o;
  o[key] = value;
  const size = key === "c" ? "w" : "h";
  const prop = key === "c" ? "wParts" : "hParts";
  if (o[prop]) {
    const parts = o[prop]!;
    const factor = o[size] / parts.reduce((a, b) => a + b, 0);
    const values = Array.from(
      { length: value },
      (_, i) => (parts[i] ?? parts.at(-1)!) * factor,
    );
    o[prop] = values;
    o[size] = +values.reduce((a, b) => a + b, 0).toFixed(4);
  }
  o.cells = o.cells
    .filter((v) => v.i % c < o.c && Math.floor(v.i / c) < o.r)
    .map((v) => {
      const x = v.i % c,
        y = Math.floor(v.i / c);
      return {
        ...v,
        i: y * o.c + x,
        n: Math.min(v.n, o.c - x),
        rows: Math.min(v.rows || 1, o.r - y),
      };
    });
  for (let i = 0; i < o.c * o.r; i++)
    if (i % o.c >= c || Math.floor(i / o.c) >= r) o.cells.push({ i, n: 1 });
}
export function mapCells(o: Part, picks: number[]) {
  const occupied = new Set(o.cells.flatMap((a) => slots(a, o.c)));
  let html = "";
  for (let i = 0; i < o.r * o.c; i++) {
    const cell = o.cells.find((a) => a.i === i);
    if (!cell && occupied.has(i)) continue;
    const rows = cell?.rows || 1;
    html +=
      '<button style="grid-column:' +
      (1 + (i % o.c)) +
      " / span " +
      (cell?.n || 1) +
      ";grid-row:" +
      (o.r - Math.floor(i / o.c) - rows + 1) +
      " / span " +
      rows +
      '" class="' +
      (picks.includes(i) ? "on" : "") +
      '" data-key="' +
      (cell ? "pick" : "fill") +
      i +
      '">' +
      (cell ? String(i + 1).padStart(2, "0") : "＋") +
      "</button>";
  }
  return html;
}
