import { catalog } from "./equipment";
import { prepare, assetStatus } from "./assets";
import { walk } from "./walk";
function label10(o) {
  return o.asset
    ? "导入模型"
    : o.kind != null
      ? catalog[o.kind][0]
      : o.beam
        ? "横梁"
        : names[o.t];
}
import { units, rotate, arrange, magnet, envelope, cleanRack } from "./editor";
import { reserved } from "./jobs";
import { Radio } from "lucide";
import { paintTag } from "./tags";
import { polygon, zoneId, assignZones } from "./zones";
import { handles } from "./handles";
import Exchange from "./Exchange.vue";
let vertices = [],
  hot = false,
  maximum = 0;
import { shape, dimensions, floorColors } from "./drafting";
import { code } from "./inventory";
import Overview from "./Overview.vue";
import { shallowRef } from "vue";
const overview = shallowRef({ all: [] });
import { createApp } from "vue";
import App from "./App.vue";
import { uid, ui, active, save, initialize } from "./workspace";
import { entries, details, status, readLayout } from "./inventory";
let pending = false;
let managing = false,
  isolated = false,
  query = "",
  filter = -1;
import "./style.css";
import { axis, slots, rectangle, resize, mapCells } from "./rack";
import { array, collision, behind } from "./layout";
import { QrCode, Move3d, ScanLine, Lock, LockOpen, Eye, EyeOff } from "lucide";
let group = [],
  snap = 0.1,
  view = "iso";
function select(list) {
  if (!managing && mode !== "cell") {
    const ids = new Set(list.map((v) => v.bundle).filter(Boolean));
    list = [
      ...objects.filter((v) => ids.has(v.bundle) && !list.includes(v)),
      ...list,
    ];
  }
  group = list;
  current = list.at(-1);
  picks = [];
}
function choose(o, multi) {
  select(
    multi
      ? group.includes(o)
        ? group.filter((v) => v !== o && (!o.bundle || v.bundle !== o.bundle))
        : [...group, o]
      : [o],
  );
}
function snapTo(v) {
  return snap ? +(Math.round(v / snap) * snap).toFixed(4) : +v.toFixed(3);
}
function fit() {
  S.fit(view);
}

import * as S from "./scene";
import {
  createIcons,
  Box,
  Layers,
  ListTree,
  Undo2,
  Redo2,
  Save,
  MousePointer2,
  Grid2x2,
  Hand,
  RotateCw,
  Copy,
  Trash2,
  Scan,
  ZoomIn,
  ZoomOut,
  Grid3x3,
  SlidersHorizontal,
  Combine,
  CircleHelp,
} from "lucide";
const icons = {
  Box,
  Layers,
  ListTree,
  Undo2,
  Redo2,
  Save,
  MousePointer2,
  Grid2x2,
  Hand,
  RotateCw,
  Copy,
  Trash2,
  Scan,
  ZoomIn,
  ZoomOut,
  Grid3x3,
  SlidersHorizontal,
  Combine,
  CircleHelp,
};
const $ = (s) => document.querySelector(s),
  names = [
    "货架",
    "立柱",
    "隔板",
    "托盘",
    "纸箱",
    "护栏",
    "墙体",
    "双开门",
    "窗户",
    "地面",
    "通道",
    "库区",
  ],
  dims = [
    [6, 3.3, 1.35],
    [0.18, 3, 0.18],
    [2, 0.12, 1],
    [1.3, 0.22, 1],
    [1, 0.86, 0.88],
    [2, 1, 0.11],
    [4, 3, 0.16],
    [1.8, 2.6, 0.16],
    [2, 2.6, 0.16],
    [8, 0.1, 6],
    [6, 0.1, 1.6],
    [5, 0.1, 4],
  ];
const icon = (x) => '<i data-lucide="' + x + '"></i>';
function btn(key, img, title = "", cls = "", disabled = false) {
  return (
    '<button data-key="' +
    key +
    '" class="' +
    cls +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    (img ? icon(img) : "") +
    title +
    "</button>"
  );
}
function make(t, id, z = 0) {
  if (t >= 13 && catalog[t - 13]) {
    const [, w, h, d] = catalog[t - 13];
    return { ...make(5, id, z), kind: t - 13, w, h, d };
  }
  if (t === 12) return { ...make(2, id, z), beam: true, d: 0.12, h: 0.15 };
  const [w, h, d] = dims[t];
  return {
    id,
    t,
    w,
    h,
    d,
    x: 0,
    z,
    angle: 0,
    name: "ABCDEFGHJKLM"[t] + String(id).padStart(2, "0"),
    r: 3,
    c: 4,
    stock: id <= 3,
    cells: t ? [] : Array.from({ length: 12 }, (_, i) => ({ i, n: 1 })),
  };
}
let objects = initialize([make(0, 1, 4.4), make(0, 2), make(0, 3, -4.4)]),
  current = objects[0],
  mode = "select",
  picks = [],
  past = [],
  future = [],
  dirty = false;
select(objects.filter((v) => !v.hidden).slice(0, 1));
$("section").innerHTML = names
  .slice(0, 6)
  .concat("横梁")
  .map(
    (n, i) =>
      '<button draggable="true" data-key="add' +
      (i === 6 ? 12 : i) +
      '"><img draggable="false" src="' +
      S.preview(make(i === 6 ? 12 : i, 0)) +
      '">' +
      n +
      "</button>",
  )
  .join("");
$("section").innerHTML += btn("templates", "grid-2x2", "模板库");
$("#equipment10").innerHTML = catalog
  .map(
    ([name], i) =>
      '<button draggable="true" data-key="add' +
      (13 + i) +
      '"><img draggable="false" src="' +
      S.preview(make(13 + i, 0)) +
      '">' +
      name +
      "</button>",
  )
  .join("");
