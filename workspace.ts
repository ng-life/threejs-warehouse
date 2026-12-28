import { checkJobs } from "./jobs";
import { reactive } from "vue";
import type { Warehouse, Part, Movement } from "./types";
import { readLayout } from "./inventory";
const key = "warehouse.workspace.v4";
interface Store {
  current: string;
  list: Warehouse[];
}
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
let stored = localStorage.getItem(key);
let data: Store = stored ? JSON.parse(stored) : { current: uid(), list: [] };
export function initialize(defaults: Part[]) {
  if (!data.list.length)
    data.list.push({
      id: data.current,
      name: "一号仓库",
      objects: localStorage.warehouse
        ? readLayout(localStorage.warehouse)
        : defaults,
      revision: 0,
    });
  return structuredClone(active().objects);
}
export const ui = reactive({
  dirty: false,
  managing: false,
  undo: false,
  redo: false,
  version: 0,
});
export function list() {
  void ui.version;
  return data.list;
}
export function active() {
  return list().find((w) => w.id === data.current)!;
}
function write(next: Store) {
  if (localStorage.getItem(key) !== stored)
    throw Error("其他标签页已修改仓库，请先导出备份再刷新");
  const text = JSON.stringify(next);
  localStorage.setItem(key, text);
  stored = text;
  data = next;
  ui.version++;
}
function archive(w: Warehouse, objects: Part[]) {
  if (JSON.stringify(w.objects) === JSON.stringify(objects)) return w.versions;
  const previous = { at: Date.now(), objects: w.objects };
  return [previous, ...(w.versions || [])].slice(0, 10);
}
export function save(
  objects: Part[],
  movements: Movement[],
  jobs = active().jobs || [],
) {
  checkJobs(objects, jobs);
  write({
    ...data,
    list: list().map((w) =>
      w === active()
        ? {
            ...w,
            versions: archive(w, objects),
            jobs: structuredClone(jobs),
            movements: structuredClone(movements),
            objects: structuredClone(objects),
          }
        : w,
    ),
  });
}
export function change(id: string) {
  const w = list().find((v) => v.id === id)!;
  write({ ...data, current: id });
  return structuredClone(w.objects);
}
export function create(name: string) {
  const id = uid();
  write({
    current: id,
    list: [...list(), { id, name, revision: 0, objects: [] }],
  });
}
export function rename(name: string) {
  write({
    ...data,
    list: list().map((w) => (w === active() ? { ...w, name } : w)),
  });
}
export function remove() {
  const remaining = list().filter((w) => w !== active());
  if (!remaining.length) throw Error("请至少保留一个仓库");
  write({ current: remaining[0].id, list: remaining });
}
export async function sync(direction: "push" | "pull") {
  const w = active();
  const url = "/api/warehouses/" + w.id;
  const res = await fetch(
    url,
    direction === "push"
      ? {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: w.name,
            revision: w.revision,
            objects: w.objects,
          }),
        }
      : { cache: "no-store" },
  );
  if (!res.ok)
    throw Error(
      res.status === 409
        ? "版本冲突，请先导出备份再拉取"
        : res.status === 404
          ? "服务端暂无此仓库"
          : "同步失败，请检查服务和数据大小",
    );
  const result = await res.json();
  if (active() !== w) throw Error("本地数据已变化，请重新同步");
  if (!Number.isSafeInteger(result.revision)) throw Error("服务端响应无效");
  const next =
    direction === "push"
      ? { ...w, revision: result.revision }
      : {
          ...w,
          versions: archive(w, result.objects),
          id: w.id,
          name: result.name,
          revision: result.revision,
          objects: readLayout(JSON.stringify(result.objects)),
        };
  checkJobs(next.objects, w.jobs || []);
  write({ ...data, list: list().map((o) => (o === w ? next : o)) });
}
export async function recover(id: string) {
  if (!/^[a-f0-9]{32}$/.test(id)) throw Error("仓库 ID 格式不正确");
  if (list().some((w) => w.id === id))
    throw Error("本机已有此仓库，请切换后拉取");
  const res = await fetch("/api/warehouses/" + id, { cache: "no-store" });
  if (!res.ok) throw Error("未找到仓库，请检查 ID 与服务地址");
  const w = await res.json();
  if (
    w.id !== id ||
    typeof w.name !== "string" ||
    !Number.isSafeInteger(w.revision)
  )
    throw Error("服务端响应无效");
  const objects = readLayout(JSON.stringify(w.objects));
  let name = w.name;
  for (let n = 2; list().some((v) => v.name === name); n++)
    name = w.name.slice(0, 16) + " (" + n + ")";
  write({
    current: id,
    list: [...list(), { id, name, objects, revision: w.revision }],
  });
}
