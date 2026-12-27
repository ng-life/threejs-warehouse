<script setup>
import {
  ref,
  shallowRef,
  computed,
  onMounted,
  onBeforeUnmount,
  nextTick,
} from "vue";
import {
  Maximize,
  Minimize,
  X,
  Box,
  Footprints,
  Map,
  Play,
  Pause,
  RotateCcw,
  Radio,
  Truck,
} from "lucide-vue-next";
import { entries, readLayout, status, labels } from "./inventory";
import { paintTag } from "./tags";
import { createTwin } from "./twinScene";
const props = defineProps([
  "exit",
  "parts",
  "storeId",
  "revision",
  "title",
  "start",
  "dirty",
]);
const board = ref(),
  canvas = ref(),
  display = ref(),
  bins = shallowRef([]),
  target = shallowRef(),
  source = ref("当前编辑数据"),
  title = ref(props.title);
const now = ref(""),
  full = ref(false),
  walk = ref(false),
  playing = ref(false),
  pause = ref(false),
  phase = ref("等待调度"),
  percent = ref(0),
  distance = ref(null),
  query = ref(""),
  remote = ref(false);
let engine,
  clock,
  poll,
  revision = props.revision,
  epoch = 0;
const stats = computed(() => {
  const all = bins.value,
    occupied = all.filter((v) => status(v.c) === 1).length,
    usable = all.filter((v) => status(v.c) !== 4).length;
  return [
    ["货位总数", all.length],
    ["库存件数", all.reduce((n, v) => n + (v.c.inventory?.qty || 0), 0)],
    ["空闲货位", all.filter((v) => !status(v.c)).length],
    ["利用率", usable ? ((occupied * 100) / usable).toFixed(1) + "%" : "—"],
    ["电子标签", all.filter((v) => v.c.tag).length],
    ["亮灯中", all.filter((v) => v.c.tag?.lit).length],
  ];
});
const lit = computed(() => bins.value.filter((v) => v.c.tag?.lit));
function nextLit() {
  const i = lit.value.indexOf(target.value);
  query.value = "";
  pick(lit.value[(i + 1) % lit.value.length]);
}
const matches = computed(() =>
  bins.value.filter((v) =>
    [v.id, v.c.tag?.id, v.c.inventory?.sku, v.c.inventory?.name].some((s) =>
      s?.toLowerCase().includes(query.value.trim().toLowerCase()),
    ),
  ),
);
function pick(v) {
  if (!v) return;
  target.value = v;
  playing.value = pause.value = false;
  percent.value = 0;
  distance.value = engine.plan(v);
  phase.value = distance.value == null ? "未找到可通行路径" : "路线已规划";
  if (walk.value) engine.walk(true);
  paintTag(display.value.getContext("2d"), 0, 0, 720, 224, v.o, v.c);
}
function refresh(parts) {
  const id = target.value?.id || props.start;
  bins.value = entries(parts);
  engine?.destroy();
  engine = createTwin(
    canvas.value,
    parts,
    (rack, i) => {
      query.value = "";
      pick(bins.value.find((v) => v.o.id === rack && v.c.i === i));
    },
    (s, p, r) => {
      phase.value = s;
      percent.value = p;
      playing.value = r;
    },
  );
  target.value = null;
  distance.value = null;
  playing.value = pause.value = walk.value = false;
  percent.value = 0;
  phase.value = "暂无货位";
  const first =
    bins.value.find((v) => v.id === id) ||
    bins.value.find((v) => v.c.tag?.lit) ||
    bins.value[0];
  if (first) pick(first);
  else engine.plan(null);
}
function toggleWalk() {
  walk.value = !walk.value;
  engine.walk(walk.value);
  if (walk.value) canvas.value.focus();
}
function run() {
  if (!playing.value) {
    engine.play();
    playing.value = true;
    pause.value = false;
  } else {
    pause.value = !pause.value;
    engine.pause(pause.value);
  }
}
function storage(e) {
  if (remote.value || e.key !== "warehouse.workspace.v4" || !e.newValue) return;
  const w = JSON.parse(e.newValue).list.find((w) => w.id === props.storeId);
  if (w) {
    title.value = w.name;
    source.value = "本机最新保存";
    refresh(w.objects);
  }
}
async function fetchRemote() {
  if (!remote.value) return;
  const token = ++epoch;
  try {
    const res = await fetch("/api/warehouses/" + props.storeId, {
      cache: "no-store",
    });
    if (token !== epoch) return;
    if (!res.ok) {
      source.value =
        res.status === 404 ? "尚未上传 · 保留原画面" : "读取失败 · 保留原画面";
      return;
    }
    const result = await res.json();
    if (token !== epoch) return;
    if (result.revision !== revision) {
      refresh(readLayout(JSON.stringify(result.objects)));
      revision = result.revision;
      title.value = result.name;
    }
    source.value = "服务端 v" + revision + " · 每 5 秒刷新";
  } catch {
    if (token === epoch) source.value = "连接中断 · 保留原画面";
  }
}
function feed() {
  epoch++;
  revision = -1;
  if (remote.value) {
    source.value = "读取中…";
    fetchRemote();
  } else {
    source.value = "当前编辑数据";
    title.value = props.title;
    refresh(props.parts);
  }
}
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (!document.fullscreenEnabled)
    source.value = "浏览器不支持全屏，已铺满窗口";
  else
    document.documentElement
      .requestFullscreen()
      .catch(() => (source.value = "浏览器不支持全屏，已铺满窗口"));
}
function syncFull() {
  full.value = !!document.fullscreenElement;
}
function exit() {
  if (document.fullscreenElement) document.exitFullscreen();
  props.exit();
}
onMounted(async () => {
  board.value.showModal();
  await nextTick();
  refresh(props.parts);
  function update() {
    now.value = new Date().toLocaleTimeString("zh-CN", { hour12: false });
  }
  update();
  clock = setInterval(update, 1000);
  poll = setInterval(fetchRemote, 5000);
  document.addEventListener("fullscreenchange", syncFull);
  window.addEventListener("storage", storage);
});
onBeforeUnmount(() => {
  epoch++;
  clearInterval(clock);
  clearInterval(poll);
  engine?.destroy();
  window.removeEventListener("storage", storage);
  document.removeEventListener("fullscreenchange", syncFull);
  board.value.close();
});
</script>
<template>
  <dialog id="twin" ref="board" @cancel.prevent="exit">
    <div class="tHead">
      <Box /><strong>{{ title }} · 数字孪生</strong
      ><span class="source">{{ source }}</span
      ><time>{{ now }}</time>
      <label
        ><input
          type="checkbox"
          v-model="remote"
          @change="feed"
        />服务端数据</label
      >
      <button @click="fullscreen" title="全屏">
        <Minimize v-if="full" /><Maximize v-else />
      </button>
      <button id="exitTwin" @click="exit"><X />退出</button>
    </div>
    <div class="metrics">
      <div v-for="[k, v] in stats" :key="k">
        <small>{{ k }}</small><strong>{{ v }}</strong>
      </div>
    </div>
    <div class="tWorld">
      <canvas ref="canvas" tabindex="0"></canvas>
      <div class="perspective">
        <button
          :class="{ on: !walk }"
          @click="walk ? toggleWalk() : engine.home()"
        >
          <Map />全景</button
        ><button id="walk" :class="{ on: walk }" @click="toggleWalk">
          <Footprints />第一人称
        </button>
      </div>
      <span class="hint">{{
        walk
          ? "W / A / S / D 移动 · 拖动转向"
          : "点击货位规划路线 · 拖动旋转 · 滚轮缩放"
      }}</span>
    </div>
    <div class="tPanel">
      <h3>
        <Radio />电子标签<button
          v-if="lit.length"
          id="nextLit"
          @click="nextLit"
        >
          定位亮灯
        </button>
      </h3>
      <input
        id="tSearch"
        v-model="query"
        placeholder="货位、设备编号或 SKU"
        @keydown.enter="
          pick(matches[0]);
          $event.target.blur();
        "
      />
      <select
        id="destination"
        :value="target?.id"
        @change="
          pick(matches.find((v) => v.id === $event.target.value));
          $event.target.blur();
        "
      >
        <option v-if="!matches.length" disabled>没有匹配货位</option>
        <option v-for="v in matches.slice(0, 500)" :key="v.id" :value="v.id">
          {{ v.id }} · {{ labels[status(v.c)] }}
        </option>
      </select>
      <button
        v-if="query"
        class="wide"
        :disabled="!matches.length"
        @click="
          pick(matches[0]);
          query = '';
        "
      >
        定位首个结果（{{ matches.length }}）
      </button>
      <canvas ref="display" v-show="target" width="720" height="224"></canvas>
      <p v-if="target">
        {{ target.c.tag?.id || "虚拟预览 · 未绑定设备" }}　{{
          target.c.tag?.lit ? "亮灯中" : "熄灯"
        }}<br />{{ target.o.name }} · {{ labels[status(target.c)] }}
      </p>
      <h3><Truck />叉车搬运仿真</h3>
      <p>
        收货点 → {{ target?.id || "请选择货位" }}<br />单程距离　{{
          distance == null ? "—" : distance.toFixed(2) + " m"
        }}
      </p>
      <div class="routeStatus">
        {{ pause ? "已暂停" : phase }} <small>{{ percent }}%</small>
      </div>
      <progress :value="percent" max="100"></progress>
      <div class="row">
        <button
          class="primary"
          id="playRoute"
          :disabled="distance == null"
          @click="run"
        >
          <Pause v-if="playing && !pause" /><Play v-else />{{
            !playing ? "开始仿真" : pause ? "继续" : "暂停"
          }}
        </button>
        <button :disabled="!target" @click="pick(target)">
          <RotateCcw />重置
        </button>
      </div>
      <p>蓝线为模拟路径。演示不更改库存，也不下发设备指令。</p>
    </div>
  </dialog>