$("#model10").onchange = async (e) => {
  const file = e.target.files[0],
    source = active().id;
  e.target.value = "";
  if (!file) return;
  if (file.size > 600 * 1024) return alert("模型上限 600 KiB，请精简后再导入");
  try {
    const src = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result.split(",")[1]);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
    const [w, h, d] = await prepare(src);
    if (source !== active().id || managing) return;
    add({ ...make(5, 4), w, h, d, asset: src });
  } catch (err) {
    alert(err.message || "读取模型失败");
  }
};
window.addEventListener("asset-ready", () => draw());
const libraryKey = "warehouse.rackTemplates.v9";
function templates() {
  return JSON.parse(localStorage.getItem(libraryKey) || "[]");
}
function showLibrary() {
  const d = $("#rackLibrary");
  d.querySelector("div").innerHTML =
    templates()
      .map(
        ({ title, rack }, i) =>
          "<h4>" +
          esc(title) +
          "</h4><p>" +
          rack.r +
          " 层 × " +
          rack.c +
          " 列 · " +
          rack.cells.length +
          " 个货位</p><p>" +
          [rack.w, rack.d, rack.h].join(" × ") +
          ' m</p><div class="row">' +
          btn("reuse" + i, "", "添加到场景", "primary") +
          btn("forget" + i, "", "删除", "danger") +
          "</div>",
      )
      .join("") || "<p>选择单个货架，在属性面板中保存模板。</p>";
  if (!d.open) d.showModal();
}
let movements = structuredClone(active().movements || []);
const snapshot = () => JSON.stringify([objects, current?.id, movements]);
function record(s = snapshot()) {
  past.push(s);
  if (past.length > 80) past.shift();
  future = [];
  dirty = true;
}
function restore(a, b) {
  if (!a.length) return;
  b.push(snapshot());
  let id;
  [objects, id, movements] = JSON.parse(a.pop());
  current = objects.find((o) => o.id === id);
  select(current ? [current] : []);
  dirty = true;
  draw();
}
function scene() {
  maximum = 0;
  if (managing && hot)
    for (const o of objects)
      if (!o.t)
        for (const c of o.cells)
          maximum = Math.max(maximum, c.inventory?.qty || 0);

  S.updateScene(
    objects.filter((o) => (managing ? !isolated || o === current : !o.hidden)),
    group,
    current,
    picks,
    managing,
    managing && hot ? Math.max(1, maximum) : 0,
  );
  S.render();
}
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
function draw() {
  clearTimeout(timer);
  if (mode !== "polygon") {
    vertices = [];
    $("#measure").innerHTML = "";
  }
  assignZones(objects);
  scene();
  document.body.classList.toggle("managing", managing);
  $("#manager").hidden = !managing;
  Object.assign(ui, {
    dirty,
    managing,
    undo: past.length > 0,
    redo: future.length > 0,
  });
  $("nav").innerHTML = [
    ["select", "mouse-pointer-2", "选择"],
    ["cell", "grid-2x2", "货位"],
    ["marquee", "scan-line", "框选"],
    ["pan", "hand", "平移"],
    ["axis", "move-3d", "三轴"],
    ["turn", "rotate-cw", "旋转"],
    ["copy", "copy", "复制"],
    ["remove", "trash-2", "删除"],
  ]
    .map(
      ([k, i, t], j) =>
        (j === 4 ? "<i></i>" : "") +
        btn(
          k,
          i,
          t,
          k === mode ? "on" : "",
          j === 4
            ? !current ||
                current.t !== 0 ||
                group.length !== 1 ||
                current.locked ||
                current.hidden
            : j >= 5 && !current,
        ),
    )
    .join("");
  $("footer").innerHTML =
    btn("fit", "scan") +
    btn("minus", "zoom-out") +
    btn("plus", "zoom-in") +
    btn("grid", "grid-3x3", "", S.grid.visible ? "on" : "") +
    '<select id="view" title="相机视角">' +
    Object.entries({
      iso: "轴侧图",
      top: "俯视图",
      front: "正视图",
      side: "侧视图",
    })
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '" ' +
          (view === k ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    '</select><select id="snap" title="网格与智能吸附，按 Alt 暂停智能吸附">' +
    [0, 0.1, 0.25, 0.5, 1]
      .map(
        (v) =>
          '<option value="' +
          v +
          '" ' +
          (v === snap ? "selected" : "") +
          ">" +
          (v ? "吸附 " + v + "m" : "关闭吸附") +
          "</option>",
      )
      .join("") +
    "</select>";
  $("output").textContent =
    mode === "cell"
      ? "点击货位可多选"
      : mode === "pan"
        ? "拖动画布平移"
        : "拖动组件移动 · 滚轮缩放";
  const collapsed = new Set(
    [...document.querySelectorAll("article details:not([open])")].map(
      (d) => d.dataset.type,
    ),
  );
  $("article").innerHTML = names
    .map((name, t) => {
      const items = objects.filter((o) => o.t === t);
      if (!items.length) return "";
      return (
        '<details data-type="' +
        t +
        '" ' +
        (collapsed.has(String(t)) ? "" : "open") +
        "><summary>" +
        (t === 5 ? "设备与设施" : name) +
        " · " +
        items.length +
        "</summary>" +
        items
          .map(
            (o) =>
              '<div class="tree">' +
              btn(
                "obj" + o.id,
                o.t ? "box" : "grid-2x2",
                esc(o.name) +
                  "<small>" +
                  (o.bundle ? "组合 · " : "") +
                  (o.t ? label10(o) : o.cells.length + " 货位") +
                  "</small>",
                group.includes(o) ? "on" : "",
              ) +
              btn(
                "lock" + o.id,
                o.locked ? "lock" : "lock-open",
                "",
                o.locked ? "on" : "",
              ) +
              btn(
                "hide" + o.id,
                o.hidden ? "eye-off" : "eye",
                "",
                o.hidden ? "on" : "",
              ) +
              "</div>",
          )
          .join("") +
        "</details>"
      );
    })
    .join("");
  if (group.length > 1)
    $("output").textContent = "已选 " + group.length + " 个组件";
  else if (mode === "marquee") $("output").textContent = "拖框选中组件中心";

  const o = current;
  let html = "<h3>" + icon("sliders-horizontal") + "属性面板</h3>";
  if (o) {
    const field = (k, n, min, max, step = "any") =>
      "<label>" +
      n +
      '<input data-field="' +
      k +
      '" ' +
      (k === "name"
        ? 'maxlength="24"'
        : 'type=number min="' +
          min +
          '" max="' +
          max +
          '" step="' +
          step +
          '"') +
      ' value="' +
      esc(String(o[k])) +
      '"></label>';
    html +=
      '<div class="on" style="padding:10px;border-radius:6px;overflow-wrap:anywhere">' +
      label10(o) +
      (o.asset ? " · " + assetStatus(o.asset) : "") +
      "　" +
      esc(o.name) +
      "</div>" +
      field("name", "名称") +
      '<div class="row">' +
      field("x", "X", -500, 500) +
      field("z", "Z", -500, 500) +
      "</div>" +
      field("angle", "旋转 (°)", -360, 360, "any");
    if (!o.t)
      html +=
        '<div class="row"><small>库区 ' +
        zoneId(o) +
        '</small><label>标高 Y<input type="number" min="0" max="50" step="any" data-field="y" value="' +
        (o.y || 0) +
        '"></label></div>';
    if ([1, 2].includes(o.t)) html += field("y", "标高 Y (m)", 0, 50);
    if (o.t === 11)
      html +=
        "<p>库区编号 " +
        zoneId(o) +
        " · " +
        objects.filter((v) => !v.t && zoneId(v) === zoneId(o)).length +
        " 组货架</p>";
    if (o.t >= 9)
      html +=
        '<label>区域颜色<input data-field="color" type="color" value="' +
        (o.color || floorColors[o.t - 9]) +
        '"></label>';
    if (!o.t) {
      html +=
        "<h4>货位管理　<small>已选 " +
        picks.length +
        " / " +
        o.cells.length +
        '</small></h4><div class="cells" style="grid-template-columns:repeat(' +
        o.c +
        ',1fr)">';
      html += mapCells(o, picks);

      html +=
        '</div><div class="row">' +
        btn("merge", "combine", "合并", "", picks.length < 2) +
        btn("del", "trash-2", "删除", "danger", !picks.length) +
        "</div><p>点击格子多选，连续矩形可跨层合并。</p>" +
        (o.cells.some((v) => (v.n > 1 || v.rows > 1) && picks.includes(v.i))
          ? btn("split", "", "拆分货位", "wide")
          : "") +
        '<h4>货架规格</h4><div class="row">' +
        field("r", "层数", 1, 10, 1) +
        field("c", "列数", 1, 10, 1) +
        "</div>";
    }
    html +=
      field("w", "长度 (m)", 0.1, 50) +
      field("d", "深度 (m)", 0.1, 50) +
      (o.t >= 9 ? "" : field("h", "高度 (m)", 0.1, 50)) +
      (!o.t
        ? btn("stock", "box", o.stock ? "隐藏示例纸箱" : "显示示例纸箱", "wide")
        : "");
  } else html += "<p>选择组件以编辑属性</p>";
  if (o && !o.t) {
    html +=
      "<details><summary>分层高度与列宽 (m)</summary>" +
      ["h", "w"]
        .map((key) => {
          const values = axis(o, key);
          return values
            .slice(1)
            .map(
              (v, j) =>
                "<label>第 " +
                (j + 1) +
                (key === "h" ? " 层" : " 列") +
                '<input type="number" min=".2" max="50" step=".01" data-field="' +
                key +
                j +
                '" value="' +
                (v - values[j]).toFixed(2) +
                '"></label>',
            )
            .join("");
        })
        .join("") +
      "</details>";
  }
  if (o)
    html =
      "<fieldset " + (o.locked ? "disabled" : "") + ">" + html + "</fieldset>";
  if (o && !o.t)
    html +=
      btn("array", "grid-2x2", "生成货架阵列", "wide") +
      btn("storeRack", "save", "保存为货架模板", "wide");
  if (group.length > 1) {
    const n = units(group).length;
    html =
      "<h3>已选 " +
      group.length +
      ' 个组件</h3><p>Ctrl 点击增减选择 · 拖动整体移动</p><div class="row">' +
      btn("bundle", "", "组合", "primary", n < 2) +
      btn("unbundle", "", "解组", "", !group.some((v) => v.bundle)) +
      "</div>";
    if (canBuild()) html += btn("assemble", "", "组装为货架", "wide");
    if (n > 1)
      html +=
        '<h4>对齐与分布</h4><p>以最后选中的组件或组合为基准</p><div class="align9">' +
        ["左对齐", "X 居中", "右对齐", "后对齐", "Z 居中", "前对齐"]
          .map((label, i) =>
            btn("align" + (i < 3 ? "x" : "z") + ((i % 3) - 1), "", label),
          )
          .join("") +
        "</div>" +
        btn("alignxgap", "", "水平等净距", "wide", n < 3) +
        btn("alignzgap", "", "纵向等净距", "wide", n < 3);
    else html += "<p>已组合 · R 整组旋转，解组后可编辑单件。</p>";
  }
  $("#right").innerHTML = html;
  if (managing) manager();
  createIcons({
    icons: {
      ...icons,
      Radio,
      QrCode,
      Move3d,
      ScanLine,
      Lock,
      LockOpen,
      Eye,
      EyeOff,
    },
  });
  for (const b of document.querySelectorAll(".tree button"))
    b.title = b.dataset.key.startsWith("lock")
      ? "锁定 / 解锁"
      : b.dataset.key.startsWith("hide")
        ? "隐藏 / 显示"
        : "Ctrl 点击多选";

  S.controls.mouseButtons.LEFT = mode === "pan" || view === "top" ? 2 : 0;
  $("#draft").innerHTML = names
    .slice(6)
    .map((v, i) =>
      btn("paint" + (i + 6), "", v, mode === "paint" + (i + 6) ? "on" : ""),
    )
    .join("");
  $("#draft").innerHTML += btn(
    "polygon",
    "",
    "多边形库区",
    mode === "polygon" ? "on" : "",
  );
  if (mode === "polygon")
    $("#draft").innerHTML +=
      btn("popVertex", "", "退一步", "", !vertices.length) +
      btn("closePoly", "", "完成", "primary", vertices.length < 3);
  canvas.classList.toggle(
    "drawing",
    mode.startsWith("paint") || mode === "polygon",
  );
  S.controls.enablePan = mode !== "polygon";
  if (mode === "polygon")
    $("output").textContent = "单击布点 · Enter 闭合 · Esc 取消";
  else if (mode === "axis")
    $("output").textContent = "拖动 X / Y / Z 手柄 · Esc 退出";
  else if (mode.startsWith("paint"))
    $("output").textContent =
      "拖动绘制" + names[+mode.slice(5)] + " · Esc 退出";
  else if (!managing && view === "top")
    $("output").textContent = "俯视编辑 · 空白处拖动平移";
}
let timer;
function tip(s) {
  clearTimeout(timer);
  $("output").textContent = s;
  timer = setTimeout(() => {
    $("output").textContent = managing
      ? "点击货位查看详情"
      : "Ctrl 点击多选 · 滚轮缩放";
  }, 2300);
}
function commit(before, changed) {
  if (collision(objects, changed)) {
    let id;
    [objects, id] = JSON.parse(before);
    select(objects.filter((o) => group.some((v) => v.id === o.id)));
    if (!group.length) select(objects.filter((v) => v.id === id));
    draw();
    tip("位置重叠，已取消操作");
    return false;
  }
  record(before);
  draw();
  return true;
}
function insert(list, reframe = true, before = snapshot()) {
  if (objects.length + list.length > 500) return tip("场景最多 500 个组件");
  for (const members of units(list)) {
    const id = uid();
    for (const v of members)
      if (members.length > 1) v.bundle = id;
      else delete v.bundle;
  }
  let id = Math.max(3, ...objects.map((a) => a.id));
  for (const o of list) {
    o.cells.forEach((c) => {
      delete c.inventory;
      delete c.tag;
    });
    o.id = ++id;
    o.name =
      (o.kind != null || o.asset
        ? label10(o)
        : o.t >= 6
          ? names[o.t]
          : "ABCDEFGHJKLM"[o.t]) + String(id).padStart(2, "0");
    o.locked = o.hidden = false;
  }
  objects.push(...list);
  if (!commit(before, list)) return;
  select(list);
  mode = "select";
  draw();
  if (reframe) fit();
}
function add(o, p) {
  o.x = p ? snapTo(p.x) : 0;
  o.z = p ? snapTo(p.z) : behind(objects) + 1 + o.d / 2;
  insert([o]);
}
function canBuild() {
  return (
    group.every((v) => [1, 2].includes(v.t)) &&
    group.some((v) => v.t === 1) &&
    group.some((v) => v.t === 2 && !v.beam) &&
    group.some((v) => v.beam)
  );
}
function action(k, multi = false) {
  if (k === "operations") return openOperations();

  if (k === "twin") {
    if (pending) return tip("请先提交库存信息");
    return openTwin();
  }
  if (k === "tags" && managing) {
    if (pending) return tip("请先提交库存信息");
    return tagPanel();
  }
  if (k === "excel" && pending) return tip("请先提交库存信息");
  if (pending && !["plus", "minus", "fit", "help", "qr"].includes(k)) {
    if (["save", "export"].includes(k)) $("#inventory").requestSubmit();
    else if (confirm("当前货位尚未更新，放弃修改？")) pending = false;
    if (pending) return;
  }
  let o = current,
    i = Number(k.match(/\d+$/)?.[0]),
    selected = o?.cells
      .filter((a) => picks.includes(a.i))
      .sort((a, b) => a.i - b.i);
  if (k === "excel") {
    if (managing && pending) return tip("请先提交库存信息");
    return $("#excelDialog").showModal();
  }
  if (k === "thermal" && managing) {
    hot = !hot;
    return draw();
  }
  if (k === "qr" && managing && selected?.length)
    return showQr(code(o, selected[0]));
  if (k === "export") return exportFile();
  if (k === "design" || k === "manage") {
    hot = false;
    managing = k === "manage";
    isolated = false;
    mode = "select";
    view = "iso";
    query = "";
    filter = -1;
    const first =
      entries(objects).find((v) => v.o === current) || entries(objects)[0];
    if (managing && first) {
      select([first.o]);
      picks = [first.c.i];
    } else select(objects.filter((v) => !v.hidden).slice(0, 1));
    draw();
    fit();
    return;
  }
  if (managing) {
    if (k.startsWith("filter")) {
      filter = filter === i ? -1 : i;
      return draw();
    }
    if (k.startsWith("go")) {
      const o = objects.find((v) => v.id === +k.slice(2).split("_")[0]);
      return locate(
        o,
        o.cells.find((v) => v.i === i),
      );
    }
    if (k === "focus") return locate(o, selected[0]);
    if (k === "overview") {
      isolated = false;
      view = "iso";
      draw();
      return fit();
    }
    if (k === "help")
      return alert(
        "点击状态筛选，再点一次清除。搜索编号或 SKU，回车定位。黄色表示当前选中。隐藏的货架也参与管理。",
      );
    if (!["save", "plus", "minus", "grid", "fit"].includes(k)) return;
  }
  if (k === "import") return $("#upload").click();
  if (
    ["remove", "merge", "split", "del"].includes(k) &&
    (k === "remove" && !picks.length
      ? group.flatMap((v) => v.cells)
      : selected || []
    ).some((c) => status(c) || c.tag)
  )
    return tip("请先清空货位并解绑电子标签");
  if (k === "undo") return restore(past, future);
  if (k === "redo") return restore(future, past);
  if (k === "save") {
    try {
      save(objects, movements);
    } catch (e) {
      return tip(e.message || "本地保存失败，请导出 JSON 备份");
    }
    dirty = false;
    draw();
    return tip("布局已保存到本机");
  }
  if (k === "help")
    return alert(
      "T 切换俯视编辑，R 旋转，V 选择，Ctrl+D 复制，Ctrl+S 保存，Ctrl+Y 重做。右键打开组件菜单。Ctrl 点击可多选，框选以组件中心为准。组合 Ctrl+G，解组 Ctrl+Shift+G。Alt 拖动暂停智能吸附。按住左键移动，重叠会回退。点击或拖入组件添加到场景。选择模式下拖动组件，拖动空白处旋转视角，右键平移。货位模式下连续点击多选，点击右侧空位 ＋ 恢复。Delete 删除，Ctrl + Z 撤销。",
    );
  if (k === "fit") return fit();
  if (k === "plus" || k === "minus")
    return S.zoom(k === "plus" ? 1.2 : 1 / 1.2);
  if (k.startsWith("lock") || k.startsWith("hide")) {
    const target = objects.find((v) => v.id === i),
      key = k.startsWith("lock") ? "locked" : "hidden";
    record();
    const members = objects.filter(
      (v) => v === target || (target.bundle && v.bundle === target.bundle),
    );
    const flag = !target[key];
    for (const v of members) v[key] = flag;
    if (target.hidden) select(group.filter((v) => !members.includes(v)));
    draw();
    return;
  }
  if (k === "popVertex") {
    vertices.pop();
    draw();
    return;
  }
  if (k === "closePoly") {
    const area = polygon(vertices);
    if (!area) return tip("请检查交叉边、重复顶点或尺寸（0.1–50 m）");
    return insert([Object.assign(make(11, 4), area)], false);
  }
  if (k === "polygon") vertices = [];
  if (k === "axis") {
    mode = mode === "axis" ? "select" : "axis";
    picks = [];
    if (mode === "axis") {
      view = "iso";
      fit();
    }
    return draw();
  }
  if (k.startsWith("paint") || k === "polygon") {
    const align = view !== "top";
    view = "top";
    mode = k;
    select([]);
    draw();
    if (align) fit();
    return;
  }
  if (k === "walk10") return walk(current);
  if (k === "import10") return $("#model10").click();
  if (k === "templates") return showLibrary();
  if (k === "storeRack") {
    const title = prompt("模板名称（仅保存货架结构和朝向）", o.name)?.trim();
    if (!title) return;
    const list = templates();
    if (title.length > 32 || list.some((t) => t.title === title))
      return tip("名称重复或超过 32 字");
    list.push({ title, rack: cleanRack(o) });
    try {
      localStorage.setItem(libraryKey, JSON.stringify(list));
    } catch {
      return tip("模板存储空间不足");
    }
    return showLibrary();
  }
  if (k.startsWith("reuse") || k.startsWith("forget")) {
    const list = templates();
    if (k.startsWith("forget")) {
      if (confirm("删除此模板？")) {
        list.splice(i, 1);
        localStorage.setItem(libraryKey, JSON.stringify(list));
        showLibrary();
      }
      return;
    }
    $("#rackLibrary").close();
    return insert(array(list[i].rack, 1, 1, 1, objects));
  }
  if (k === "assemble" && canBuild()) {
    if (group.some((v) => v.locked)) return tip("请先解锁组件");
    const boards = group.filter((v) => v.t === 2 && !v.beam),
      posts = group.filter((v) => v.t === 1),
      beams = group.filter((v) => v.beam);
    const form = $("#assemble9 form");
    const values = {
      r: Math.min(10, boards.length),
      c: Math.min(10, Math.max(1, posts.length - 1)),
      h: Math.max(...posts.map((v) => v.h)),
      w: Math.max(...beams.map((v) => v.w), ...boards.map((v) => v.w)),
      d: Math.max(...boards.map((v) => v.d)),
    };
    for (const key in values) form.elements[key].value = values[key];
    return $("#assemble9").showModal();
  }
  if (k === "array") return $("dialog").showModal();
  if (k.startsWith("add")) return add(make(i, 4));
  if (k === "grid") S.grid.visible = !S.grid.visible;
  else if (["select", "cell", "pan", "marquee"].includes(k)) {
    mode = k;
    if (mode === "cell") select(o ? [o] : []);
    else select(group);
    picks = [];
  } else if (k.startsWith("obj")) {
    choose(
      objects.find((v) => v.id === i),
      multi,
    );
  } else if (k.startsWith("pick")) {
    mode = "cell";
    if (group.length > 1) select([o]);
    picks = picks.includes(i) ? picks.filter((a) => a !== i) : [...picks, i];
  } else {
    if (!o) return;
    if (group.some((v) => v.locked)) return tip("请先解锁选中的组件");
    const merged = k === "merge" ? rectangle(o.c, selected) : null;
    if (k === "merge" && !merged) return tip("请选满一个连续矩形");
    if (
      k === "remove" &&
      !picks.length &&
      !confirm("删除选中的 " + group.length + " 个组件？")
    )
      return;
    const before = snapshot();
    if (k === "copy") {
      const offset =
        behind(objects) + behind(group.map((v) => ({ ...v, z: -v.z }))) + 1;
      return insert(
        structuredClone(group).map((v) => ({ ...v, z: v.z + offset })),
      );
    }
    if ((k === "bundle" || k === "unbundle") && mode !== "cell") {
      if (group.length < 2) return;
      const id = uid();
      for (const v of group)
        if (k === "bundle") v.bundle = id;
        else delete v.bundle;
      record(before);
      return draw();
    }
    if (k.startsWith("align")) {
      if (!arrange(group, k.slice(5))) return tip("间距不足，请先拉开两端组件");
      return commit(before, group);
    }
    if (k === "turn") {
      rotate(group);
      return commit(before, group);
    }
    record(before);
    if (k === "stock") o.stock = !o.stock;
    if (k.startsWith("fill")) o.cells.push({ i, n: 1 });
    if (k === "remove" && !picks.length) {
      objects = objects.filter((v) => !group.includes(v));
      select(objects.filter((v) => !v.hidden).slice(0, 1));
    } else if (["merge", "split", "remove", "del"].includes(k)) {
      o.cells = o.cells.filter((a) => !selected.includes(a));
      if (merged) o.cells.push(merged);
      if (k === "split")
        for (const a of selected)
          for (const i of slots(a, o.c)) o.cells.push({ i, n: 1 });

      picks = [];
    }
  }
  draw();
}
document.onclick = (e) => {
  let k = e.target.closest("button")?.dataset.key;
  if (k) action(k, e.ctrlKey || e.metaKey);
};
document.onchange = (e) => {
  const a = e.target,
    k = a.dataset.field,
    o = current;
  if (a.id === "view") {
    view = a.value;
    if (mode.startsWith("paint") || mode === "polygon") mode = "select";
    draw();
    fit();
    return;
  }
  if (a.id === "snap") {
    snap = +a.value;
    return;
  }
  if (!k || o.locked) return;
  if (!a.value.trim() || !a.validity.valid) return draw();
  const before = snapshot(),
    original = structuredClone(o),
    expanded = $("#right details")?.open;
  if (k === "r" || k === "c") {
    if (
      o.cells.some(
        (c) =>
          (status(c) || c.tag) &&
          (k === "c"
            ? (c.i % o.c) + c.n
            : Math.floor(c.i / o.c) + (c.rows || 1)) > +a.value,
      )
    ) {
      draw();
      return tip("缩减范围含库存或电子标签");
    }
    resize(o, k, +a.value);
    picks = [];
  } else if (k.length === 2) {
    const key = k[0],
      values = axis(o, key),
      parts = values.slice(1).map((v, j) => v - values[j]);
    parts[+k[1]] = +a.value;
    o[key + "Parts"] = parts;
    o[key] = +parts.reduce((a, b) => a + b).toFixed(4);
  } else o[k] = k === "name" || k === "color" ? a.value.trim() : +a.value;
  if (
    !o.t &&
    ["w", "h"].some((key) => {
      const v = axis(o, key);
      return v.slice(1).some((x, j) => x - v[j] < 0.19999 || o[key] > 50);
    })
  ) {
    delete o.wParts;
    delete o.hParts;
    Object.assign(o, original);
    draw();
    return tip("每层、每列至少 0.2 m，总尺寸不超过 50 m");
  }
  commit(before, [o]);
  if (expanded && $("#right details")) $("#right details").open = true;
};
document.onkeydown = (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (mode === "polygon" && ["Enter", "Backspace"].includes(e.key)) {
    e.preventDefault();
    action(e.key === "Enter" ? "closePoly" : "popVertex");
    return;
  }
  if (e.key === "Escape") {
    $("#context").hidden = true;
    if (!drag && !managing) action("select");
    return;
  }
  if (
    e.target.matches("input,select,textarea") ||
    document.querySelector("dialog[open]") ||
    drag
  )
    return;
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    const op = {
      s: "save",
      g: e.shiftKey ? "unbundle" : "bundle",
      d: "copy",
      z: e.shiftKey ? "redo" : "undo",
      y: "redo",
    }[key];
    if (op) {
      e.preventDefault();
      action(op);
    }
    return;
  }
  if (!managing && key === "r") action("turn");
  if (!managing && key === "v") action("select");
  if (!managing && key === "t") {
    view = view === "top" ? "iso" : "top";
    mode = "select";
    draw();
    fit();
  }

  if (e.key === "Delete") action("remove");
  if (e.ctrlKey && e.key === "z") action("undo");
};
const canvas = $("canvas"),
  frame = document.createElement("div");
