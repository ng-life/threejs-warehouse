<script setup lang="ts">
import { computed } from "vue";
import type { Job, Part } from "./types";
import { destination } from "./routing";
import { entries } from "./inventory";
const props = defineProps<{ job: Job; objects: Part[] }>();
const stops = computed(() => {
  const bins = entries(props.objects);
  return props.job.stops.map((s) => {
    const v = bins.find((b) => b.id === s.bin);
    return v ? destination(v) : null;
  });
});
const scale = computed(() => {
  const pts = props.job.path;
  const xs = pts.map((v) => v.x),
    zs = pts.map((v) => v.z);
  for (const o of props.objects) {
    const r = Math.hypot(o.w, o.d) / 2;
    xs.push(o.x - r, o.x + r);
    zs.push(o.z - r, o.z + r);
  }
  const l = Math.min(...xs),
    r = Math.max(...xs),
    t = Math.min(...zs),
    b = Math.max(...zs);
  return {
    x: (l + r) / 2,
    z: (t + b) / 2,
    s: Math.min(370 / (r - l || 1), 200 / (b - t || 1)),
  };
});
const x = (a: number) => 210 + (a - scale.value.x) * scale.value.s,
  z = (a: number) => 120 + (a - scale.value.z) * scale.value.s;
</script>
<template>
  <svg viewBox="0 0 420 240" class="routeMap" aria-label="拣货顺序路线图">
    <rect
      v-for="o in objects.filter((v) => v.t < 9 && v.t !== 7)"
      :key="o.id"
      :transform="
        'translate(' + x(o.x) + ' ' + z(o.z) + ') rotate(' + -o.angle + ')'
      "
      :x="(-o.w * scale.s) / 2"
      :y="(-o.d * scale.s) / 2"
      :width="o.w * scale.s"
      :height="o.d * scale.s"
      rx="2"
      :fill="o.t ? '#a5b1bf' : '#c3d4e8'"
      stroke="#95abc7"
    />
    <polyline
      :points="job.path.map((p) => x(p.x) + ',' + z(p.z)).join(' ')"
      stroke="#2266f2"
      stroke-width="3"
      fill="none"
      stroke-linejoin="round"
    />
    <g
      :transform="
        'translate(' + x(job.path[0].x) + ' ' + z(job.path[0].z) + ')'
      "
    >
      <circle r="10" fill="#193455" />
      <text>起</text>
    </g>
    <template v-for="(p, i) in stops" :key="i">
      <g v-if="p" :transform="'translate(' + x(p.x) + ' ' + z(p.z) + ')'">
        <circle
          r="10"
          stroke="white"
          :fill="job.stops[i].confirmed ? '#10a67d' : '#2266ee'"
        />
        <text>{{ i + 1 }}</text>
      </g>
    </template>
  </svg>
</template>
<style>
.routeMap {
  width: 100%;
  height: auto;
  max-height: 250px;
  background-color: #f5f8fc;
  background-image: radial-gradient(#dbe4ef 1px, transparent 1px);
  background-size: 14px 14px;
  border-radius: 10px;
}
.routeMap text {
  font: bold 11px Arial;
  fill: white;
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
