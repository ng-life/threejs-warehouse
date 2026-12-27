<script setup lang="ts">
import { computed, onMounted, ref, reactive, shallowRef, nextTick } from "vue";
import {
  Boxes,
  ClipboardList,
  ScanLine,
  PackageCheck,
  Radio,
  X,
  MapPin,
} from "lucide-vue-next";
import {
  advance,
  createJob,
  next,
  reserved,
  resolve,
  scanStock,
  total,
  type Request,
  type Scan,
  type Work,
} from "./jobs";
import { entries, labels, status } from "./inventory";
import RouteMap from "./RouteMap.vue";
import DeviceList from "./DeviceList.vue";
const props = defineProps<{
  initial: Work;
  title: string;
  id: string;
  start: string;
  commit: (draft: Work) => void;
  exit: (bin?: string) => void;
}>();
const w = shallowRef(props.initial),
  dialog = ref<HTMLDialogElement>();
const tabs = [
  ["拣货任务", ClipboardList],
  ["扫码作业", ScanLine],
  ["库存盘点", PackageCheck],
  ["标签设备", Radio],
] as const;
const tab = ref(location.hash === "#pda" ? 1 : 0),
  creating = ref(false),
  chosen = ref(""),
  owner = ref(""),
  order = ref(""),
  bin = ref(""),
  qty = ref(1),
  lines = ref<Request[]>([]),
  scan = ref(""),
  actual = ref<number | string>(""),
  message = ref(""),
  error = ref(false);
const deviceInput = ref<HTMLInputElement>(),
  scanInput = ref<HTMLInputElement>();
const form = reactive<Scan>({
  mode: "入库",
  source: props.start,
  target: "",
  sku: "",
  name: "",
  note: "",
  qty: 1,
});
const slots = computed(() => entries(w.value.objects)),
  busy = computed(() => reserved(w.value.jobs));
