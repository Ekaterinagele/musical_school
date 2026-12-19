<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import http from '../api/http'
import { getLessons, getTeachers } from '../api/catalog'
import { useAuthStore } from '../stores/auth'
import type { Lesson, Rental, Student, Teacher, UserShort } from '../types/api'
import {
  formatMoney,
  getDueDate,
  getRentalMonths,
  getRentalPrice,
  getRentalRequests,
  getRentalTotalPrice,
  getReturnCountdown,
  isBeneficiaryUser,
  rejectRentalRequest,
  removeRentalRequest,
  setRentalMonths,
  type RentalRequest,
} from '../utils/rentals'
import { getErrorMessage } from '../utils/errors'

type TabKey = 'current' | 'past' | 'all'

const route = useRoute()
const auth = useAuthStore()

const rentals = ref<Rental[]>([])
const students = ref<Student[]>([])
const lessons = ref<Lesson[]>([])
const teachers = ref<Teacher[]>([])
const requests = ref<RentalRequest[]>([])
const loading = ref(true)
const savingId = ref<number | null>(null)
const processingReqId = ref<string | null>(null)
const error = ref('')
const success = ref(
  route.query.requested === '1'
    ? 'Заявка отправлена администратору на одобрение. После проверки аренда появится в ваших текущих арендах.'
    : '',
)

const isAdmin = computed(() => auth.user?.role === 'Администратор')
const isTeacher = computed(() => auth.user?.role === 'Преподаватель')
const isStudent = computed(() => auth.user?.role === 'Ученик')
const currentUserId = computed(() => (auth.user as { id?: number } | null)?.id ?? null)

const activeTab = ref<TabKey>('current')

function getTodayIso(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

function formatDateRu(dateStr: string): string {
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('ru-RU')
}

function formatDueDateRu(taken: string, months: number): string {
  const d = getDueDate(taken, months)
  return d ? d.toLocaleDateString('ru-RU') : '—'
}

function calcRentalDays(taken: string, returned: string | null): number {
  const start = new Date(taken)
  const end = returned ? new Date(returned) : new Date()
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime()
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime()
  return Math.max(1, Math.round((endDay - startDay) / 86_400_000))
}

function formatFio(user?: UserShort | null): string {
  if (!user) return ''
  return [user.lastname, user.firstname, user.middlename].filter(Boolean).join(' ')
}

const myStudentId = computed(() => {
  if (!currentUserId.value) return null
  return students.value.find((s) => s.user_id === currentUserId.value)?.id ?? null
})

const myTeacherId = computed(() => {
  if (!currentUserId.value) return null
  return teachers.value.find((t) => t.user_id === currentUserId.value)?.id ?? null
})

const teacherStudentIds = computed(() => {
  const ids = new Set<number>()
  if (!isTeacher.value) return ids

  for (const l of lessons.value) {
    const isMyLesson =
      (currentUserId.value !== null && l.teacher?.user_id === currentUserId.value) ||
      (myTeacherId.value !== null && l.teacher_id === myTeacherId.value)
    if (isMyLesson && l.student_id) {
      ids.add(l.student_id)
    }
  }
  return ids
})

const teacherStudentUserIds = computed(() => {
  const ids = new Set<number>()
  if (!isTeacher.value) return ids

  for (const l of lessons.value) {
    const isMyLesson =
      (currentUserId.value !== null && l.teacher?.user_id === currentUserId.value) ||
      (myTeacherId.value !== null && l.teacher_id === myTeacherId.value)
    if (isMyLesson && l.student?.user_id) {
      ids.add(l.student.user_id)
    }
  }
  return ids
})

const visibleRentals = computed(() => {
  if (isStudent.value) {
    return rentals.value.filter(
      (r) =>
        (currentUserId.value !== null && r.student?.user_id === currentUserId.value) ||
        (myStudentId.value !== null && r.student_id === myStudentId.value),
    )
  }

  if (isTeacher.value) {
    return rentals.value.filter(
      (r) =>
        teacherStudentIds.value.has(r.student_id) ||
        (r.student?.user_id != null && teacherStudentUserIds.value.has(r.student.user_id)),
    )
  }

  return rentals.value
})

const currentRentals = computed(() => visibleRentals.value.filter((r) => !r.returned))
const pastRentals = computed(() => visibleRentals.value.filter((r) => Boolean(r.returned)))

const tabRentals = computed(() => {
  if (activeTab.value === 'current') return currentRentals.value
  if (activeTab.value === 'past') return pastRentals.value
  return visibleRentals.value
})

const pendingRequests = computed(() => requests.value.filter((r) => r.status === 'pending'))

const myRequests = computed(() => {
  if (!isStudent.value || currentUserId.value === null) return []
  return requests.value.filter(
    (r) =>
      r.user_id === currentUserId.value ||
      (myStudentId.value !== null && r.student_id === myStudentId.value),
  )
})

const totalActivePrice = computed(() =>
  currentRentals.value.reduce(
    (sum, r) =>
      sum +
      getRentalTotalPrice(
        r.instrument?.type,
        getRentalMonths(r.id),
        isBeneficiaryUser(r.student?.user_id),
      ),
    0,
  ),
)

function refreshRequests() {
  requests.value = getRentalRequests()
}

async function loadRentals() {
  loading.value = true
  error.value = ''
  try {
    const [rentalsRes, studentsRes, lessonsRes, teachersRes] = await Promise.allSettled([
      http.get<Rental[]>('/rentals'),
      http.get<Student[]>('/student'),
      isTeacher.value ? getLessons() : Promise.resolve([] as Lesson[]),
      isTeacher.value ? getTeachers() : Promise.resolve([] as Teacher[]),
    ])
    if (rentalsRes.status === 'fulfilled') {
      rentals.value = rentalsRes.value.data
    } else {
      throw rentalsRes.reason
    }
    if (studentsRes.status === 'fulfilled') {
      students.value = studentsRes.value.data
    }
    if (lessonsRes.status === 'fulfilled') {
      lessons.value = lessonsRes.value
    }
    if (teachersRes.status === 'fulfilled') {
      teachers.value = teachersRes.value
    }
    refreshRequests()
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось загрузить аренды')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (isAdmin.value || isTeacher.value) {
    activeTab.value = 'all'
  }
  loadRentals()
})