frame.id = "frame";
document.body.append(frame);
let drag;
const menu = $("#context");
document.addEventListener("pointerdown", (e) => {
  if (!menu.contains(e.target)) menu.hidden = true;
});
menu.onclick = () => (menu.hidden = true);
canvas.oncontextmenu = (e) => {
  e.preventDefault();
  if (managing || drag) return;
  S.point(e);
  const o = S.hit()?.parent.userData.o;
  if (!o) return;
  if (!group.includes(o)) select([o]);
  mode = "select";
  picks = [];
  draw();
  menu.innerHTML =
    btn("copy", "", "复制　Ctrl+D") +
    btn("turn", "", "旋转　R") +
    btn("lock" + o.id, "", o.locked ? "解锁" : "锁定") +
    btn("hide" + o.id, "", "隐藏") +
    btn("remove", "", "删除　Del", "danger");
  menu.hidden = false;
  menu.style.left = Math.min(e.clientX, innerWidth - 160) + "px";
  menu.style.top = Math.min(e.clientY, innerHeight - 230) + "px";
};

canvas.addEventListener(
  "pointerdown",
  (e) => {
    if (e.button || mode === "pan" || drag) return;
    const p = S.point(e),
      m = S.hit(),
      multi = e.ctrlKey || e.metaKey;
    if (managing) {
      const rack = m?.parent.userData.o,
        cell = rack && !rack.t && rack.cells.find((v) => v.i === m.userData.id);
      if (cell && pending && !confirm("当前货位尚未更新，放弃修改？")) return;
      if (cell) {
        pending = false;
        locate(rack, cell, false);
      }
      return;
    }
    if (mode === "polygon" && p) {
      e.stopImmediatePropagation();
      const next = [snapTo(p.x), snapTo(p.z)];
      if (
        vertices.length > 2 &&
        Math.hypot(
          ...S.project(...vertices[0]).map((v, i) => v - S.project(...next)[i]),
        ) < 10
      )
        return action("closePoly");
      if (vertices.length >= 128) return tip("最多 128 个顶点");
      if (vertices.some((v) => v[0] === next[0] && v[1] === next[1])) return;
      vertices.push(next);
      draw();
      return;
    }
    if (mode.startsWith("paint") && p)
      drag = {
        paint: +mode.slice(5),
        start: { x: snapTo(p.x), z: snapTo(p.z) },
      };
    else if (mode === "marquee") drag = { x: e.clientX, y: e.clientY, multi };
    else {
      if (!m) return;
      const o = m.parent.userData.o;
      if (multi && mode === "select") {
        choose(o, true);
        draw();
        return;
      }
      if ((mode === "cell" && current !== o) || !group.includes(o)) select([o]);
      if (mode === "cell" && !o.t && !o.locked && m.userData.id != null)
        return action("pick" + m.userData.id);
      draw();
      if (mode !== "select" || !p || group.some((v) => v.locked)) return;
      drag = {
        p,
        o,
        before: snapshot(),
        box: envelope(group),
        starts: group.map((v) => [v, v.x, v.z]),
      };
    }
    S.controls.enabled = false;
    canvas.setPointerCapture(e.pointerId);
  },
  true,
);
canvas.onpointermove = (e) => {
  if (mode === "polygon") {
    const p = S.point(e);
    if (p) outline([snapTo(p.x), snapTo(p.z)]);
    return;
  }

  if (!drag) return;
  if (drag.paint) {
    const q = S.point(e);
    if (!q) return;
    const item = (drag.item = shape(make(drag.paint, 4), drag.start, {
      x: snapTo(q.x),
      z: snapTo(q.z),
    }));
    const a = S.project(drag.start.x, drag.start.z),
      b = S.project(snapTo(q.x), snapTo(q.z));
    $("#measure").innerHTML =
      (item.t < 9
        ? '<line stroke="#3264c4" stroke-width="7" x1="' +
          a[0] +
          '" y1="' +
          a[1] +
          '" x2="' +
          b[0] +
          '" y2="' +
          b[1] +
          '"/>'
        : '<rect stroke="#3264c4" fill="#3264c433" x="' +
          Math.min(a[0], b[0]) +
          '" y="' +
          Math.min(a[1], b[1]) +
          '" width="' +
          Math.abs(a[0] - b[0]) +
          '" height="' +
          Math.abs(a[1] - b[1]) +
          '"/>') + dimensions(item, [], S.project);
    return;
  }
  if (!drag.p) {
    const left = Math.min(drag.x, e.clientX),
      top = Math.min(drag.y, e.clientY),
      width = Math.abs(drag.x - e.clientX),
      height = Math.abs(drag.y - e.clientY);
    drag.rect = [left, top, left + width, top + height];
    frame.style.cssText =
      "display:block;left:" +
      left +
      "px;top:" +
      top +
      "px;width:" +
      width +
      "px;height:" +
      height +
      "px";
    return;
  }
  const q = S.point(e);
  if (!q) return;
  const [, x, z] = drag.starts.find(([v]) => v === drag.o);
  let dx = snapTo(x + q.x - drag.p.x) - x,
    dz = snapTo(z + q.z - drag.p.z) - z;
  let guides = "";
  const others = objects.filter((o) => !group.includes(o));
  if (snap && !e.altKey && drag.o.t < 9) {
    const box = { ...drag.box, x: drag.box.x + dx, z: drag.box.z + dz };
    guides = magnet(box, others, S.project);
    dx = box.x - drag.box.x;
    dz = box.z - drag.box.z;
  }
  for (const [v, a, b] of drag.starts) {
    v.x = +(a + dx).toFixed(9);
    v.z = +(b + dz).toFixed(9);
    S.root.children
      .find((g) => g.userData.o === v)
      ?.position.set(v.x, v.y || 0, v.z);
  }
  $("#measure").innerHTML =
    guides +
    dimensions(group.length > 1 ? envelope(group) : drag.o, others, S.project);
  canvas.classList.toggle("invalid", collision(objects, group));
  S.render();
};
canvas.onlostpointercapture = canvas.onpointerup = () => {
  if (!drag) return;
  const d = drag;
  drag = null;
  S.controls.enabled = true;
  canvas.classList.remove("invalid");
  $("#measure").innerHTML = "";
  if (d.paint) {
    const o = d.item;
    if (!o || Math.min(o.w, o.d) < 0.1 || Math.max(o.w, o.d) > 50)
      return tip("绘制尺寸需在 0.1 至 50 m 之间");
    return insert([o], false);
  }
  if (!d.p) {
    frame.style.display = "none";
    select([
      ...new Set([
        ...(d.multi ? group : []),
        ...(d.rect ? S.inside(...d.rect) : []),
      ]),
    ]);
    mode = "select";
    draw();
  } else if (snapshot() !== d.before) commit(d.before, group);
  else S.render();
};
$("form").onsubmit = (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  $("dialog").close();
  insert(
    array(
      current,
      +data.get("rows"),
      +data.get("cols"),
      +data.get("gap"),
      objects,
      +data.get("columnGap"),
    ),
  );
};
$("#assemble9 form").onsubmit = (e) => {
  e.preventDefault();
  const o = make(0, 4);
  for (const [key, value] of new FormData(e.target)) o[key] = +value;
  if (o.w / o.c < 0.2 || o.h / o.r < 0.2) return alert("每层和每列至少 0.2 m");
  o.cells = Array.from({ length: o.r * o.c }, (_, i) => ({ i, n: 1 }));
  const before = snapshot();
  objects = objects.filter((v) => !group.includes(v));
  o.z = behind(objects) + 1 + o.d / 2;
  $("#assemble9").close();
  insert([o], true, before);
};

