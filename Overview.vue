<script setup lang="ts">
import { computed, ref, watch, type ShallowRef } from "vue";
import { entries, labels, colors, status } from "./inventory";
type Items = ReturnType<typeof entries>;
const props = defineProps<{
  overview: ShallowRef<{
    all: Items;
    active?: Items[number];
    query: string;
    filter: number;
  }>;
  search: (value: string) => void;
  choose: (value: string) => void;
}>();
const model = computed(() => props.overview.value);
const query = ref(""),
  limit = ref(80);
watch(model, (v) => {
  query.value = v.query || "";
});
watch(query, (value) => {
  props.search(value);
  limit.value = 80;
});
const counts = computed(() => {
  const totals = labels.map(() => 0);
  for (const { c } of model.value.all) totals[status(c)]++;
  return totals;
});
const capacity = computed(() => model.value.all.length - counts.value[4]);
const ratio = computed(() =>
  capacity.value ? +((counts.value[1] * 100) / capacity.value).toFixed(1) : 0,
);
const hits = computed(() => {
  const { all, filter } = model.value,
    term = query.value.trim().toLowerCase();
  return all.filter(
    ({ o, c, id }) =>
      (filter < 0 || status(c) === filter) &&
      (!term ||
        [id, c.tag?.id, o.name, c.inventory?.name, c.inventory?.sku].some((v) =>
          v?.toLowerCase().includes(term),
        )),
  );
});
const key = (v: Items[number]) => "go" + v.o.id + "_" + v.c.i;
</script>
<template>
  <h3>仓库概览</h3>
  <div class="metric">
    货位利用率<strong>{{ capacity ? ratio + "%" : "—" }}</strong>
    <div class="meter"><b :style="{ width: ratio + '%' }"></b></div>
    <small>已占用 {{ counts[1] }} / 未禁用 {{ capacity }}</small>
  </div>
  <div class="legend">
    <button
      v-for="(l, i) in labels"
      :key="l"
      :data-key="'filter' + i"
      :class="{ on: model.filter === i }"
    >
      <b :style="{ background: colors[i] }"></b>{{ l
      }}<span>{{ counts[i] }}</span>
    </button>
  </div>
  <h4>
    货位查询
    <small id="total">{{ hits.length }} / {{ model.all.length }}</small>
  </h4>
  <input
    type="search"
    id="query"
    v-model="query"
    @keydown.enter="hits.length && choose(key(hits[0]))"
    placeholder="货位、标签、货物或 SKU"
  />
  <div id="results">
    <button
      v-for="v in hits.slice(0, limit)"
      :key="v.id"
      :class="{ on: model.active === v }"
      :data-key="key(v)"
    >
      <b :style="{ background: colors[status(v.c)] }"></b>{{ v.id }}
    </button>
    <button v-if="hits.length > limit" @click="limit += 80">加载更多</button>
    <p v-if="!hits.length">没有匹配货位</p>
  </div>
</template>