async function approveRequest(req: RentalRequest) {
  processingReqId.value = req.id
  error.value = ''
  success.value = ''

  try {
    const resolvedStudentId =
      req.student_id ||
      students.value.find((s) => s.user_id === req.user_id)?.id ||
      req.user_id

    if (!resolvedStudentId) {
      error.value = 'Не удалось определить ученика в базе'
      return
    }

    const alreadyHasInstrument = rentals.value.find(
      (r) =>
        !r.returned &&
        (r.student_id === resolvedStudentId ||
          (req.user_id !== null && r.student?.user_id === req.user_id)),
    )
    if (alreadyHasInstrument) {
      error.value = `Нельзя одобрить заявку: у ученика «${req.student_name}» уже есть инструмент на руках («${alreadyHasInstrument.instrument?.name || `#${alreadyHasInstrument.instrument_id}`}»). Нельзя иметь два инструмента одновременно.`
      return
    }

    const res = await http.post<Rental>('/rentals', {
      student_id: resolvedStudentId,
      instrument_id: req.instrument_id,
      taken: req.taken,
      returned: null,
    })

    if (res.data?.id) {
      setRentalMonths(res.data.id, req.months)
    }

    removeRentalRequest(req.id)
    await loadRentals()
    success.value = `Аренда для «${req.student_name}» одобрена`
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось одобрить заявку')
  } finally {
    processingReqId.value = null
  }
}

const rejectingReq = ref<RentalRequest | null>(null)
const rejectComment = ref('')

function openRejectModal(req: RentalRequest) {
  rejectingReq.value = req
  rejectComment.value = ''
}

function closeRejectModal() {
  rejectingReq.value = null
  rejectComment.value = ''
}

function confirmReject() {
  if (!rejectingReq.value) return
  const req = rejectingReq.value
  rejectRentalRequest(req.id, rejectComment.value)
  refreshRequests()
  success.value = `Заявка от «${req.student_name}» отклонена`
  closeRejectModal()
}

function dismissMyRequest(id: string) {
  removeRentalRequest(id)
  refreshRequests()
}