$("section").ondragstart = (e) =>
  e.dataTransfer.setData(
    "component",
    e.target.closest("button").dataset.key.slice(3),
  );
$("#equipment10").ondragstart = $("section").ondragstart;
canvas.ondragover = (e) => e.preventDefault();
canvas.ondrop = (e) => {
  if (managing) return;
  e.preventDefault();
  let t = e.dataTransfer.getData("component");
  if (/^([0-5]|1[2-9]|20)$/.test(t)) {
    add(make(+t, 4), S.point(e));
  }
};
function locate(o, c, focus = true) {
  select([o]);
  picks = [c.i];
  if (focus) isolated = true;
  draw();
  if (focus) {
    view = "front";
    $("#view").value = view;
    S.face(o);
  }
}
function warehouseJobs() {
  return active().jobs || [];
}
function manager() {
  const all = entries(objects);
  const active = all.find((v) => v.o === current && v.c.i === picks[0]);
  $("nav").innerHTML =
    btn("overview", "scan", "全仓视图", !isolated ? "on" : "") +
    btn("focus", "grid-2x2", "货架视图", isolated ? "on" : "", !active) +
    btn("thermal", "grid-3x3", "库存热力图", hot ? "on" : "");
  $("output").textContent = "点击货位查看详情";
  if (hot)
    $("output").innerHTML =
      '<span class="scale">库存件数　0 <b style="background:linear-gradient(90deg,' +
      S.palette.join(",") +
      ')"></b> ' +
      maximum +
      "</span>";
  overview.value = { all, active, filter, query };
  if (!active) {
    $("#right").innerHTML =
      "<h3>货位详情</h3><p>点击场景货位或左侧搜索结果。</p>";
    return;
  }
  const { o, c } = active;
  $("#right").innerHTML = details(o, c, esc);
  $("#right h3").insertAdjacentHTML(
    "beforeend",
    btn("qr", "qr-code", "二维码"),
  );

  $("#right").insertAdjacentHTML(
    "beforeend",
    '<h4>出入库</h4><label>操作数量<input id="amount" type="number" min="1" step="1" max="999999999" value="1"></label><label>备注<input id="note" maxlength="80" placeholder="单号或说明"></label><div class="row"><button id="inbound">入库</button><button id="outbound">出库</button></div><p>首次入库请先选择已占用并填写货物信息。操作数量为本次增减量。</p>',
  );
  $("#right .badge").insertAdjacentHTML(
    "afterend",
    btn(
      "tags",
      "radio",
      c.tag
        ? c.tag.id + " · " + (c.tag.lit ? "亮灯中" : "已绑定")
        : "电子标签 · 绑定",
      "wide tagBtn",
    ),
  );
  if (reserved(warehouseJobs()).has(active.id)) {
    for (const field of document.querySelectorAll(
      "#inventory input,#inventory select,#inventory button,#amount,#note,#inbound,#outbound,.tagBtn",
    ))
      field.disabled = true;
    $("#right .badge").insertAdjacentHTML(
      "afterend",
      btn("operations", "", "作业中 · 前往任务", "wide"),
    );
    return;
  }
  const f = $("#inventory"),
    fields = f.elements;
  const update = () => {
    const s = +fields.state.value;
    $("#goods").hidden = ![1, 2].includes(s);
    fields.qty.parentElement.hidden = fields.qty.disabled = s !== 1;
  };
  fields.state.onchange = update;
  update();
  f.oninput = () => {
    pending = true;
    $("#inventory button").textContent = "更新货位 · 待提交";
  };
  function log(before, after, note) {
    const add = (v, delta, balance) => {
      if (delta)
        movements.push({
          at: Date.now(),
          code: code(o, c),
          name: v.name,
          sku: v.sku,
          delta,
          after: balance,
          note,
        });
    };
    if (before?.qty && after?.qty && before.sku !== after.sku) {
      add(before, -before.qty, 0);
      add(after, after.qty, after.qty);
    } else
      add(
        after?.qty ? after : before,
        (after?.qty || 0) - (before?.qty || 0),
        after?.qty || 0,
      );
  }
  function transact(sign) {
    const amount = $("#amount").valueAsNumber;
    if (!Number.isInteger(amount) || amount <= 0) return tip("请输入正整数");
    if (status(c) >= 3) return tip("锁定或禁用货位不可操作");
    const before = c.inventory,
      qty = (before?.qty || 0) + sign * amount;
    if (qty < 0 || qty > 999999999)
      return tip(qty < 0 ? "库存不足" : "超出数量上限");
    if (before?.qty && pending) return tip("请先提交库存信息修改");
    const item = {
      state: 1,
      sku: fields.sku.value.trim(),
      name: fields.name.value.trim(),
      qty,
    };
    if (!before?.qty && !item.sku && !item.name)
      return tip("请先填写货物名称或 SKU");
    record();
    if (qty) c.inventory = item;
    else delete c.inventory;
    log(
      before,
      c.inventory,
      $("#note").value.trim() || (sign > 0 ? "入库" : "出库"),
    );
    pending = false;
    draw();
    tip("操作成功，结余 " + qty);
  }
  $("#inbound").onclick = () => transact(1);
  $("#outbound").onclick = () => transact(-1);
  f.onsubmit = (e) => {
    e.preventDefault();
    const state = +fields.state.value;
    if (
      status(c) === 1 &&
      state !== 1 &&
      !confirm("切换状态将清除库存数量，是否继续？")
    )
      return;
    record();
    pending = false;
    const previous = c.inventory;
    if (state)
      c.inventory = {
        state,
        name: state <= 2 ? fields.name.value.trim() : "",
        sku: state <= 2 ? fields.sku.value.trim() : "",
        qty: state === 1 ? +fields.qty.value : 0,
      };
    else delete c.inventory;
    log(previous, c.inventory, "库存调整");
    draw();
    tip("货位已更新");
  };
}
function exportFile() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 3, objects }, null, 2)], {
      type: "application/json",
    }),
  );
  a.download = active().name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$("#upload").onchange = async (e) => {
  const file = e.target.files[0],
    source = active().id;
  e.target.value = "";
  if (!file || managing) return;
  try {
    const list = readLayout(await file.text());
    if (active().id !== source) return;
    if (
      managing ||
      !confirm(
        "用导入的 " + list.length + " 个组件及库存替换当前场景？可撤销。",
      )
    )
      return;
    record();
    objects = list;
    select(list.filter((v) => !v.hidden).slice(0, 1));
    draw();
    fit();
    tip("已导入，请保存布局");
  } catch {
    tip("导入失败，请检查 JSON 格式与货位数据");
  }
};

