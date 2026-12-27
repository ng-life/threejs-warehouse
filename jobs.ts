import type { Bin, Job, Movement, Part, Stop } from "./types";
import { entries, status } from "./inventory";
import { route, obstacles, destination } from "./routing.js";

type Slot = ReturnType<typeof entries>[number];
export type Work = { objects: Part[]; jobs: Job[]; movements: Movement[] };
export type Request = { bin: string; qty: number; order: string };
export type Scan = {
  mode: "入库" | "出库" | "移库";
  source: string;
  target: string;
  sku: string;
  name: string;
  qty: number;
  note: string;
};
type Point = { x: number; z: number };
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message);
}
const number = (value: number) =>
  Number.isSafeInteger(value) && value >= 0 && value <= 999999999;
const normal = (value: string) => value.trim().toUpperCase();
export function resolve(slots: Slot[], value: string) {
  const key = normal(value);
  if (!key) return;
  return (
    slots.find((v) => v.id === key) || slots.find((v) => v.c.tag?.id === key)
  );
}
export function next(job: Job) {
  return job.stops.find((s) => s.confirmed === undefined);
}
export const total = (s: Stop) =>
  s.lines.reduce((sum, line) => sum + line.qty, 0);
export function reserved(jobs: Job[]) {
  return new Set(
    jobs
      .filter((j) => j.state === "active")
      .flatMap((j) => j.stops.filter((s) => !s.confirmed).map((s) => s.bin)),
  );
}
export function checkJobs(objects: Part[], jobs: Job[]) {
  if (!jobs.some((j) => j.state === "active")) return;
  const bins = new Map(entries(objects).map((v) => [v.id, v.c]));
  for (const j of jobs)
    if (j.state === "active") {
      for (const stop of j.stops)
        if (!stop.confirmed) {
          const c = bins.get(stop.bin);
          check(
            c &&
              status(c) <= 1 &&
              (c.inventory?.sku || "") === stop.sku &&
              (c.inventory?.name || "") === stop.name &&
              (c.inventory?.qty || 0) === stop.expected &&
              c.tag?.id === stop.device,
            "货位 " + stop.bin + " 正在作业，请先完成或取消任务",
          );
          if (j.kind === "pick" && next(j) === stop && c.tag)
            check(c.tag.lit, "请保持当前拣货标签亮灯");
        }
    }
}
// Minimum open tour over the computed pedestrian path lengths.
function itinerary(objects: Part[], slots: Slot[]) {
  const blocked = obstacles(objects);
  const start = {
    x: 0,
    z:
      Math.max(
        0,
        ...objects
          .filter((o) => o.t < 9)
          .map((o) => o.z + Math.hypot(o.w, o.d) / 2),
      ) + 1,
  };
  const points = [start, ...slots.map(destination)],
    n = slots.length;
  const paths: Point[][][] = points.map(() => points.map(() => []));
  const costs = points.map(() => points.map(() => 0));
  for (let i = 0; i <= n; i++)
    for (let j = i + 1; j <= n; j++) {
      const path = route(points[i], points[j], (x: number, z: number) =>
        blocked(x, z, 0.3),
      ) as Point[] | null;
      check(path, "无法到达 " + slots[j - 1].id + "，请检查通道和货架朝向");
      paths[i][j] = path;
      paths[j][i] = [...path].reverse();
      costs[i][j] = costs[j][i] = path
        .slice(1)
        .reduce(
          (sum, p, k) => sum + Math.hypot(p.x - path[k].x, p.z - path[k].z),
          0,
        );
    }
  const memo = new Map<number, { length: number; order: number[] }>();
  function solve(i: number, mask: number): { length: number; order: number[] } {
    if (!mask) return { length: 0, order: [] };
    const key = mask * 16 + i,
      old = memo.get(key);
    if (old) return old;
    let result = { length: Infinity, order: [] as number[] };
    for (let k = 0; k < n; k++)
      if (mask & (1 << k)) {
        const rest = solve(k + 1, mask ^ (1 << k)),
          length = costs[i][k + 1] + rest.length;
        if (length < result.length)
          result = { length, order: [k, ...rest.order] };
      }
    memo.set(key, result);
    return result;
  }
  const best = solve(0, (1 << n) - 1);
  let from = 0;
  const path = [start];
  for (const i of best.order) {
    path.push(...paths[from][i + 1].slice(1));
    from = i + 1;
  }
  return { order: best.order, path, distance: best.length };
}
function light(slots: Slot[], stop: Stop | undefined, value: boolean) {
  if (!stop?.device) return;
  const tag = slots.find((v) => v.id === stop.bin)?.c.tag;
  if (tag?.id === stop.device) tag.lit = value;
}
export function createJob(
  w: Work,
  kind: Job["kind"],
  owner: string,
  requests: Request[],
) {
  owner = owner.trim();
  check(owner && owner.length <= 40, "请填写负责人");
  check(requests.length, "请添加货位");
  const slots = entries(w.objects),
    busy = reserved(w.jobs),
    group = new Map<Slot, Stop>();
  const existing = new Set(
    w.jobs.flatMap((j) =>
      j.stops
        .filter((s) => j.state !== "cancelled" || s.confirmed)
        .flatMap((s) => s.lines.map((l) => l.order)),
    ),
  );
  for (const r of requests) {
    const v = resolve(slots, r.bin);
    check(v, "找不到货位 " + r.bin);
    check(!busy.has(v.id), v.id + " 已有未完成任务");
    const a = v.c.inventory;
    check(status(v.c) <= 1, "预留、锁定或禁用货位不可作业");
    const stop: Stop = group.get(v) || {
      bin: v.id,
      sku: a?.sku || "",
      name: a?.name || "",
      expected: a?.qty || 0,
      device: v.c.tag?.id,
      lines: [],
    };
    if (kind === "pick") {
      const order = normal(r.order);
      check(order && order.length <= 48, "请填写订单号");
      check(!existing.has(order), "订单 " + order + " 已分配");
      check(number(r.qty) && r.qty > 0, "数量须为正整数");
      check(
        !stop.lines.some((l) => l.order === order),
        "同一订单的相同货位请合并数量",
      );
      stop.lines.push({ order, qty: r.qty });
      check(total(stop) <= stop.expected, v.id + " 可用库存不足");
    } else check(!group.has(v), "重复盘点货位");
    group.set(v, stop);
  }
  check(group.size <= 12, "单批最多 12 个不同货位");
  const stops = [...group.values()],
    plan = itinerary(w.objects, [...group.keys()]);
  const job: Job = {
    id:
      (kind === "pick" ? "PK" : "CC") +
      String(w.jobs.length + 1).padStart(4, "0"),
    kind,
    owner,
    at: Date.now(),
    state: "active",
    path: plan.path,
    distance: plan.distance,
    stops: plan.order.map((i) => stops[i]),
  };
  w.jobs.unshift(job);
  if (kind === "pick") light(slots, next(job), true);
}
function post(
  w: Work,
  v: Slot,
  qty: number,
  sku: string,
  name: string,
  note: string,
) {
  const before = v.c.inventory?.qty || 0;
  check(number(qty), "库存不足或超过数量上限");
  if (qty) v.c.inventory = { state: 1, qty, sku, name };
  else delete v.c.inventory;
  if (qty !== before)
    w.movements.push({
      code: v.id,
      at: Date.now(),
      sku,
      name,
      note,
      delta: qty - before,
      after: qty,
    });
}
export function advance(
  w: Work,
  id: string,
  command: "cancel" | "scan" | "button" | "count" | "settle" | "assign",
  input = "",
  actual?: number,
) {
  const j = w.jobs.find((job) => job.id === id);
  check(j && j.state === "active", "未找到进行中的任务");
  const slots = entries(w.objects),
    current = next(j);
  if (command === "cancel") {
    if (j.kind === "pick") light(slots, current, false);
    j.state = "cancelled";
    return;
  }
  checkJobs(w.objects, w.jobs);
  if (command === "assign") {
    check(input.trim() && input.length <= 40, "请输入负责人");
    j.owner = input.trim();
    return;
  }
  if (command === "settle") {
    check(
      j.kind === "count" && j.stops.every((s) => number(s.actual!)),
      "请先完成全部实盘",
    );
    for (const s of j.stops) {
      const v = resolve(slots, s.bin)!;
      post(w, v, s.actual!, s.sku, s.name, j.id + " 盘点调账 · " + j.owner);
      s.confirmed = Date.now();
    }
    j.state = "done";
    return;
  }
  const s =
    j.kind === "count" ? j.stops.find((v) => v.actual === undefined) : current;
  check(s, "没有待操作货位");
  const slot = resolve(slots, s.bin)!;
  if (command === "button")
    check(
      s.device && s.device === normal(input) && slot.c.tag?.lit,
      "标签未亮灯或已变更",
    );
  else
    check(resolve(slots, input)?.id === s.bin, "扫码不匹配，请扫描 " + s.bin);
  if (j.kind === "count") {
    check(
      command === "count" && actual !== undefined && number(actual),
      "请输入非负整数实盘数量",
    );
    check(s.expected || !actual, "空货位发现实物，请取消任务并先登记货物");
    s.actual = actual;
    return;
  }
  check(command === "button" || command === "scan", "指令错误");
  post(
    w,
    slot,
    s.expected - total(s),
    s.sku,
    s.name,
    j.id +
      " 拣货 · " +
      j.owner +
      " · " +
      s.lines.map((l) => l.order + "×" + l.qty).join("、"),
  );
  light(slots, s, false);
  s.confirmed = Date.now();
  if (next(j)) light(slots, next(j), true);
  else j.state = "done";
}
export function scanStock(w: Work, form: Scan) {
  const slots = entries(w.objects),
    busy = reserved(w.jobs);
  function get(key: string) {
    const v = resolve(slots, key);
    check(v, "请扫描有效货位码或标签编号");
    check(!busy.has(v.id), v.id + " 正在作业");
    check(status(v.c) <= 1, "该货位已预留、锁定或禁用");
    return v;
  }
  const v = get(form.source),
    a = v.c.inventory,
    n = form.qty,
    sku = form.sku.trim(),
    name = form.name.trim();
  check(number(n) && n > 0, "操作数量须为正整数");
  check(!sku || !a || sku === a.sku, "SKU 与库存不符");
  check(!name || !a || name === a.name, "货物名称不匹配");
  const note = "PDA " + form.mode + " " + form.note.trim();
  if (form.mode === "入库") {
    check(a || sku, "新货物必须填写 SKU");
    post(w, v, (a?.qty || 0) + n, a?.sku || sku, a?.name || name, note);
    return;
  }
  check(a && a.qty >= n, "库存不足");
  if (form.mode === "移库") {
    const to = get(form.target),
      dest = to.c.inventory;
    check(to !== v, "目标与来源不能相同");
    check(
      !dest || (!!a.sku && a.sku === dest.sku && a.name === dest.name),
      "目标货位已有不同货物",
    );
    post(w, to, (dest?.qty || 0) + n, a.sku, a.name, note + " ← " + v.id);
    post(w, v, a.qty - n, a.sku, a.name, note + " → " + to.id);
  } else post(w, v, a.qty - n, a.sku, a.name, note);
}
