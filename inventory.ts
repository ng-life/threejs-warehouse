import { assignZones, valid, zoneId } from "./zones";
import type { Part, Bin } from "./types";
import { slots, axis } from "./rack";
export const labels = ["空闲", "已占用", "已预留", "已锁定", "已禁用"];
export const colors = ["#12ae83", "#2474f6", "#ec9917", "#e25555", "#8795ab"];
export const status = (c: Bin) => c?.inventory?.state ?? 0;
const pad = (n: number | string) => String(n).padStart(2, "0");
export function code(o: Part, c: Bin) {
  return [zoneId(o), o.id, 1 + Math.floor(c.i / o.c), 1 + (c.i % o.c)]
    .map((v, i) => (i ? pad(v) : v))
    .join("-");
}
export function entries(objects: Part[]) {
  assignZones(objects);
  return objects
    .filter((o) => !o.t)
    .flatMap((o) => o.cells.map((c) => ({ o, c, id: code(o, c) })))
    .sort((a, b) => a.o.id - b.o.id || a.c.i - b.c.i);
}
export function readLayout(text: string): Part[] {
  const data = JSON.parse(text),
    list = Array.isArray(data)
      ? data
      : data.version === 3
        ? data.objects
        : null;
  function check(ok: unknown) {
    if (!ok) throw Error("格式不正确");
  }
  const int = (n: number, l: number, h: number) =>
    Number.isSafeInteger(n) && n >= l && n <= h;
  const str = (v: unknown) => typeof v === "string" && v.length <= 100;
  const ids = new Set();
  const devices = new Set<string>();
  check(Array.isArray(list) && list.length <= 500);
  for (const o of list) {
    check(o.kind === undefined || (o.t === 5 && int(o.kind, 0, 7)));
    check(
      o.asset === undefined ||
        (o.t === 5 &&
          o.kind === undefined &&
          typeof o.asset === "string" &&
          o.asset.length <= 819200 &&
          /^[A-Za-z0-9+\/]+=*$/.test(o.asset)),
    );
    check(o.bundle === undefined || (str(o.bundle) && o.bundle.length > 0));
    check(o.beam === undefined || (o.t === 2 && typeof o.beam === "boolean"));
    check(
      o.y === undefined ||
        ([0, 1, 2].includes(o.t) &&
          Number.isFinite(o.y) &&
          o.y >= 0 &&
          o.y <= 50),
    );
    check(o.outline === undefined || (o.t === 11 && valid(o.outline)));
    check(
      int(o.id, 1, 1e9) &&
        !ids.has(o.id) &&
        int(o.t, 0, 11) &&
        (o.color === undefined ||
          (typeof o.color === "string" && /^#[0-9a-f]{6}$/i.test(o.color))) &&
        str(o.name) &&
        int(o.c, 1, 10) &&
        int(o.r, 1, 10),
    );
    ids.add(o.id);
    check(
      [o.w, o.d, o.h].every((v) => Number.isFinite(v) && v >= 0.1 && v <= 50) &&
        [o.x, o.z, o.angle].every(Number.isFinite),
    );
    check(Array.isArray(o.cells) && o.cells.length <= 100);
    for (const [key, n] of [
      ["w", o.c],
      ["h", o.r],
    ]) {
      const p = o[key + "Parts"];
      if (p !== undefined)
        check(
          Array.isArray(p) &&
            p.length === n &&
            p.every((v) => Number.isFinite(v) && v > 0 && v <= 50),
        );
    }
    const taken = new Set();
    for (const c of o.cells) {
      if (c.tag !== undefined) {
        check(
          !o.t &&
            typeof c.tag?.id === "string" &&
            /^[A-Z0-9_-]{1,32}$/.test(c.tag.id) &&
            typeof c.tag.lit === "boolean" &&
            !devices.has(c.tag.id),
        );
        devices.add(c.tag.id);
      }
      check(
        int(c.i, 0, o.r * o.c - 1) &&
          int(c.n, 1, o.c - (c.i % o.c)) &&
          int(c.rows ?? 1, 1, o.r - Math.floor(c.i / o.c)),
      );
      for (const i of slots(c, o.c)) {
        check(!taken.has(i));
        taken.add(i);
      }
      const a = c.inventory;
      if (a !== undefined)
        check(
          int(a.state, 1, 4) &&
            str(a.sku) &&
            str(a.name) &&
            int(a.qty, a.state === 1 ? 1 : 0, a.state === 1 ? 999999999 : 0),
        );
    }
  }
  return list;
}
export function details(o: Part, c: Bin, esc: (s: string) => string) {
  const a: Partial<NonNullable<Bin["inventory"]>> = c.inventory || {},
    row = Math.floor(c.i / o.c),
    col = c.i % o.c,
    X = axis(o, "w"),
    Y = axis(o, "h");
  return `<h3>货位详情</h3><div class="badge">${code(o, c)}</div>
 <p>${esc(o.name)} · 第 ${row + 1} 层 · 第 ${col + 1} 列<br>长 × 深 × 高（m）<br>${[X[col + c.n] - X[col], o.d, Y[row + (c.rows || 1)] - Y[row]].map((v) => v.toFixed(2)).join(" × ")}</p>
 <h4>库存信息</h4><form id="inventory">
 <label>状态<select name="state">${labels.map((l, i) => '<option value="' + i + '" ' + (status(c) === i ? "selected" : "") + ">" + l + "</option>").join("")}</select></label>
 <div id="goods"><label>货物名称<input name="name" maxlength="60" value="${esc(a.name || "")}"></label>
 <label>SKU<input name="sku" maxlength="60" value="${esc(a.sku || "")}"></label>
 <label>库存数量<input name="qty" type="number" min="1" max="999999999" required value="${a.qty || 1}"></label></div>
 <button class="primary">更新货位</button></form><p>更新后点击顶部保存，将布局与库存一起写入本机。</p>`;
}