window.addEventListener("beforeunload", (e) => {
  if (dirty || pending) {
    e.preventDefault();
    e.returnValue = true;
  }
});
function load(parts) {
  movements = structuredClone(active().movements || []);
  objects = parts;
  dirty = pending = isolated = managing = false;
  query = "";
  filter = -1;
  mode = "select";
  view = "iso";
  past = [];
  future = [];
  select(parts.filter((v) => !v.hidden).slice(0, 1));
  draw();
  fit();
}
createApp(Exchange, {
  parts: () => objects,
  apply: (list) => {
    record();
    objects = list;
    select(objects.filter((o) => !o.hidden).slice(0, 1));
    mode = "select";
    isolated = false;
    query = "";
    filter = -1;
    if (managing) {
      const first = entries(objects)[0];
      if (first) {
        select([first.o]);
        picks = [first.c.i];
      }
    }
    view = "iso";
    draw();
    fit();
    tip("Excel 已应用，请保存");
  },
}).mount("#exchange");
createApp(Overview, {
  overview,
  search: (value) => (query = value),
  choose: action,
}).mount("#manager");
function restoreVersion(v) {
  if (!confirm("恢复此版本的布局与库存？当前编辑可用撤销找回。")) return false;
  record();
  objects = structuredClone(v.objects);
  select(objects.filter((v) => !v.hidden).slice(0, 1));
  mode = "select";
  draw();
  fit();
  return true;
}
createApp(App, {
  load,
  restoreVersion,
  ledger: () => movements,
  unsaved: () => dirty || pending,
}).mount("header");
async function showQr(value) {
  try {
    const { default: QR } = await import("qrcode");
    const url = await QR.toDataURL(value, { width: 520, margin: 4 });
    const modal = $("#qrDialog");
    modal.querySelector("img").src = url;
    modal.querySelector("strong").textContent = value;
    const link = modal.querySelector("a");
    link.href = url;
    link.download = value + ".png";
    modal.showModal();
  } catch {
    tip("二维码生成失败");
  }
}
function outline(cursor) {
  const points = vertices.map((v) => S.project(...v));
  if (cursor) points.push(S.project(...cursor));
  $("#measure").innerHTML =
    '<polyline stroke="#2266ee" stroke-width="2" fill="#3e83fa2b" points="' +
    points.map((v) => v.join(",")).join(" ") +
    '"/>' +
    points
      .map(
        ([x, y], i) =>
          '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="' +
          (i ? 4 : 7) +
          '" fill="#2266ee" stroke="white" stroke-width="2"/>',
      )
      .join("");
}
const axes = $("#axes");
axes.onpointerdown = (e) => {
  const g = e.target.closest("[data-axis]");
  if (!g || e.button || drag) return;
  const { axis, dx, dy } = g.dataset;
  drag = {
    axis,
    dx: +dx,
    dy: +dy,
    x: e.clientX,
    y: e.clientY,
    initial: current[axis] || 0,
    o: current,
    before: snapshot(),
  };
  axes.setPointerCapture(e.pointerId);
};
axes.onpointermove = (e) => {
  if (!drag?.axis) return;
  const { axis, dx, dy, x, y, initial, o } = drag;
  const value = snapTo(
    initial +
      ((e.clientX - x) * dx + (e.clientY - y) * dy) / (dx * dx + dy * dy),
  );
  o[axis] =
    axis === "y"
      ? Math.max(0, Math.min(50, value))
      : Math.max(-500, Math.min(500, value));
  canvas.classList.toggle("invalid", collision(objects, [o]));
  $("output").textContent = axis.toUpperCase() + " = " + o[axis] + " m";
  scene();
};
axes.onpointerup = axes.onlostpointercapture = () => {
  if (!drag?.axis) return;
  const { before, o } = drag;
  drag = null;
  canvas.classList.remove("invalid");
  if (before !== snapshot()) commit(before, [o]);
  else draw();
};
S.onRender(() => {
  axes.innerHTML =
    mode === "axis" &&
    current &&
    !current.t &&
    !current.hidden &&
    !current.locked &&
    group.length === 1
      ? handles(current)
      : "";
  if (mode === "polygon") outline();

  const layer = $("#plan");
  if (view !== "top" || managing) {
    layer.replaceChildren();
    return;
  }
  let svg = "";
  for (const o of objects) {
    if (o.t === 11 && o.outline && !o.hidden) {
      const [x, z] = o.outline[0],
        t = (o.angle * Math.PI) / 180;
      const [sx, sy] = S.project(
        o.x + o.w * x * Math.cos(t) + o.d * z * Math.sin(t),
        o.z - o.w * x * Math.sin(t) + o.d * z * Math.cos(t),
      );
      svg +=
        '<g transform="translate(' +
        sx +
        " " +
        sy +
        ')"><rect x="-3" y="-23" width="66" height="22" rx="4" fill="#244876"/><text fill="#fff" x="30" y="-8" font-size="12" text-anchor="middle">' +
        zoneId(o) +
        "</text></g>";
    }
    if (o.hidden || (o.t !== 0 && o.t !== 10)) continue;
    const [x, y] = S.project(o.x, o.z);
    const width = Math.abs(S.project(o.x + o.w, o.z)[0] - x);
    if (width < 62) continue;
    const label = esc(o.name.slice(0, 10)),
      w = Math.min(156, Math.max(54, o.name.slice(0, 10).length * 14 + 16));
    svg +=
      '<g transform="translate(' +
      x +
      " " +
      y +
      ')"><rect x="' +
      -w / 2 +
      '" y="-12" width="' +
      w +
      '" height="24" fill="' +
      (o === current ? "#245def" : "#ffffff") +
      '" rx="5"/><text font-size="13" text-anchor="middle" y="5" fill="' +
      (o === current ? "white" : "#1b3859") +
      '">' +
      label +
      "</text></g>";
  }
  if (
    !drag &&
    current &&
    !current.outline &&
    !current.hidden &&
    group.length === 1 &&
    mode === "select"
  )
    svg += dimensions(
      current,
      objects.filter((v) => v !== current),
      S.project,
    );
  layer.innerHTML = svg;
});
S.init();
draw();

