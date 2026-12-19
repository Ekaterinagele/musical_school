<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter, type LocationQueryRaw, type LocationQueryValue,} from 'vue-router'
import { getInstruments } from '../api/catalog'
import AppPagination from '../components/AppPagination.vue'
import InstrumentCard from '../components/InstrumentCard.vue'
import { useAuthStore } from '../stores/auth'
import type { Instrument } from '../types/api'
import { getErrorMessage } from '../utils/errors'
import { formatMoney, getRentalPrice, isBeneficiaryUser } from '../utils/rentals'

type ViewMode = 'list' | 'grid'

const PAGE_SIZE = 7
const VIEW_MODE_KEY = 'rentals_view_mode'

function loadViewMode(): ViewMode {
  try {
    return localStorage.getItem(VIEW_MODE_KEY) === 'grid' ? 'grid' : 'list'
  } catch {
    return 'list'
  }
}

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const instruments = ref<Instrument[]>([])
const loading = ref(true)
const error = ref('')
const viewMode = ref<ViewMode>(loadViewMode())

const isBeneficiary = computed(() =>
  isBeneficiaryUser((auth.user as { id?: number } | null)?.id),
)
const isTeacher = computed(() => auth.user?.role === 'Преподаватель')
function setViewMode(mode: ViewMode) {
  viewMode.value = mode
  try {
    localStorage.setItem(VIEW_MODE_KEY, mode)
  } catch {
   
  }
}
function rentLink(instrumentId: number) {
  const target = `/rentals/create?instrumentId=${instrumentId}`
  return auth.isAuthenticated
    ? { path: '/rentals/create', query: { instrumentId } }
    : { name: 'login', query: { redirect: target } }
}
function queryValue(value: LocationQueryValue | LocationQueryValue[] | undefined): string {
  const first = Array.isArray(value) ? value[0] : value
  return first ?? ''
}

const filters = computed(() => ({
  type: queryValue(route.query.type),
  search: queryValue(route.query.search),
  status: queryValue(route.query.status),
  sort: queryValue(route.query.sort),
  page: Number(queryValue(route.query.page)) || 1,
}))

const types = computed(() =>
  [...new Set(instruments.value.map((item) => item.type).filter(Boolean))],
)

onMounted(async () => {
  try {
    const data = await getInstruments({ limit: 100 })
    instruments.value = data.items
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Ошибка загрузки инструментов')
  } finally {
    loading.value = false
  }
})

function cleanQuery(query: LocationQueryRaw): LocationQueryRaw {
  return Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== '' && value !== undefined),
  )
}

function updateQuery(
  key: 'type' | 'search' | 'status' | 'sort',
  value: string,
) {
  router.push({ query: cleanQuery({ ...route.query, [key]: value, page: undefined }) })
}

function changePage(page: number) {
  router.push({
    query: cleanQuery({
      ...route.query,
      page: page === 1 ? undefined : page,
    }),
  })
}

function resetFilters() {
  router.push({ query: {} })
}

function openInstrument(id: number) {
  router.push({ name: 'instrument', params: { id } })
}

const hasActiveFilters = computed(() =>
  Boolean(
    filters.value.type ||
      filters.value.search ||
      filters.value.status ||
      filters.value.sort,
  ),
)

const filteredInstruments = computed(() => {
  const f = filters.value
  const q = f.search.toLowerCase()

  const list = instruments.value.filter((item) => {
    if (f.type && item.type !== f.type) return false
    if (f.status === 'available' && item.status !== 'В наличии') return false
    if (q) {
      const match =
        item.name.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        String(item.number).toLowerCase().includes(q)
      if (!match) return false
    }
    return true
  })

  if (f.sort === 'name_asc') {
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'ru'))
  }
  if (f.sort === 'name_desc') {
    return [...list].sort((a, b) => b.name.localeCompare(a.name, 'ru'))
  }
  return list
})

const totalPages = computed(() =>
  Math.max(1, Math.ceil(filteredInstruments.value.length / PAGE_SIZE)),
)

const currentPage = computed(() =>
  Math.min(Math.max(1, filters.value.page), totalPages.value),
)

const paginatedInstruments = computed(() => {
  const start = (currentPage.value - 1) * PAGE_SIZE
  return filteredInstruments.value.slice(start, start + PAGE_SIZE)
})

const title = computed(() => filters.value.type || 'Аренда инструментов')

function statusBadgeClass(status: string): string {
  if (status === 'В наличии') return 'rental-badge--ok'
  if (status === 'На ремонте') return 'rental-badge--warn'
  return 'rental-badge--done'
}
</script>

