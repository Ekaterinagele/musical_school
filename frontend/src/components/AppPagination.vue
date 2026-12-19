<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  page: number
  pages: number
}>()

const emit = defineEmits<{
  change: [page: number]
}>()

const numbers = computed(() => {
  const from = Math.max(1, props.page - 2)
  const to = Math.min(props.pages, props.page + 2)
  return Array.from({ length: to - from + 1 }, (_, i) => from + i)
})

function go(page: number) {
  if (page < 1 || page > props.pages || page === props.page) return
  emit('change', page)
}
</script>

<template>
  <nav v-if="pages > 1" class="pagination">
    <button class="btn btn-sm" type="button" :disabled="page === 1" @click="go(page - 1)">
      &lt;
    </button>
    <button
      v-for="n in numbers"
      :key="n"
      class="btn btn-sm"
      type="button"
      :class="{ 'btn-primary': n === page }"
      @click="go(n)"
    >
      {{ n }}
    </button>
    <button class="btn btn-sm" type="button" :disabled="page === pages" @click="go(page + 1)">
      &gt;
    </button>
  </nav>
</template>