const kind = computed(() => (tab.value === 2 ? "count" : "pick"));
const tasks = computed(() => w.value.jobs.filter((j) => j.kind === kind.value));
const job = computed(
  () =>
    tasks.value.find((j) => j.id === chosen.value) ||
    tasks.value.find((j) => j.state === "active") ||
    tasks.value[0],
);
const current = computed(() =>
  job.value?.state === "active"
    ? kind.value === "pick"
      ? next(job.value)
      : job.value.stops.find((v) => v.actual === undefined)
    : undefined,
);
const available = computed(() =>
  slots.value.filter(
    (v) =>
      !busy.value.has(v.id) &&
      (kind.value === "pick" ? status(v.c) === 1 : status(v.c) <= 1),
  ),
);
const source = computed(() => resolve(slots.value, form.source));
const states = { active: "进行中", done: "已完成", cancelled: "已取消" };
function notify(text: string, bad = false) {
  message.value = text;
  error.value = bad;
}
function change(fn: (draft: Work) => void, success: string) {
  try {
    const draft = structuredClone(w.value);
    fn(draft);
    props.commit(draft);
    w.value = draft;
    notify(success + " · 已保存到本机");
    return true;
  } catch (e) {
    notify(e instanceof Error ? e.message : "保存失败，未提交", true);
    return false;
  }
}
function reset() {
  scan.value = "";
  actual.value = "";
  message.value = "";
}
function goto(i: number) {
  tab.value = i;
  chosen.value = "";
  reset();
  creating.value = false;
  if (i === 1) nextTick(() => deviceInput.value?.focus());
}
function add() {
  const selected = resolve(slots.value, bin.value);
  if (!selected || !available.value.includes(selected))
    return notify("请选择可用货位", true);
  if (
    kind.value === "pick" &&
    (!order.value.trim() || !Number.isSafeInteger(qty.value) || qty.value < 1)
  )
    return notify("请填写订单号和正整数数量", true);
  if (
    lines.value.some(
      (l) =>
        l.bin === selected.id &&
        (kind.value === "count" ||
          l.order === order.value.trim().toUpperCase()),
    )
  )
    return notify("重复明细，请先移除原行", true);
  lines.value.push({
    order: order.value.trim().toUpperCase(),
    bin: selected.id,
    qty: qty.value,
  });
  bin.value = "";
  qty.value = 1;
  notify("");
}
function create() {
  if (
    change(
      (d) => createJob(d, kind.value, owner.value, lines.value),
      "已分配任务",
    )
  ) {
    chosen.value = w.value.jobs[0].id;
    creating.value = false;
    lines.value = [];
    order.value = "";
    bin.value = "";
    scan.value = "";
    actual.value = "";
  }
}
function command(key: Parameters<typeof advance>[2]) {
  const id = job.value?.id;
  if (!id) return;
  if (key === "cancel" && !confirm("取消剩余任务？已确认的扣库不回滚。"))
    return;
  if (key === "settle" && !confirm("按实盘数量调整库存并记录差异？")) return;
  let input = key === "button" ? current.value?.device : scan.value;
  if (key === "assign") {
    input = prompt("重新分配给", job.value.owner) || "";
    if (!input) return;
  }
  if (
    change(
      (d) =>
        advance(
          d,
          id,
          key,
          input,
          actual.value === "" ? undefined : Number(actual.value),
        ),
      "操作成功",
    )
  ) {
    scan.value = "";
    actual.value = "";
    nextTick(() => scanInput.value?.focus());
  }
}
function submitStock() {
  if (change((d) => scanStock(d, form), form.mode + "成功")) {
    form.source = "";
    form.target = "";
    form.name = "";
    form.sku = "";
    form.qty = 1;
    form.note = "";
    nextTick(() => deviceInput.value?.focus());
  }
}
function lamp(id: string) {
  change((d) => {
    const v = resolve(entries(d.objects), id)!;
    if (reserved(d.jobs).has(id)) throw Error("作业中的灯态由任务控制");
    v.c.tag!.lit = !v.c.tag!.lit;
  }, "灯态已更新");
}
onMounted(() => {
  dialog.value?.showModal();
  if (tab.value === 1) deviceInput.value?.focus();
});
</script>
<template>
  <dialog
    ref="dialog"
    id="operations"
    @cancel.prevent="props.exit()"
    @keydown.stop
  >
    <div class="opHead">
      <Boxes /><strong>作业中心</strong><span>{{ title }}</span
      ><small>提交后自动保存到本机</small
      ><button id="exitOps" @click="props.exit()"><X />退出</button>
    </div>
    <div class="opTabs">
      <button
        v-for="([name, icon], i) in tabs"
        :key="name"
        :class="{ on: i === tab }"
        @click="goto(i)"
      >
        <component :is="icon" />{{ name }}
      </button>
    </div>
    <div class="opBody">
      <div
        class="opMessage"
        role="status"
        v-if="message"
        :class="{ err: error }"
      >
        {{ message }}
      </div>
      <datalist id="allSlots">
        <option v-for="v in slots.slice(0, 300)" :key="v.id" :value="v.id">
          {{ v.c.inventory?.sku }} {{ v.c.tag?.id }}
        </option>
      </datalist>
      <template v-if="tab === 0 || tab === 2">
        <div class="opLayout">
          <div class="opCard tasks">
            <button
              id="newJob"
              class="primary"
              @click="
                creating = true;
                reset();
                lines = [];
                order = '';
                bin = '';
                qty = 1;
              "
            >
              ＋ 新建{{ tab === 0 ? "拣货" : "盘点" }}任务
            </button>
            <button
              class="task"
              v-for="j in tasks"
              :key="j.id"
              :class="{ on: !creating && job?.id === j.id }"
              @click="
                chosen = j.id;
                creating = false;
                reset();
              "
            >
              <b>{{ j.id }} · {{ j.owner }}</b
              ><small>{{ states[j.state] }} · {{ j.stops.length }} 站</small>
            </button>
            <p v-if="!tasks.length">
              还没有任务。{{
                tab === 0
                  ? "先在扫码作业中入库，再按订单分配拣货。"
                  : "创建任务后逐个扫描货位并记录实盘数。"
              }}
            </p>
          </div>
          <div class="opCard" v-if="creating">
            <h3>新建{{ tab === 0 ? "批量拣货" : "库存盘点" }}任务</h3>
            <label
              >负责人<input
                id="owner"
                maxlength="40"
                v-model="owner"
                placeholder="姓名或工号"
            /></label>
            <label v-if="tab === 0"
              >订单号<input
                id="order"
                maxlength="48"
                v-model="order"
                placeholder="可添加多张订单"
            /></label>
            <label
              >货位<input
                id="jobBin"
                list="available"
                v-model="bin"
                placeholder="选择货位或扫描标签"
                @keydown.enter.prevent="add"
            /></label>
            <datalist id="available">
              <option
                v-for="v in available.slice(0, 300)"
                :key="v.id"
                :value="v.id"
              >
                {{ v.c.inventory?.sku }} · {{ v.c.inventory?.qty || 0 }} 件
              </option>
            </datalist>
            <label v-if="tab === 0"
              >拣货数量<input
                id="jobQty"
                type="number"
                min="1"
                v-model.number="qty"
            /></label>
            <div class="opActions">
              <button id="addLine" @click="add">添加明细</button
              ><button
                id="createJob"
                class="primary"
                :disabled="!lines.length"
                @click="create"
              >
                分配任务并规划路线
              </button>
            </div>
            <p>
              每批最多 12 个不同货位。{{
                tab === 0
                  ? "同一货位的多张订单合并为一站。"
                  : "先完成所有货位实盘，再统一确认差异。"
              }}
            </p>
            <div class="opLine" v-for="(line, i) in lines" :key="i">
              <b>{{ line.bin }}</b
              ><span v-if="tab === 0">{{ line.order }} · {{ line.qty }} 件</span
              ><button @click="lines.splice(i, 1)">移除</button>
            </div>
            <h4>可用货位 · {{ available.length }}</h4>
            <div class="opLine" v-for="v in available.slice(0, 20)" :key="v.id">
              <div>
                <b>{{ v.id }}</b>
                <p>
                  {{ v.c.inventory?.name }} {{ v.c.inventory?.sku }} ·
                  {{ v.c.inventory?.qty || 0 }} 件
                </p>
              </div>
              <button @click="bin = v.id">选用</button>
            </div>
          </div>
          <div class="opCard" v-else-if="job">
            <div class="opTitle">
              <h3>{{ job.id }} · {{ job.owner }}</h3>
              <span>{{ states[job.state] }}</span>
              <button v-if="job.state === 'active'" @click="command('assign')">
                改派</button
              ><button v-if="job.state === 'active'" @click="command('cancel')">
                取消任务
              </button>
            </div>
            <div class="opStation" v-if="current">
              <small
                >当前站点　{{ job.stops.indexOf(current) + 1 }} /
                {{ job.stops.length }}</small
              >
              <div class="opTitle">
                <strong>{{ current.bin }}</strong
                ><b>{{
                  tab === 0
                    ? "拣取 " + total(current) + " 件"
                    : "账面 " + current.expected + " 件"
                }}</b>
                <button @click="props.exit(current.bin)"><MapPin />定位</button>
              </div>
              <p>
                {{ current.name }}　{{ current.sku }}　{{
                  current.device || "未绑定标签"
                }}
                {{ tab === 0 && current.device ? "· 亮灯中" : "" }}
              </p>
              <input
                ref="scanInput"
                id="verify"
                v-model="scan"
                placeholder="扫描当前货位码或设备编号"
                @keydown.enter.prevent="tab === 0 && command('scan')"
              />
              <label v-if="tab === 2"
                >实盘数量<input
                  id="actual"
                  type="number"
                  min="0"
                  v-model="actual"
                  placeholder="含 0"
                  @keydown.enter.prevent="command('count')"
              /></label>
              <div class="opActions">
                <button
                  class="primary"
                  id="confirmScan"
                  @click="command(tab === 0 ? 'scan' : 'count')"
                >
                  {{ tab === 0 ? "扫码确认拣货" : "记录实盘" }}</button
                ><button
                  id="tagConfirm"
                  v-if="tab === 0 && current.device"
                  @click="command('button')"
                >
                  模拟标签按键确认
                </button>
              </div>
            </div>
            <button
              v-else-if="job.state === 'active' && tab === 2"
              class="primary"
              id="settle"
              @click="command('settle')"
            >
              确认差异并调账
            </button>
            <div class="opSplit">
              <div>
                <h4>作业路线 · {{ job.distance.toFixed(1) }} m</h4>
                <RouteMap :objects="w.objects" :job="job" />
                <p>从仓库前侧起步，按规划顺序作业。</p>
              </div>
              <div>
                <h4>货位明细</h4>
                <div class="opLine" v-for="(s, i) in job.stops" :key="s.bin">
                  <div>
                    <b>{{ i + 1 }}　{{ s.bin }}</b>
                    <p v-if="tab === 0">
                      {{
                        s.lines.map((l) => l.order + " × " + l.qty).join("，")
                      }}
                    </p>
                    <p v-else>
                      账面 {{ s.expected }} · 实盘 {{ s.actual ?? "—" }} · 差异
                      {{ s.actual === undefined ? "—" : s.actual - s.expected }}
                    </p>
                  </div>
                  <small>{{
                    s.confirmed
                      ? "已完成"
                      : s.actual !== undefined
                        ? "待调账"
                        : s === current
                          ? "当前站"
                          : "待处理"
                  }}</small>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="opCard">
            <h3>{{ tab === 0 ? "按订单拣货" : "库存盘点" }}</h3>
            <p>点击新建任务，选择负责人和货位。可扫码录入或手动填写编号。</p>
          </div>
        </div>
      </template>
      <template v-if="tab === 1">
        <div class="opSplit">
          <div class="opCard">
            <h3>PDA 扫码作业</h3>
            <div class="opActions">
              <button
                v-for="m in ['入库', '出库', '移库'] as const"
                :key="m"
                :class="{ on: form.mode === m }"
                @click="
                  form.mode = m;
                  form.sku = '';
                  form.name = '';
                  notify('');
                "
              >
                {{ m }}
              </button>
            </div>
            <label
              >来源货位<input
                id="source"
                ref="deviceInput"
                list="allSlots"
                v-model="form.source"
                placeholder="扫描货位码或设备编号"
                @keydown.enter.prevent="
                  ($refs.destinationInput as HTMLInputElement)?.focus()
                "
            /></label>
            <p v-if="source">
              {{ source.id }} · {{ labels[status(source.c)] }} ·
              {{ source.c.inventory?.name }} {{ source.c.inventory?.sku }} ·
              {{ source.c.inventory?.qty || 0 }} 件
            </p>
            <label v-if="form.mode === '移库'"
              >目标货位<input
                ref="destinationInput"
                id="target"
                list="allSlots"
                v-model="form.target"
                placeholder="扫描目标货位"
            /></label>
            <label
              >SKU<input
                id="stockSku"
                maxlength="60"
                v-model="form.sku"
                placeholder="新货物必填，已有货物可核对"
            /></label>
            <label v-if="form.mode === '入库'"
              >货物名称<input id="stockName" maxlength="60" v-model="form.name"
            /></label>
            <label
              >数量<input
                id="stockQty"
                type="number"
                min="1"
                v-model.number="form.qty"
            /></label>
            <label
              >备注<input
                v-model="form.note"
                maxlength="80"
                placeholder="关联单据或说明"
            /></label>
            <button class="primary" id="commitStock" @click="submitStock">
              确认{{ form.mode }}
            </button>
          </div>
          <div class="opCard">
            <h3>最近库存流水</h3>
            <div
              class="opLine"
              v-for="(m, i) in w.movements.slice(-12).reverse()"
              :key="i"
            >
              <div>
                <b>{{ m.code }} · {{ m.sku }}</b>
                <p>{{ m.note }} · 结余 {{ m.after }}</p>
              </div>
              <b :style="{ color: m.delta > 0 ? '#087957' : '#b84d27' }"
                >{{ m.delta > 0 ? "+" : "" }}{{ m.delta }}</b
              >
            </div>
            <p v-if="!w.movements.length">
              暂无流水。支持键盘式扫码枪与手动输入。
            </p>
          </div>
        </div>
      </template>
      <DeviceList
        v-if="tab === 3"
        :id="id"
        :objects="w.objects"
        @light="lamp"
        @locate="props.exit"
      />
    </div>
  </dialog>