<template>
  <div class="page container">
  <div class="admin-head">
    <h1>{{ title }}</h1>
    <RouterLink v-if="!isTeacher" to="/rentals/create" class="btn btn-primary">
      + Оформить аренду
    </RouterLink>
  </div>
    <div class="panel inventory-filters">
      <label class="field">
        Поиск
        <input
          :value="filters.search"
          type="text"
          class="input"
          placeholder="Название, тип или номер"
          @input="updateQuery('search', ($event.target as HTMLInputElement).value)"
        />
      </label>

      <label class="field">
        Тип
        <select
          :value="filters.type"
          class="input"
          @change="updateQuery('type', ($event.target as HTMLSelectElement).value)"
        >
          <option value="">Все типы</option>
          <option v-for="t in types" :key="t" :value="t">{{ t }}</option>
        </select>
      </label>

      <label class="field">
        Статус
        <select
          :value="filters.status"
          class="input"
          @change="updateQuery('status', ($event.target as HTMLSelectElement).value)"
        >
          <option value="">Все</option>
          <option value="available">В наличии</option>
        </select>
      </label>

      <label class="field">
        Сортировка
        <select
          :value="filters.sort"
          class="input"
          @change="updateQuery('sort', ($event.target as HTMLSelectElement).value)"
        >
          <option value="">По умолчанию</option>
          <option value="name_asc">По названию (А–Я)</option>
          <option value="name_desc">По названию (Я–А)</option>
        </select>
      </label>

      <button
        v-if="hasActiveFilters"
        type="button"
        class="btn"
        @click="resetFilters"
      >
        Сбросить
      </button>
    </div>

    <p v-if="error" class="alert alert-error">{{ error }}</p>
    <p v-else-if="loading" class="muted">Загрузка…</p>

    <template v-else>
      <div class="schedule-bar">
        <p class="muted schedule-summary">
          Найдено инструментов: <strong>{{ filteredInstruments.length }}</strong>
        </p>

        <div class="view-switch">
          <button
            type="button"
            :class="['btn', 'btn-sm', { 'btn-primary': viewMode === 'list' }]"
            @click="setViewMode('list')"
          >
            Список
          </button>
          <button
            type="button"
            :class="['btn', 'btn-sm', { 'btn-primary': viewMode === 'grid' }]"
            @click="setViewMode('grid')"
          >
            Плитка
          </button>
        </div>
      </div>

      <template v-if="paginatedInstruments.length">
        <div v-if="viewMode === 'list'" class="inventory-list">
          <article
            v-for="inst in paginatedInstruments"
            :key="inst.id"
            class="panel inventory-item inventory-item--clickable"
            role="button"
            tabindex="0"
            @click="openInstrument(inst.id)"
            @keydown.enter="openInstrument(inst.id)"
          >
            <div class="inventory-thumb">
              <img v-if="inst.url_image" :src="inst.url_image" :alt="inst.name" />
              <span v-else class="product-image-placeholder">Нет фото</span>
            </div>

            <div class="inventory-body">
              <div class="inventory-title-row">
                <span class="inventory-title">{{ inst.name }}</span>
                <span :class="['rental-badge', statusBadgeClass(inst.status)]">
                  {{ inst.status }}
                </span>
              </div>

              <div class="muted inventory-meta">
                {{ inst.type }} · Серийный номер: {{ inst.number }}
              </div>

              <div v-if="inst.description" class="muted inventory-desc">
                {{ inst.description }}
              </div>
            </div>

            <div class="inventory-actions">
              <span v-if="isBeneficiary" class="rental-free">0 ₽ (льгота)</span>
              <span v-else class="inventory-price">
                {{ formatMoney(getRentalPrice(inst.type, false)) }} / мес.
              </span>

              <RouterLink
                v-if="inst.status === 'В наличии' && !isTeacher"
                :to="rentLink(inst.id)"
                class="btn btn-primary btn-sm"
                @click.stop
              >
                Арендовать
              </RouterLink>
            </div>
          </article>
        </div>

        <div v-else class="grid">
          <InstrumentCard v-for="inst in paginatedInstruments" :key="inst.id" :instrument="inst">
            <RouterLink
              v-if="inst.status === 'В наличии' && !isTeacher"
              :to="rentLink(inst.id)"
              class="btn btn-primary btn-sm"
            >
              Арендовать
            </RouterLink>
          </InstrumentCard>
        </div>
      </template>

      <p v-else class="empty">По Вашему запросу ничего не найдено.</p>

      <AppPagination
        v-if="totalPages > 1"
        :page="currentPage"
        :pages="totalPages"
        @change="changePage"
      />
    </template>
  </div>
</template>