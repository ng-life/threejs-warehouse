<script setup lang="ts">
import { computed, ref, onMounted } from "vue";
import { entries } from "./inventory";
import type { Part } from "./types";
const props = defineProps<{ objects: Part[]; id: string }>();
const emit = defineEmits<{ light: [bin: string]; locate: [bin: string] }>();
const search = ref(""),
  mode = ref("读取中"),
  busy = ref(""),
  receipts = ref<Record<string, string>>({});
const url = "/api/warehouses/" + props.id + "/gateway";
const devices = computed(() =>
  entries(props.objects).filter(
    (v) =>
      v.c.tag &&
      [v.id, v.c.tag.id].some((s) =>
        s.includes(search.value.trim().toUpperCase()),
      ),
  ),
);
onMounted(async () => {
  try {
    const res = await fetch(url);
    if (!res.ok) throw Error();
    mode.value = (await res.json()).mode === "http" ? "HTTP 网关" : "模拟网关";
  } catch {
    mode.value = "无法连接";
  }
});
async function send(v: (typeof devices.value)[number]) {
  const device = v.c.tag!.id,
    commandId =
      Date.now() + "-" + crypto.getRandomValues(new Uint32Array(1))[0];
  if (
    mode.value === "HTTP 网关" &&
    !window.confirm("向已配置的网关发送 " + device + " 的显示内容与灯态？")
  )
    return;
  busy.value = device;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Warehouse-Action": "label",
      },
      body: JSON.stringify({
        device,
        commandId,
        bin: v.id,
        lit: v.c.tag!.lit,
        qty: v.c.inventory?.qty || 0,
        name: v.c.inventory?.name || "",
        sku: v.c.inventory?.sku || "",
      }),
    });
    if (!res.ok) throw Error();
    const result = await res.json();
    if (
      result.accepted !== true ||
      result.device !== device ||
      result.commandId !== commandId
    )
      throw Error();
    receipts.value[device] =
      (result.mode === "simulation" ? "模拟回执" : "网关已接收") +
      " " +
      new Date().toLocaleTimeString();
  } catch {
    receipts.value[device] = "未确认，请核对网关";
  } finally {
    busy.value = "";
  }
}
</script>
<template>
  <div class="opCard">
    <h3>
      电子标签设备 <small>{{ mode }}</small>
    </h3>
    <p>
      灯态先在本机更新。点击下发才向网关发送当前标签内容。回执仅表示网关接收。
    </p>
    <input v-model="search" placeholder="搜索设备编号或货位" />
    <div class="opLine" v-for="v in devices.slice(0, 200)" :key="v.id">
      <div>
        <b>{{ v.c.tag!.id }}</b>
        <p>
          {{ v.id }} · {{ v.c.inventory?.sku || "空" }} ·
          {{ v.c.inventory?.qty || 0 }} 件
        </p>
        <small>{{ receipts[v.c.tag!.id] }}</small>
      </div>
      <button @click="emit('locate', v.id)">定位</button>
      <button
        :class="{ on: v.c.tag!.lit }"
        @click="
          emit('light', v.id);
          delete receipts[v.c.tag!.id];
        "
      >
        {{ v.c.tag!.lit ? "熄灯" : "亮灯" }}
      </button>
      <button
        class="primary"
        :disabled="!!busy || !['HTTP 网关', '模拟网关'].includes(mode)"
        @click="send(v)"
      >
        {{ busy === v.c.tag!.id ? "发送中" : "下发" }}
      </button>
    </div>
    <p v-if="!devices.length">
      未找到匹配设备。请在管理模式中选择货位并绑定标签。
    </p>
    <p v-if="devices.length > 200">显示前 200 条，请搜索更多设备。</p>
  </div>
</template>