</template>
<style>
#twin {
  inset: 0;
  margin: 0;
  max-width: none;
  max-height: none;
  width: 100vw;
  height: 100dvh;
  border-radius: 0;
  padding: 0;
  background: #edf2f8;
  color: #1a2a43;
}
#twin[open] {
  display: grid;
  grid-template: 62px 90px minmax(0, 1fr) / minmax(0, 1fr) clamp(
      260px,
      23vw,
      344px
    );
}
.tHead,
.metrics,
.perspective,
.routeStatus {
  display: flex;
  align-items: center;
}
.tHead,
.metrics {
  grid-column: 1/-1;
}
.tHead {
  background: #102442;
  color: white;
  padding: 0 22px;
  gap: 14px;
}
.tHead > svg {
  width: 30px;
  height: 30px;
  color: #6cb4ff;
}
.tHead strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tHead time {
  margin-left: auto;
  font: 16px monospace;
}
.tHead label {
  color: white;
  white-space: nowrap;
}
.tHead input {
  accent-color: #438bff;
  width: auto;
}
.tHead button {
  background: #233c5f;
  color: white;
}
.tHead .source {
  font-size: 12px;
  color: #82e4cc;
}
.metrics {
  background: white;
  border-bottom: 1px solid #cfd9e5;
}
.metrics div {
  flex: 1;
  padding-left: 3vw;
  border-right: 1px solid #e6ecf4;
}
.metrics strong {
  display: block;
  font-size: 26px;
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}
.metrics div:nth-child(4) strong {
  color: #1764e8;
}
.tWorld {
  position: relative;
  min-height: 0;
  overflow: hidden;
}
.tWorld canvas {
  display: block;
  outline: none;
}
.perspective,
.hint {
  position: absolute;
  padding: 5px;
  border-radius: 9px;
  background: white;
  box-shadow: 0 2px 12px #193c5e1c;
}
.perspective {
  top: 16px;
  left: 16px;
}
.hint {
  bottom: 16px;
  left: 16px;
  padding: 9px 14px;
  font-size: 12px;
}
.tPanel {
  background: white;
  border-left: 1px solid #dbe4ec;
  padding: 0 20px;
  overflow: auto;
}
.tPanel input,
.tPanel select {
  width: 100%;
  margin-bottom: 10px;
}
.tPanel canvas {
  width: 100%;
  height: auto;
  border-radius: 7px;
}
.routeStatus {
  justify-content: space-between;
}
.tPanel progress {
  width: 100%;
  accent-color: #1e69ee;
  height: 10px;
  margin: 8px 0;
}
.tPanel p {
  font-size: 13px;
  overflow-wrap: anywhere;
}
#nextLit {
  margin-left: auto;
  background: #fff0ea;
  color: #ba3a19;
  padding: 6px 10px;
  font-size: 12px;
}
.tPanel h3 svg {
  color: #2866ef;
}
</style>