</template>
<style>
#operations {
  width: min(1150px, 96vw);
  height: min(870px, 94dvh);
  max-height: 100dvh;
  max-width: 100vw;
  padding: 0;
  background: #f2f6fc;
  color: #20304c;
  box-shadow: 0 20px 85px #10234033;
  overflow: hidden;
}
#operations[open] {
  display: flex;
  flex-direction: column;
}
#operations::backdrop {
  background: #0f203b70;
}
.opHead,
.opTabs,
.opActions,
.opLine,
.opTitle {
  display: flex;
  align-items: center;
  gap: 10px;
}
.opHead,
.opTabs {
  background: white;
  padding: 14px 24px;
  border-bottom: 1px solid #e5ebf3;
}
.opHead > svg {
  color: #1c62ee;
  width: 26px;
  height: 26px;
}
.opHead span {
  color: #59708b;
}
.opHead small {
  margin-left: auto;
}
.opTabs {
  padding-block: 9px;
}
.opTabs button {
  font-weight: 500;
  padding: 10px 16px;
}
.opBody {
  padding: 20px;
  overflow: auto;
  flex: 1;
}
.opCard {
  background: white;
  border: 1px solid #e1e8f3;
  border-radius: 12px;
  padding: 20px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.opCard h3 {
  margin: 0 0 16px;
}
.opCard h4 {
  border: 0;
  margin: 0 0 12px;
}
.opCard input {
  width: 100%;
  font-size: 14px;
  padding: 10px;
  background: white;
}
.opCard label {
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr);
  gap: 5px;
  margin: 14px 0;
}
.opCard .opTitle h3 {
  margin: 0;
}
.opLine {
  border-bottom: 1px solid #edf0f5;
  padding: 12px 0;
  flex-wrap: wrap;
}
.opLine > :first-child {
  flex: 1;
  min-width: 120px;
}
.opLine p {
  margin: 3px 0 0;
}
.opCard button:not(.primary, .on, .task) {
  border: 1px solid #dce3ef;
}
.opActions {
  margin: 12px 0 0;
  flex-wrap: wrap;
}
.opActions button {
  flex: 1;
}
.opTitle {
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.opTitle > :first-child {
  flex: 1;
}
.opTitle span {
  color: #087957;
}
.opLayout,
.opSplit {
  display: grid;
  align-items: start;
  gap: 16px;
  grid-template-columns: 240px 1fr;
}
.opSplit {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.tasks button {
  width: 100%;
  margin-bottom: 6px;
}
.tasks .task {
  align-items: flex-start;
  flex-direction: column;
  padding: 14px;
  white-space: normal;
  overflow-wrap: anywhere;
}
.opStation {
  padding: 18px;
  border-radius: 10px;
  background: #eef5ff;
  border: 1px solid #dae7fa;
}
.opStation .opTitle {
  margin: 8px 0;
}
.opStation strong {
  color: #1759d4;
}
.opMessage {
  position: sticky;
  top: 0;
  background: #e0f7ef;
  border: 1px solid #bbead8;
  border-radius: 8px;
  color: #067358;
  padding: 12px 16px;
  margin-bottom: 12px;
  z-index: 2;
}
.opMessage.err {
  color: #b43428;
  background: #ffefeb;
  border-color: #ffd6ce;
}
#commitStock {
  width: 100%;
}
@media (max-width: 900px) {
  #operations {
    width: 100vw;
    height: 100dvh;
    border-radius: 0;
  }
  .opHead,
  .opTabs,
  .opBody,
  .opCard {
    padding: 12px;
  }
  .opHead small,
  .opTabs svg {
    display: none;
  }
  .opHead strong {
    font-size: 17px;
  }
  .opHead span {
    flex: 1;
    overflow: hidden;
    white-space: nowrap;
  }
  .opTabs {
    gap: 1px;
  }
  .opTabs button {
    flex: 1;
    font-size: 13px;
    padding: 9px 3px;
  }
  .opLayout,
  .opSplit {
    grid-template-columns: 1fr;
  }
  .tasks {
    display: flex;
    overflow: auto;
    gap: 8px;
  }
  .tasks button {
    min-width: 136px;
    margin: 0;
  }
  .tasks .task {
    padding: 8px;
  }
  .tasks p {
    display: none;
  }
}
@media (max-width: 1200px) {
  header .switch button {
    padding: 7px;
  }
  header strong {
    display: none;
  }
  header button {
    font-size: 13px;
  }
}
</style>