function tagPanel() {
  const modal = $("#tagPanel"),
    o = current,
    c = o?.cells.find((v) => v.i === picks[0]);
  if (!c) return;
  const used = new Set(entries(objects).map((v) => v.c.tag?.id));
  const msg = $("#tagPanel [role=alert]");
  function next(cell) {
    const prefix = "ESL-" + o.id + "-" + (cell.i + 1);
    let value = prefix,
      n = 1;
    while (used.has(value)) value = prefix + "-" + n++;
    used.add(value);
    return value;
  }
  function refresh(text) {
    paintTag($("#tagPanel canvas").getContext("2d"), 0, 0, 720, 224, o, c);
    $("#device").value = c.tag?.id || "";
    $("#bind").textContent = c.tag ? "更换编号" : "绑定";
    $("#light").textContent = c.tag?.lit ? "熄灯" : "亮灯定位";
    $("#light").disabled = $("#unbind").disabled = !c.tag;
    $("#bindRack").disabled = o.cells.every((v) => v.tag);
    msg.textContent = text;
  }
  function update(text, focus = false) {
    if (focus) locate(o, c);
    else draw();
    refresh(text + "，请保存库存");
  }
  $("#bind").onclick = () => {
    const id = $("#device").value.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{1,32}$/.test(id))
      return (msg.textContent = "请输入有效设备编号");
    if (id === c.tag?.id) return (msg.textContent = "当前已绑定此编号");
    if (used.has(id)) return (msg.textContent = "此编号已绑定其他货位");
    record();
    used.delete(c.tag?.id);
    c.tag = { id, lit: false };
    used.add(id);
    update("绑定成功");
  };
  $("#light").onclick = () => {
    record();
    c.tag.lit = !c.tag.lit;
    update(c.tag.lit ? "已亮灯" : "已熄灯", c.tag.lit);
  };
  $("#unbind").onclick = () => {
    record();
    used.delete(c.tag.id);
    delete c.tag;
    update("已解绑");
  };
  $("#bindRack").onclick = () => {
    record();
    const busy = reserved(warehouseJobs());
    for (const cell of o.cells)
      if (!cell.tag && !busy.has(code(o, cell)))
        cell.tag = { id: next(cell), lit: false };
    update("整架绑定完成");
  };
  $("#dark").onclick = () => {
    record();
    const busy = reserved(warehouseJobs());
    for (const { c, id } of entries(objects))
      if (c.tag && !busy.has(id)) c.tag.lit = false;
    update("全仓已熄灯");
  };
  $("#closeTag").onclick = () => modal.close();
  refresh(
    c.tag ? "已绑定 · " + c.tag.id : "可绑定单个标签或为整架空缺标签自动编号",
  );
  modal.showModal();
}
let twinApp;
async function openTwin() {
  if (twinApp) return;
  const { default: Twin } = await import("./Twin.vue");
  if (twinApp) return;
  const selected =
    current && !current.t
      ? current.cells.find((c) => picks.includes(c.i)) || current.cells[0]
      : null;
  twinApp = createApp(Twin, {
    parts: structuredClone(objects),
    storeId: active().id,
    title: active().name,
    revision: active().revision,
    start: selected ? code(current, selected) : "",
    dirty,
    exit: () => {
      twinApp.unmount();
      twinApp = null;
    },
  });
  twinApp.mount("#twinRoot");
}

