<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'

interface Filters {
  type: string
  search: string
  status: string
  sort: string
}

const props = defineProps<{
  filters: Filters
  types: string[]
}>()

const emit = defineEmits<{
  change: [changes: Partial<Filters>]
}>()

const SORT_OPTIONS = [
  { value: '', label: 'По умолчанию' },
  { value: 'name_asc', label: 'По названию (А–Я)' },
  { value: 'name_desc', label: 'По названию (Я–А)' },
]

const search = ref(props.filters.search)
let timer: ReturnType<typeof setTimeout> | undefined

watch(search, (value) => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    emit('change', { search: value.trim() })
  }, 400)
})

watch(
  () => props.filters.search,
  (value) => {
    if (value !== search.value) {
      search.value = value
    }
  },
)

onUnmounted(() => {
  clearTimeout(timer)
})

const type = computed({
  get: () => props.filters.type,
  set: (value) => emit('change', { type: value }),
})

const sort = computed({
  get: () => props.filters.sort,
  set: (value) => emit('change', { sort: value }),
})

const status = computed({
  get: () => props.filters.status,
  set: (value) => emit('change', { status: value }),
})
</script>

<template>
  <aside class="filters panel">
    <label class="field">
      Тип инструмента
      <select v-model="type" class="input">
        <option value="">Все типы</option>
        <option v-for="item in types" :key="item" :value="item">
          {{ item }}
        </option>
      </select>
    </label>

    <label class="field">
      Наличие
      <select v-model="status" class="input">
        <option value="">Все</option>
        <option value="available">Только в наличии</option>
      </select>
    </label>

    <label class="field">
      Сортировка
      <select v-model="sort" class="input">
        <option v-for="option in SORT_OPTIONS" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </label>

    <label class="field">
      Поиск
      <input v-model="search" type="search" class="input" placeholder="Название или номер" />
    </label>
  </aside>
</template>