async function markReturned(rental: Rental) {
  savingId.value = rental.id
  error.value = ''
  success.value = ''
  try {
    const today = getTodayIso()
    await http.patch(`/rentals/${rental.id}`, { returned: today })
    rental.returned = today
    success.value = 'Возврат инструмента оформлен'
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Ошибка возврата')
  } finally {
    savingId.value = null
  }
}

async function removeRental(rental: Rental) {
  if (!confirm(`Удалить запись аренды #${rental.id}?`)) return
  savingId.value = rental.id
  error.value = ''
  success.value = ''
  try {
    await http.delete(`/rentals/${rental.id}`)
    rentals.value = rentals.value.filter((r) => r.id !== rental.id)
    success.value = 'Запись аренды удалена'
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось удалить запись')
  } finally {
    savingId.value = null
  }
}
</script>

<template>
  <div class="page container">
    <div class="admin-head">
      <h1>{{ isStudent ? 'Мои аренды' : 'Журнал аренд' }}</h1>
      <RouterLink v-if="isAdmin" to="/rentals/create" class="btn btn-primary">
        + Выдать инструмент
      </RouterLink>
      <RouterLink v-else-if="isStudent" to="/rentals" class="btn btn-primary">
        + Оформить аренду
      </RouterLink>
    </div>

    <p v-if="error" class="alert alert-error">{{ error }}</p>
    <p v-if="success" class="alert alert-success">{{ success }}</p>

    <section v-if="isAdmin && pendingRequests.length" class="panel" style="margin-bottom: 20px;">
      <h2>Заявки на одобрение ({{ pendingRequests.length }})</h2>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Ученик</th>
              <th>Инструмент</th>
              <th>Дата выдачи</th>
              <th>Срок</th>
              <th>Стоимость</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="req in pendingRequests" :key="req.id">
              <td>{{ req.student_name }}</td>
              <td>{{ req.instrument_name }}</td>
              <td>{{ formatDateRu(req.taken) }}</td>
              <td>
                {{ req.months }} мес.
                <div class="muted">до {{ formatDueDateRu(req.taken, req.months) }}</div>
              </td>
              <td>
                <span v-if="isBeneficiaryUser(req.user_id)" class="rental-free">
                  0 ₽ (льгота)
                </span>
                <strong v-else>
                  {{ formatMoney(getRentalTotalPrice(req.instrument_type, req.months, false)) }}
                </strong>
              </td>
              <td class="table-actions">
                <button
                  type="button"
                  class="btn btn-sm btn-primary"
                  :disabled="processingReqId === req.id"
                  @click="approveRequest(req)"
                >
                  Одобрить
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-danger"
                  :disabled="processingReqId === req.id"
                  @click="openRejectModal(req)"
                >
                  Отклонить
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="isStudent && myRequests.length" class="panel" style="margin-bottom: 20px;">
      <h2>Заявки на проверке у администратора</h2>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Инструмент</th>
              <th>Дата выдачи</th>
              <th>Срок</th>
              <th>Статус</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="req in myRequests" :key="req.id">
              <td>{{ req.instrument_name }}</td>
              <td>{{ formatDateRu(req.taken) }}</td>
              <td>{{ req.months }} мес.</td>
              <td>
                <span
                  :class="[
                    'rental-badge',
                    req.status === 'pending' ? 'rental-badge--warn' : 'rental-badge--danger',
                  ]"
                >
                  {{ req.status === 'pending' ? 'Ожидает одобрения' : 'Отклонена' }}
                </span>
                <div
                  v-if="req.status === 'rejected' && req.reject_comment"
                  class="muted"
                  style="margin-top: 4px;"
                >
                  Комментарий: {{ req.reject_comment }}
                </div>
              </td>
              <td class="table-actions">
                <button
                  v-if="req.status === 'rejected'"
                  type="button"
                  class="btn btn-sm"
                  @click="dismissMyRequest(req.id)"
                >
                  Скрыть
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="!loading && !error" class="schedule-bar">
      <div class="view-switch">
        <button
          v-if="!isStudent"
          type="button"
          :class="['btn', 'btn-sm', { 'btn-primary': activeTab === 'all' }]"
          @click="activeTab = 'all'"
        >
          Все ({{ visibleRentals.length }})
        </button>
        <button
          type="button"
          :class="['btn', 'btn-sm', { 'btn-primary': activeTab === 'current' }]"
          @click="activeTab = 'current'"
        >
          Текущие ({{ currentRentals.length }})
        </button>
        <button
          type="button"
          :class="['btn', 'btn-sm', { 'btn-primary': activeTab === 'past' }]"
          @click="activeTab = 'past'"
        >
          Предыдущие ({{ pastRentals.length }})
        </button>
      </div>

      <p class="muted schedule-summary">
        На руках: <strong>{{ currentRentals.length }}</strong> · Сумма активных аренд:
        <strong>{{ formatMoney(totalActivePrice) }}</strong>
      </p>
    </div>

    <p v-if="loading" class="muted">Загрузка…</p>

    <div v-else-if="tabRentals.length" class="panel table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>Инструмент</th>
            <th v-if="!isStudent">Ученик</th>
            <th>Выдан</th>
            <th>Месяцев</th>
            <th>Возврат</th>
            <th>Срок</th>
            <th>Стоимость</th>
            <th v-if="isAdmin"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in tabRentals" :key="r.id">
            <td>{{ r.instrument?.name || `Инструмент #${r.instrument_id}` }}</td>
            <td v-if="!isStudent">
              {{ formatFio(r.student?.user) || `Ученик #${r.student_id}` }}
            </td>
            <td>{{ formatDateRu(r.taken) }}</td>
            <td>{{ getRentalMonths(r.id) }} мес.</td>
            <td>
              <span v-if="r.returned">{{ formatDateRu(r.returned) }}</span>
              <span v-else class="stock">На руках</span>
            </td>
            <td>
              <span
                v-if="!r.returned"
                :class="[
                  'rental-badge',
                  `rental-badge--${getReturnCountdown(r.taken, r.returned, getRentalMonths(r.id)).tone}`,
                ]"
              >
                {{ getReturnCountdown(r.taken, r.returned, getRentalMonths(r.id)).text }}
              </span>
              <span v-else>{{ calcRentalDays(r.taken, r.returned) }} дн.</span>
            </td>
            <td>
              <span v-if="isBeneficiaryUser(r.student?.user_id)" class="rental-free">
                0 ₽ (льгота)
              </span>
              <template v-else>
                <strong>
                  {{ formatMoney(getRentalTotalPrice(r.instrument?.type, getRentalMonths(r.id), false)) }}
                </strong>
                <div v-if="getRentalMonths(r.id) > 1" class="muted">
                  {{ formatMoney(getRentalPrice(r.instrument?.type, false)) }} × {{ getRentalMonths(r.id) }} мес.
                </div>
              </template>
            </td>
            <td v-if="isAdmin" class="table-actions">
              <button
                v-if="!r.returned"
                type="button"
                class="btn btn-sm btn-primary"
                :disabled="savingId === r.id"
                @click="markReturned(r)"
              >
                Вернуть
              </button>
              <button
                type="button"
                class="btn btn-sm btn-danger"
                :disabled="savingId === r.id"
                @click="removeRental(r)"
              >
                Удалить
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-else-if="!error" class="empty">
      {{
        activeTab === 'current'
          ? 'Текущих аренд пока нет.'
          : activeTab === 'past'
            ? 'Предыдущих аренд пока нет.'
            : isTeacher
              ? 'Аренд у ваших учеников пока нет.'
              : 'Записей об аренде пока нет.'
      }}
    </p>

    <div
      v-if="rejectingReq"
      class="modal-backdrop"
      @click.self="closeRejectModal"
    >
      <form class="panel modal-panel form" @submit.prevent="confirmReject">
        <div class="modal-head">
          <h2>Отклонить заявку</h2>
          <button type="button" class="btn btn-sm" @click="closeRejectModal">✕</button>
        </div>

        <p class="muted">
          Ученик: <strong>{{ rejectingReq.student_name }}</strong><br />
          Инструмент: <strong>{{ rejectingReq.instrument_name }}</strong>
        </p>

        <label class="field">
          Комментарий для ученика (необязательно)
          <textarea
            v-model="rejectComment"
            rows="3"
            class="input"
            placeholder="Например: инструмент зарезервирован или выберите другую дату"
          />
        </label>

        <div class="form-actions">
          <button type="submit" class="btn btn-danger">Отклонить заявку</button>
          <button type="button" class="btn" @click="closeRejectModal">Отмена</button>
        </div>
      </form>
    </div>
  </div>
</template>