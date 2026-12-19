<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getInstrument, getInstruments } from '../api/catalog'
import InstrumentCard from '../components/InstrumentCard.vue'
import { useAuthStore } from '../stores/auth'
import type { Instrument } from '../types/api'
import { getErrorMessage } from '../utils/errors'
import { formatMoney, getRentalPrice, isBeneficiaryUser } from '../utils/rentals'

const route = useRoute()
const auth = useAuthStore()

const instrument = ref<Instrument | null>(null)
const allInstruments = ref<Instrument[]>([])
const loading = ref(true)
const error = ref('')
const isTeacher = computed(() => auth.user?.role === 'Преподаватель')
const isBeneficiary = computed(() =>
  isBeneficiaryUser((auth.user as { id?: number } | null)?.id),
)
const rentalPrice = computed(() =>
  getRentalPrice(instrument.value?.type, isBeneficiary.value),
)

async function loadInstrument(idParam: unknown) {
  const id = Number(idParam)
  if (!id || Number.isNaN(id)) {
    error.value = 'Некорректный ID инструмента'
    loading.value = false
    return
  }

  loading.value = true
  error.value = ''
  try {
    instrument.value = await getInstrument(id)
    document.title = `${instrument.value.name} — Музыкальная школа`

    if (allInstruments.value.length === 0) {
      const list = await getInstruments({ limit: 100 })
      allInstruments.value = list.items
    }
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Инструмент не найден')
  } finally {
    loading.value = false
  }
}

watch(
  () => route.params.id,
  (id) => loadInstrument(id),
  { immediate: true },
)

const similar = computed(() =>
  allInstruments.value
    .filter((item) => item.type === instrument.value?.type && item.id !== instrument.value?.id)
    .slice(0, 4),
)
function rentLink(instrumentId: number) {
  const target = `/rentals/create?instrumentId=${instrumentId}`
  return auth.isAuthenticated
    ? { path: '/rentals/create', query: { instrumentId } }
    : { name: 'login', query: { redirect: target } }
}
</script>

<template>
  <div class="page container">
    <p v-if="loading && !instrument" class="muted">Загрузка…</p>

    <div v-else-if="error" class="empty">
      <p class="alert alert-error">{{ error }}</p>
      <RouterLink to="/rentals" class="btn">Вернуться в каталог</RouterLink>
    </div>

    <template v-else-if="instrument">
      <nav class="breadcrumbs muted">
        <RouterLink to="/rentals">Аренда</RouterLink>
        /
        <RouterLink :to="{ path: '/rentals', query: { type: instrument.type } }">
          {{ instrument.type }}
        </RouterLink>
      </nav>

      <article class="product panel">
        <div class="product-image">
          <img v-if="instrument.url_image" :src="instrument.url_image" :alt="instrument.name" />
          <span v-else class="product-image-placeholder">Нет фото</span>
        </div>

        <div class="product-info">
          <h1>{{ instrument.name }}</h1>
          <p v-if="instrument.status === 'В наличии'" class="stock">{{ instrument.status }}</p>
          <p v-else class="muted">{{ instrument.status }}</p>

          <p><strong>Тип:</strong> {{ instrument.type }}</p>
          <p><strong>Серийный номер:</strong> {{ instrument.number }}</p>
          <p>
            <strong>Стоимость аренды: </strong>
            <span v-if="isBeneficiary" class="rental-free" > 0 ₽ / мес. (бесплатно — льгота)</span>
            <span v-else> {{ formatMoney(rentalPrice) }} / мес.</span>
          </p>
          <p v-if="instrument.description" class="description">{{ instrument.description }}</p>

          <div class="form-actions product-actions">
            <RouterLink
              v-if="instrument.status === 'В наличии' && !isTeacher"
              :to="rentLink(instrument.id)"
              class="btn btn-primary"
            >
              Арендовать
            </RouterLink>
            <RouterLink to="/rentals" class="btn">Назад в каталог</RouterLink>
          </div>
        </div>
      </article>

      <section v-if="similar.length" class="similar">
        <h2>Похожие инструменты</h2>
        <div class="grid">
          <InstrumentCard v-for="item in similar" :key="item.id" :instrument="item" />
        </div>
      </section>
    </template>
  </div>
</template>