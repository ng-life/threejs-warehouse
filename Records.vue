<script setup lang="ts">
import { ref, shallowRef } from "vue";
import { active, ui } from "./workspace";
import type { Version, Movement } from "./types";
const props = defineProps<{
  restoreVersion: (v: Version) => boolean;
  ledger: () => Movement[];
}>();
const dialog = ref<HTMLDialogElement>(),
  logs = shallowRef<Movement[]>([]);
function open() {
  logs.value = [...props.ledger()].reverse();
  dialog.value?.showModal();
}
function restore(v: Version) {
  if (props.restoreVersion(v)) dialog.value?.close();
}
</script>
<template>
  <button id="records" @click="open">
    {{ ui.managing ? "库存流水" : "历史版本" }}
  </button>
  <Teleport to="body">
    <dialog ref="dialog" id="recordsPanel" @keydown.stop>
      <div class="row">
        <h3>
          {{ active().name }} · {{ ui.managing ? "库存流水" : "历史版本" }}
        </h3>
        <button style="flex: none" @click="dialog?.close()">关闭</button>
      </div>
      <template v-if="ui.managing">
        <p>
          本机操作记录，保存库存后持久化。导入、拉取及恢复快照不计入出入库。
        </p>
        <table v-if="logs.length">
          <thead>
            <tr>
              <th>时间</th>
              <th>货位</th>
              <th>货物 / SKU</th>
              <th>变动</th>
              <th>结余</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(m, i) in logs" :key="i">
              <td>{{ new Date(m.at).toLocaleString() }}</td>
              <td>{{ m.code }}</td>
              <td>{{ m.name }} {{ m.sku }}</td>
              <td :style="{ color: m.delta > 0 ? '#06825d' : '#c4462c' }">
                {{ m.delta > 0 ? "+" : "" }}{{ m.delta }}
              </td>
              <td>{{ m.after }}</td>
              <td>{{ m.note }}</td>
            </tr>
          </tbody>
        </table>
        <p v-else>暂无出入库记录。</p>
      </template>
      <template v-else>
        <p>
          保留最近 10
          次保存或拉取前的本地快照。恢复包含当时的布局和库存，保存后生效。
        </p>
        <div class="row" v-for="(v, i) in active().versions" :key="i">
          <span
            >{{ new Date(v.at).toLocaleString() }} ·
            {{ v.objects.length }} 个组件</span
          ><button style="flex: none" @click="restore(v)">恢复</button>
        </div>
        <p v-if="!active().versions?.length">
          暂无历史版本，请修改并保存当前仓库。
        </p>
      </template>
    </dialog>
  </Teleport>
</template>
<style>
#recordsPanel {
  width: min(760px, 90vw);
  max-height: 78vh;
}
#recordsPanel table {
  border-collapse: collapse;
  width: 100%;
  font-size: 13px;
  text-align: left;
}
#recordsPanel td,
#recordsPanel th {
  padding: 10px 6px;
  border-bottom: 1px solid #e3e9f1;
  overflow-wrap: anywhere;
  max-width: 165px;
}
</style>
