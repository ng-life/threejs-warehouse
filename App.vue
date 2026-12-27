<script setup lang="ts">
import Records from "./Records.vue";
import type { Movement, Version } from "./types";
import { ref } from "vue";
import {
  Box,
  ChevronDown,
  Save,
  Undo2,
  Redo2,
  CircleHelp,
  Warehouse,
} from "lucide-vue-next";
import {
  ui,
  active,
  list,
  rename,
  remove,
  change,
  create,
  sync,
  recover,
} from "./workspace";
import type { Part } from "./types";
const props = defineProps<{
  load: (parts: Part[]) => void;
  unsaved: () => boolean;
  restoreVersion: (v: Version) => boolean;
  ledger: () => Movement[];
}>();
const remote = ref("");
const modal = ref<HTMLDialogElement>(),
  name = ref(""),
  message = ref(""),
  busy = ref(false);
function open() {
  name.value = "";
  message.value = "";
  modal.value?.showModal();
}
function discard() {
  return !props.unsaved() || confirm("当前修改尚未保存，确定放弃并切换？");
}
async function run(op: string, id = "") {
  if (busy.value) return;
  message.value = "";
  const n = name.value.trim();
  try {
    if (
      ["rename", "new"].includes(op) &&
      (!n || list().some((w) => w.name === n))
    )
      throw Error("请填写未使用的仓库名称");
    if (op === "rename") {
      rename(n);
      name.value = "";
      return;
    }
    if (op === "switch" && id === active().id) {
      modal.value?.close();
      return;
    }
    if (op === "recover") {
      if (!discard()) return;
      busy.value = true;
      await recover(remote.value.trim());
      remote.value = "";
    } else if (op === "push" || op === "pull") {
      if (props.unsaved()) throw Error("请先关闭窗口并保存当前修改");
      if (
        op === "pull" &&
        !confirm("用服务端版本覆盖本地仓库？建议先导出备份。")
      )
        return;
      busy.value = true;
      await sync(op);
      if (op === "push") {
        message.value = "已上传到服务端";
        return;
      }
    } else {
      if (!discard()) return;
      if (op === "new") create(n);
      if (op === "delete") {
        if (
          !confirm(
            "确定从本机移除「" + active().name + "」？本地布局和库存将被删除。",
          )
        )
          return;
        remove();
      }
    }
    props.load(change(id || active().id));
    modal.value?.close();
  } catch (e) {
    message.value = e instanceof Error ? e.message : "操作失败";
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <Box /><strong>仓位设计器</strong><em>/</em>
  <button id="warehouses" @click="open">
    <span>{{ active().name }}</span><ChevronDown />
  </button>
  <div class="switch">
    <button data-key="twin">数字孪生</button>
    <button data-key="operations">作业中心</button>
    <button data-key="design" :class="{ on: !ui.managing }">设计</button
    ><button data-key="manage" :class="{ on: ui.managing }">管理</button>
  </div>
  <small style="margin-left: auto">{{ ui.dirty ? "未保存" : "" }}</small>
  <Records :restore-version="props.restoreVersion" :ledger="props.ledger" />
  <button data-key="excel">Excel</button>
  <button data-key="export">导出</button>
  <template v-if="!ui.managing"
    ><button data-key="import">导入</button>
    <button data-key="undo" title="撤销" :disabled="!ui.undo"><Undo2 /></button>
    <button data-key="redo" title="重做" :disabled="!ui.redo"><Redo2 /></button
  ></template>
  <i></i><button data-key="help" title="帮助"><CircleHelp /></button>
  <button data-key="save" class="primary">
    <Save />{{ ui.managing ? "保存库存" : "保存布局" }}
  </button>
  <Teleport to="body">
    <dialog
      ref="modal"
      id="stores"
      @cancel="busy && $event.preventDefault()"
      @keydown.stop
    >
      <div class="row">
        <h3><Warehouse />仓库管理</h3>
        <button :disabled="busy" @click="modal?.close()">关闭</button>
      </div>
      <fieldset :disabled="busy">
        <div class="stores">
          <button
            v-for="w in list()"
            :key="w.id"
            :class="{ on: w === active() }"
            @click="run('switch', w.id)"
          >
            {{ w.name
            }}<small
              >{{
                w.objects
                  .filter((o) => !o.t)
                  .reduce((n, o) => n + o.cells.length, 0)
              }}
              货位</small
            >
          </button>
        </div>
        <div class="row">
          <input
            v-model="name"
            maxlength="24"
            placeholder="输入仓库名称"
            @keydown.enter="run('new')"
          /><button @click="run('rename')">重命名</button
          ><button class="primary" id="newStore" @click="run('new')">
            新建
          </button>
        </div>
        <h4>
          {{ active().name }} ·
          {{
            active().revision ? "上次同步版本 " + active().revision : "尚未同步"
          }}
        </h4>
        <p>本地保存后可手动同步布局和库存。拉取会覆盖当前仓库。</p>
        <div class="row">
          <button id="push" @click="run('push')">上传到服务端</button
          ><button id="pull" @click="run('pull')">拉取最新版本</button>
        </div>
        <details>
          <summary>跨浏览器恢复</summary>
          <p>在相同服务上输入已上传的仓库 ID。请妥善保管此 ID。</p>
          <code v-if="active().revision">{{ active().id }}</code>
          <div class="row">
            <input
              v-model="remote"
              placeholder="输入 32 位仓库 ID"
              maxlength="32"
            /><button id="recover" @click="run('recover')">恢复</button>
          </div>
        </details>
        <div class="row">
          <small>{{ busy ? "同步中…" : message }}</small><button
            class="danger"
            :disabled="list().length === 1"
            @click="run('delete')"
          >
            移除本地仓库
          </button>
        </div>
      </fieldset>
    </dialog>
  </Teleport>
</template>
<style>
#warehouses span {
  max-width: 145px;
  overflow: hidden;
  text-overflow: ellipsis;
}
#stores {
  width: 460px;
}
#stores .row {
  justify-content: space-between;
}
#stores .row > * {
  flex: none;
}
#stores .row input,
#stores .row small {
  flex: 1;
}
#stores button {
  font-size: 14px;
}
#stores .stores {
  max-height: 32vh;
  overflow: auto;
}
.stores button {
  width: 100%;
  justify-content: space-between;
  padding: 13px;
}
#stores details {
  margin: 15px 0;
}
#stores code {
  user-select: all;
  font-size: 13px;
}
#stores h4 {
  overflow-wrap: anywhere;
}
#stores .row:last-child small {
  color: #2256a6;
}
</style>