let operations;
async function openOperations() {
  if (operations || drag) return;
  if (pending) return tip("请先提交库存信息");
  if (dirty) {
    if (!confirm("作业提交会自动保存到本机。先保存当前布局和库存再进入？"))
      return;
    action("save");
    if (dirty) return;
  }
  const { default: Operations } = await import("./Operations.vue");
  if (operations || dirty || pending) return;
  const initial = structuredClone({
    objects,
    movements,
    jobs: active().jobs || [],
  });
  const selected =
    managing && current && !current.t
      ? current.cells.find((c) => picks.includes(c.i))
      : null;
  operations = createApp(Operations, {
    initial,
    title: active().name,
    id: active().id,
    start: selected ? code(current, selected) : "",
    commit(draft) {
      save(draft.objects, draft.movements, draft.jobs);
      const id = current?.id,
        previous = picks.slice();
      objects = structuredClone(draft.objects);
      movements = structuredClone(draft.movements);
      past = [];
      future = [];
      dirty = false;
      select(objects.filter((o) => o.id === id));
      picks = previous;
      draw();
    },
    exit(bin) {
      operations.unmount();
      operations = null;
      if (location.hash === "#pda")
        history.replaceState(null, "", location.pathname + location.search);
      if (bin) {
        const item = entries(objects).find((v) => v.id === bin);
        if (item) {
          managing = true;
          mode = "select";
          query = "";
          filter = -1;
          locate(item.o, item.c);
        }
      }
    },
  });
  operations.mount("#operationsRoot");
}
if (location.hash === "#pda") openOperations();
