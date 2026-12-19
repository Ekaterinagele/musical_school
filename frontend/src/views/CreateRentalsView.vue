<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import http from '../api/http'
import { getInstruments } from '../api/catalog'
import { useAuthStore } from '../stores/auth'
import type { Instrument, Rental, Student } from '../types/api'
import { getErrorMessage } from '../utils/errors'
import {
  addRentalRequest,
  formatMoney,
  getBaseRentalPrice,
  getDueDate,
  getRentalRequests,
  getRentalTotalPrice,
  isBeneficiaryUser,
  setRentalMonths,
  type RentalRequest,
} from '../utils/rentals'

const MONTH_NAMES = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

function formatRuDate(year: number, monthIndex: number, day: number): string {
  const dd = String(day).padStart(2, '0')
  const mm = String(monthIndex + 1).padStart(2, '0')
  return `${dd}.${mm}.${year}`
}

function getTodayRu(): string {
  const now = new Date()
  return formatRuDate(now.getFullYear(), now.getMonth(), now.getDate())
}

function parseRuDate(dateStr: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(dateStr.trim())
  if (!match) return null

  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null

  const check = new Date(year, month - 1, day)
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null
  }
  return { year, month, day }
}

function toIsoDate(dateStr: string): string | null {
  const d = parseRuDate(dateStr)
  if (!d) return null
  const mm = String(d.month).padStart(2, '0')
  const dd = String(d.day).padStart(2, '0')
  return `${d.year}-${mm}-${dd}`
}

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const instruments = ref<Instrument[]>([])
const students = ref<Student[]>([])
const rentals = ref<Rental[]>([])
const requests = ref<RentalRequest[]>([])
const months = ref(1)
const submitted = ref(false)
const loading = ref(false)
const error = ref('')

const currentUserId = computed(() => (auth.user as { id?: number } | null)?.id ?? null)
const isAdmin = computed(() => auth.user?.role === 'Администратор')
const isStudent = computed(() => auth.user?.role === 'Ученик')

const form = reactive<{
  student_id: number | null
  instrument_id: number
  taken: string
  returned: string | null
}>({
  student_id: null,
  instrument_id: 1,
  taken: getTodayRu(),
  returned: null,
})

// Календарь
const dateBoxRef = ref<HTMLElement | null>(null)
const showCalendar = ref(false)
const now = new Date()
const calYear = ref(now.getFullYear())
const calMonth = ref(now.getMonth())

function toggleCalendar() {
  if (!showCalendar.value) {
    const parsed = parseRuDate(form.taken)
    if (parsed) {
      calYear.value = parsed.year
      calMonth.value = parsed.month - 1
    }
  }
  showCalendar.value = !showCalendar.value
}

function prevMonth() {
  if (calMonth.value === 0) {
    calMonth.value = 11
    calYear.value -= 1
  } else {
    calMonth.value -= 1
  }
}

function nextMonth() {
  if (calMonth.value === 11) {
    calMonth.value = 0
    calYear.value += 1
  } else {
    calMonth.value += 1
  }
}

function selectDay(dateStr: string) {
  form.taken = dateStr
  showCalendar.value = false
}

function selectToday() {
  const today = new Date()
  calYear.value = today.getFullYear()
  calMonth.value = today.getMonth()
  form.taken = getTodayRu()
  showCalendar.value = false
}

function handleOutsideClick(e: MouseEvent) {
  if (showCalendar.value && dateBoxRef.value && !dateBoxRef.value.contains(e.target as Node)) {
    showCalendar.value = false
  }
}

const calendarCells = computed(() => {
  const firstDay = new Date(calYear.value, calMonth.value, 1)
  const offset = (firstDay.getDay() + 6) % 7
  const daysInMonth = new Date(calYear.value, calMonth.value + 1, 0).getDate()
  const todayStr = getTodayRu()

  const cells: Array<{
    key: string
    day: number | null
    dateStr: string
    isSelected: boolean
    isToday: boolean
  }> = []

  for (let i = 0; i < offset; i++) {
    cells.push({ key: `empty-${i}`, day: null, dateStr: '', isSelected: false, isToday: false })
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = formatRuDate(calYear.value, calMonth.value, day)
    cells.push({
      key: dateStr,
      day,
      dateStr,
      isSelected: form.taken === dateStr,
      isToday: dateStr === todayStr,
    })
  }

  return cells
})

function studentLabel(s: Student): string {
  return s.user
    ? [s.user.lastname, s.user.firstname, s.user.middlename].filter(Boolean).join(' ')
    : `Ученик #${s.id}`
}

const selectedStudent = computed(
  () => students.value.find((s) => s.id === form.student_id) ?? null,
)

const studentFioDisplay = computed(() => {
  if (selectedStudent.value) {
    return studentLabel(selectedStudent.value)
  }
  return auth.fullName || auth.user?.username || 'Текущий ученик'
})

const targetUserId = computed(() =>
  isStudent.value ? currentUserId.value : (selectedStudent.value?.user_id ?? null),
)

