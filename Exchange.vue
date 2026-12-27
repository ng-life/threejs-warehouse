<script setup lang="ts">
import { ref } from "vue";
import { active } from "./workspace";
import { readSheet, spreadsheet } from "./sheets";
import type { Part } from "./types";
const props = defineProps<{
  parts: () => Part[];
  apply: (objects: Part[]) => void;
}>();
const modal = ref<HTMLDialogElement>(),
  busy = ref(false),
  message = ref(""),
  file = ref<HTMLInputElement>();
async function run(importing: boolean) {
  const f = file.value?.files?.[0];
  if (importing && !f) return;
  busy.value = true;
  message.value = "";
  try {
    if (!importing) await spreadsheet(props.parts(), active().name);
    else {
      const data = await readSheet(f!, props.parts());
      if (!data.changed) message.value = "表格与当前仓库一致";
      else if (
        confirm(
          "将更新或新增 " +
            data.changed +
            " 个货位，其中新增 " +
            data.created +
            " 组货架。确认应用？",
        )
      ) {
        props.apply(data.objects);
        modal.value?.close();
      }
    }
  } catch (e) {
    message.value = e instanceof Error ? e.message : "无法处理文件";
  } finally {
    busy.value = false;
    if (file.value) file.value.value = "";
  }
}
</script>
<template>
  <dialog
    id="excelDialog"
    ref="modal"
    @keydown.stop
    @cancel="busy && $event.preventDefault()"
  >
    <h3>Excel 批量管理</h3>
    <p>
      导出当前仓库的货位清单，编辑后导入。按编码更新状态和库存，不在表中的货位保留原值。
    </p>
    <p>
      新增货架请使用未占用的编号，如 A-20-01-01。层和列限
      01–10，只创建表中列出的货位。批量导入不计入出入库流水。
    </p>
    <p>支持 .xlsx，最大 5 MB。请使用可信文件。</p>
    <div class="row">
      <button id="template" :disabled="busy" @click="run(false)">
        导出 Excel 模板</button
      ><button class="primary" :disabled="busy" @click="file?.click()">
        导入 Excel
      </button>
    </div>
    <input type="file" accept=".xlsx" hidden ref="file" @change="run(true)" />
    <p role="alert">{{ busy ? "处理中…" : message }}</p>
    <button :disabled="busy" @click="modal?.close()">关闭</button>
  </dialog>
</template>
<style>
#excelDialog {
  width: 420px;
}
#excelDialog [role="alert"] {
  color: #c24435;
}
</style>