const existingActiveRental = computed(() => {
  const sid = form.student_id
  const uid = targetUserId.value
  if (sid === null && uid === null) return null

  return (
    rentals.value.find(
      (r) =>
        !r.returned &&
        ((sid !== null && r.student_id === sid) ||
          (uid !== null && r.student?.user_id === uid)),
    ) ?? null
  )
})

const existingPendingRequest = computed(() => {
  const sid = form.student_id
  const uid = targetUserId.value
  if (sid === null && uid === null) return null

  return (
    requests.value.find(
      (req) =>
        req.status === 'pending' &&
        ((sid !== null && req.student_id === sid) ||
          (uid !== null && req.user_id === uid)),
    ) ?? null
  )
})

const twoInstrumentsError = computed(() => {
  if (existingActiveRental.value) {
    const instName =
      existingActiveRental.value.instrument?.name ||
      `Инструмент #${existingActiveRental.value.instrument_id}`
    return isStudent.value
      ? `Нельзя иметь два инструмента одновременно: у вас уже есть «${instName}» на руках. Сначала верните текущий инструмент.`
      : `Нельзя иметь два инструмента одновременно: у этого ученика уже есть «${instName}» на руках.`
  }

  if (existingPendingRequest.value) {
    return `Нельзя иметь два инструмента одновременно: уже отправлена заявка на «${existingPendingRequest.value.instrument_name}» (ожидает одобрения администратора).`
  }

  return ''
})

const selectedInstrument = computed(
  () => instruments.value.find((i) => i.id === form.instrument_id) ?? null,
)

const isBeneficiary = computed(() => isBeneficiaryUser(targetUserId.value))

const pricePerMonth = computed(() => getBaseRentalPrice(selectedInstrument.value?.type))

const totalPrice = computed(() =>
  getRentalTotalPrice(selectedInstrument.value?.type, months.value, isBeneficiary.value),
)

const dueDateText = computed(() => {
  const iso = toIsoDate(form.taken)
  if (!iso) return '—'
  const due = getDueDate(`${iso}T00:00:00`, months.value)
  return due ? formatRuDate(due.getFullYear(), due.getMonth(), due.getDate()) : '—'
})

type FormErrors = Partial<Record<'student_id' | 'instrument_id' | 'taken' | 'months', string>>

function validate(): FormErrors {
  const result: FormErrors = {}
  if (isAdmin.value && (!form.student_id || form.student_id < 1)) {
    result.student_id = 'Выберите ученика'
  }
  if (!form.instrument_id || form.instrument_id < 1) {
    result.instrument_id = 'Выберите инструмент'
  }
  if (!parseRuDate(form.taken)) {
    result.taken = 'Укажите дату в формате ДД.ММ.ГГГГ'
  }
  if (!months.value || months.value < 1 || months.value > 24) {
    result.months = 'Укажите срок от 1 до 24 месяцев'
  }
  return result
}

const errors = computed<FormErrors>(() => (submitted.value ? validate() : {}))

onMounted(async () => {
  document.addEventListener('click', handleOutsideClick)
  requests.value = getRentalRequests()

  const [instRes, studRes, rentRes] = await Promise.allSettled([
    getInstruments({ limit: 100 }),
    http.get<Student[]>('/student'),
    http.get<Rental[]>('/rentals'),
  ])

  if (instRes.status === 'fulfilled') {
    instruments.value = instRes.value.items
  }

  if (studRes.status === 'fulfilled') {
    students.value = studRes.value.data
  }

  if (rentRes.status === 'fulfilled') {
    rentals.value = rentRes.value.data
  }

  if (isStudent.value && currentUserId.value) {
    const myStudent = students.value.find((s) => s.user_id === currentUserId.value)
    form.student_id = myStudent ? myStudent.id : null
  } else if (students.value[0]) {
    form.student_id = students.value[0].id
  }

  const id = Number(route.query.instrumentId)
  if (id && !Number.isNaN(id)) {
    form.instrument_id = id
  } else {
    const target =
      instruments.value.find((i) => i.status === 'В наличии') ?? instruments.value[0]
    if (target) {
      form.instrument_id = target.id
    }
  }
})

onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
})

async function submit() {
  submitted.value = true
  error.value = ''

  if (twoInstrumentsError.value) {
    error.value = twoInstrumentsError.value
    return
  }

  if (Object.keys(validate()).length > 0) {
    return
  }

  const takenIso = toIsoDate(form.taken)
  if (!takenIso) return

  loading.value = true
  try {
    if (isAdmin.value) {
      const res = await http.post<Rental>('/rentals', {
        student_id: form.student_id,
        instrument_id: form.instrument_id,
        taken: takenIso,
        returned: null,
      })
      if (res.data?.id) {
        setRentalMonths(res.data.id, months.value)
      }
      router.push('/rentals/list')
    } else {
      addRentalRequest({
        student_id: form.student_id,
        user_id: currentUserId.value,
        student_name: studentFioDisplay.value,
        instrument_id: form.instrument_id,
        instrument_name: selectedInstrument.value?.name || `Инструмент #${form.instrument_id}`,
        instrument_type: selectedInstrument.value?.type || '',
        taken: takenIso,
        months: months.value,
      })
      router.push({ path: '/rentals/list', query: { requested: '1' } })
    }
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Ошибка аренды')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="page container auth-page">
    <form class="panel form" novalidate @submit.prevent="submit">
      <h1>Оформить аренду</h1>
      <p v-if="twoInstrumentsError" class="alert alert-error">{{ twoInstrumentsError }}</p>
      <p v-else-if="error" class="alert alert-error">{{ error }}</p>

      <label v-if="isStudent" class="field">
        Ученик (ФИО)
        <input :value="studentFioDisplay" type="text" class="input" disabled />
      </label>

      <label v-else-if="students.length > 0" class="field">
        Ученик (ФИО)
        <select
          v-model.number="form.student_id"
          class="input"
          :class="{ invalid: errors.student_id }"
        >
          <option v-for="s in students" :key="s.id" :value="s.id">
            {{ studentLabel(s) }}
          </option>
        </select>
        <span v-if="errors.student_id" class="field-error">{{ errors.student_id }}</span>
      </label>

      <label v-else class="field">
        Ученик
        <input :value="studentFioDisplay" type="text" class="input" disabled />
      </label>

      <label v-if="instruments.length > 0" class="field">
        Инструмент
        <select
          v-model.number="form.instrument_id"
          class="input"
          :class="{ invalid: errors.instrument_id }"
        >
          <option v-for="inst in instruments" :key="inst.id" :value="inst.id">
            {{ inst.name }} ({{ inst.type }}) — {{ inst.status }}
          </option>
        </select>
        <span v-if="errors.instrument_id" class="field-error">{{ errors.instrument_id }}</span>
      </label>

      <label v-else class="field">
        ID Инструмента
        <input
          v-model.number="form.instrument_id"
          type="number"
          min="1"
          class="input"
          :class="{ invalid: errors.instrument_id }"
        />
        <span v-if="errors.instrument_id" class="field-error">{{ errors.instrument_id }}</span>
      </label>

      <div class="form-row">
        <div ref="dateBoxRef" class="field picker-wrap">
          <label for="rental-taken">Дата выдачи</label>
          <div class="picker-input-wrap">
            <input
              id="rental-taken"
              v-model="form.taken"
              type="text"
              maxlength="10"
              placeholder="16.12.2026"
              class="input"
              :class="{ invalid: errors.taken }"
              @focus="toggleCalendar"
            />
            <button
              type="button"
              class="picker-icon-btn"
              title="Открыть календарь"
              @click="toggleCalendar"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </button>
          </div>
          <span v-if="errors.taken" class="field-error">{{ errors.taken }}</span>

          <div v-if="showCalendar" class="picker-popover cal-popover">
            <div class="cal-header">
              <button type="button" class="btn btn-sm" @click="prevMonth">‹</button>
              <span>{{ MONTH_NAMES[calMonth] }} {{ calYear }}</span>
              <button type="button" class="btn btn-sm" @click="nextMonth">›</button>
            </div>
            <div class="cal-grid">
              <div v-for="wd in WEEKDAYS" :key="wd" class="cal-weekday">{{ wd }}</div>
              <template v-for="cell in calendarCells" :key="cell.key">
                <span v-if="cell.day === null"></span>
                <button
                  v-else
                  type="button"
                  :class="['cal-day', { selected: cell.isSelected, today: cell.isToday }]"
                  @click="selectDay(cell.dateStr)"
                >
                  {{ cell.day }}
                </button>
              </template>
            </div>
            <div class="cal-footer">
              <button type="button" class="btn btn-sm" @click="selectToday">Сегодня</button>
            </div>
          </div>
        </div>

        <label class="field">
          Срок (месяцев)
          <input
            v-model.number="months"
            type="number"
            min="1"
            max="24"
            class="input"
            :class="{ invalid: errors.months }"
          />
          <span v-if="errors.months" class="field-error">{{ errors.months }}</span>
        </label>
      </div>

      <div class="rental-calc">
        <div>Тариф: <strong>{{ formatMoney(pricePerMonth) }} / мес.</strong></div>
        <div>Сдать до: <strong>{{ dueDateText }}</strong></div>
        <div>
          Итого к оплате:
          <strong v-if="isBeneficiary" class="rental-free">0 ₽ (льгота)</strong>
          <strong v-else>{{ formatMoney(totalPrice) }}</strong>
          <span v-if="!isBeneficiary" class="muted"> (льготникам — бесплатно)</span>
        </div>
      </div>

      <div class="form-actions">
        <button
          class="btn btn-primary"
          type="submit"
          :disabled="loading || Boolean(twoInstrumentsError)"
        >
          {{
            loading
              ? 'Отправка…'
              : isAdmin
                ? 'Выдать инструмент'
                : 'Отправить на одобрение'
          }}
        </button>
        <RouterLink to="/rentals" class="btn">Отмена</RouterLink>
      </div>
    </form>
  </div>
</template>