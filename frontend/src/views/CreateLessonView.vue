<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import http from '../api/http'
import { getInstruments, getTeachers } from '../api/catalog'
import type { Instrument, Lesson, Student, Teacher } from '../types/api'
import { getErrorMessage } from '../utils/errors'

const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',]
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55']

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

function parseClock(timeStr: string): { hour: number; minute: number } | null {
  const match = /^(\d{2}):(\d{2})$/.exec(timeStr.trim())
  if (!match) return null

  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null
  return { hour, minute }
}

function toIsoDateTime(dateStr: string, timeStr: string): string | null {
  const d = parseRuDate(dateStr)
  const t = parseClock(timeStr)
  if (!d || !t) return null

  const mm = String(d.month).padStart(2, '0')
  const dd = String(d.day).padStart(2, '0')
  const hh = String(t.hour).padStart(2, '0')
  const min = String(t.minute).padStart(2, '0')
  return `${d.year}-${mm}-${dd}T${hh}:${min}`
}

const route = useRoute()
const router = useRouter()

const lessonId = computed(() => {
  const id = Number(route.params.id)
  return id && !Number.isNaN(id) ? id : null
})
const isEdit = computed(() => lessonId.value !== null)

const instruments = ref<Instrument[]>([])
const teachers = ref<Teacher[]>([])
const students = ref<Student[]>([])
const submitted = ref(false)
const loading = ref(false)
const pageLoading = ref(false)
const error = ref('')

const form = reactive<{
  teacher_id: number
  student_id: number
  instrument_id: number | null
  date: string
  clock: string
  duration: number
}>({
  teacher_id: 1,
  student_id: 1,
  instrument_id: 1,
  date: getTodayRu(),
  clock: '12:00',
  duration: 60,
})

const dateBoxRef = ref<HTMLElement | null>(null)
const timeBoxRef = ref<HTMLElement | null>(null)
const showCalendar = ref(false)
const showTimePicker = ref(false)

const now = new Date()
const calYear = ref(now.getFullYear())
const calMonth = ref(now.getMonth())

function toggleCalendar() {
  showTimePicker.value = false
  if (!showCalendar.value) {
    const parsed = parseRuDate(form.date)
    if (parsed) {
      calYear.value = parsed.year
      calMonth.value = parsed.month - 1
    }
  }
  showCalendar.value = !showCalendar.value
}

function toggleTimePicker() {
  showCalendar.value = false
  showTimePicker.value = !showTimePicker.value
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
  form.date = dateStr
  showCalendar.value = false
}

function selectToday() {
  const today = new Date()
  calYear.value = today.getFullYear()
  calMonth.value = today.getMonth()
  form.date = getTodayRu()
  showCalendar.value = false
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
      isSelected: form.date === dateStr,
      isToday: dateStr === todayStr,
    })
  }

  return cells
})

const selectedHour = computed(() => {
  const parsed = parseClock(form.clock)
  return parsed ? String(parsed.hour).padStart(2, '0') : '12'
})

const selectedMinute = computed(() => {
  const parsed = parseClock(form.clock)
  return parsed ? String(parsed.minute).padStart(2, '0') : '00'
})

function pickHour(hour: string) {
  form.clock = `${hour}:${selectedMinute.value}`
}

function pickMinute(minute: string) {
  form.clock = `${selectedHour.value}:${minute}`
  showTimePicker.value = false
}

function handleOutsideClick(e: MouseEvent) {
  const target = e.target as Node
  if (showCalendar.value && dateBoxRef.value && !dateBoxRef.value.contains(target)) {
    showCalendar.value = false
  }
  if (showTimePicker.value && timeBoxRef.value && !timeBoxRef.value.contains(target)) {
    showTimePicker.value = false
  }
}

type FormErrors = Partial<Record<keyof typeof form, string>>

function validate(): FormErrors {
  const result: FormErrors = {}
  if (!form.teacher_id || form.teacher_id < 1) {
    result.teacher_id = 'Выберите преподавателя'
  }
  if (!form.student_id || form.student_id < 1) {
    result.student_id = 'Выберите ученика'
  }
  if (form.instrument_id !== null && form.instrument_id < 1) {
    result.instrument_id = 'Выберите корректный инструмент'
  }
  if (!parseRuDate(form.date)) {
    result.date = 'Укажите дату в формате ДД.ММ.ГГГГ'
  }
  if (!parseClock(form.clock)) {
    result.clock = 'Укажите время в формате ЧЧ:ММ (24ч)'
  }
  if (!form.duration || form.duration < 15) {
    result.duration = 'Длительность не менее 15 минут'
  }
  return result
}

const errors = computed<FormErrors>(() => (submitted.value ? validate() : {}))

function teacherLabel(t: Teacher): string {
  const fio = t.user
    ? [t.user.lastname, t.user.firstname, t.user.middlename].filter(Boolean).join(' ')
    : `Преподаватель #${t.id}`
  const years = t.years ? `, стаж ${t.years} лет` : ''
  return `${fio} (${t.subject}${years})`
}

function studentLabel(s: Student): string {
  return s.user
    ? [s.user.lastname, s.user.firstname, s.user.middlename].filter(Boolean).join(' ')
    : `Ученик #${s.id}`
}

function fillFromLesson(lesson: Lesson) {
  form.teacher_id = lesson.teacher_id
  form.student_id = lesson.student_id
  form.instrument_id = lesson.instrument_id
  form.duration = lesson.duration || 60

  const normalized =
    lesson.time.includes(' ') && !lesson.time.includes('T')
      ? lesson.time.replace(' ', 'T')
      : lesson.time
  const d = new Date(normalized)
  if (!Number.isNaN(d.getTime())) {
    form.date = formatRuDate(d.getFullYear(), d.getMonth(), d.getDate())
    calYear.value = d.getFullYear()
    calMonth.value = d.getMonth()
    form.clock = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }
}

onMounted(async () => {
  document.addEventListener('click', handleOutsideClick)

  const [instRes, teachRes, studRes] = await Promise.allSettled([
    getInstruments({ limit: 100 }),
    getTeachers(),
    http.get<Student[]>('/student'),
  ])

    if (instRes.status === 'fulfilled') {
      instruments.value = instRes.value.items
      const firstInstrument = instruments.value[0]
      if (!isEdit.value && firstInstrument) {
        form.instrument_id = firstInstrument.id
      }
    }

    if (teachRes.status === 'fulfilled') {
      teachers.value = teachRes.value
      const firstTeacher = teachers.value[0]
      if (!isEdit.value && firstTeacher) {
        form.teacher_id = firstTeacher.id
      }
    }

    if (studRes.status === 'fulfilled') {
      students.value = studRes.value.data
      const firstStudent = students.value[0]
      if (!isEdit.value && firstStudent) {
        form.student_id = firstStudent.id
      }
    }
    if (lessonId.value) {
      pageLoading.value = true
      try {
        const res = await http.get<Lesson>(`/lessons/${lessonId.value}`)
        fillFromLesson(res.data)
      } catch (e: unknown) {
        error.value = getErrorMessage(e, 'Занятие не найдено')
      } finally {
        pageLoading.value = false
      }
    }
})


onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
})

async function submit() {
  submitted.value = true
  error.value = ''
  if (Object.keys(validate()).length > 0) {
    return
  }

  const isoTime = toIsoDateTime(form.date, form.clock)
  if (!isoTime) return

  const payload = {
    teacher_id: form.teacher_id,
    student_id: form.student_id,
    instrument_id: form.instrument_id,
    time: isoTime,
    duration: form.duration,
  }

  loading.value = true
  try {
    if (lessonId.value) {
      await http.patch(`/lessons/${lessonId.value}`, payload)
    } else {
      await http.post('/lessons', payload)
    }
    router.push('/lessons')
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Ошибка сохранения')
  } finally {
    loading.value = false
  }
}

async function removeCurrentLesson() {
  if (!lessonId.value || !confirm('Удалить это занятие?')) return
  loading.value = true
  error.value = ''
  try {
    await http.delete(`/lessons/${lessonId.value}`)
    router.push('/lessons')
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось удалить занятие')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="page container auth-page">
    <p v-if="pageLoading" class="muted">Загрузка занятия…</p>

    <form v-else class="panel form" novalidate @submit.prevent="submit">
      <h1>{{ isEdit ? `Редактировать занятие` : 'Добавить занятие' }}</h1>
      <p v-if="error" class="alert alert-error">{{ error }}</p>

      <div class="form-row">
        <label v-if="teachers.length > 0" class="field">
          Преподаватель и предмет
          <select
            v-model.number="form.teacher_id"
            class="input"
            :class="{ invalid: errors.teacher_id }"
          >
            <option v-for="t in teachers" :key="t.id" :value="t.id">
              {{ teacherLabel(t) }}
            </option>
          </select>
          <span v-if="errors.teacher_id" class="field-error">{{ errors.teacher_id }}</span>
        </label>

        <label v-else class="field">
          ID Преподавателя
          <input
            v-model.number="form.teacher_id"
            type="number"
            min="1"
            class="input"
            :class="{ invalid: errors.teacher_id }"
          />
          <span v-if="errors.teacher_id" class="field-error">{{ errors.teacher_id }}</span>
        </label>

        <label v-if="students.length > 0" class="field">
          Ученик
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
          ID Ученика
          <input
            v-model.number="form.student_id"
            type="number"
            min="1"
            class="input"
            :class="{ invalid: errors.student_id }"
          />
          <span v-if="errors.student_id" class="field-error">{{ errors.student_id }}</span>
        </label>
      </div>

      <label v-if="instruments.length > 0" class="field">
        Инструмент
        <select
          v-model="form.instrument_id"
          class="input"
          :class="{ invalid: errors.instrument_id }"
        >
          <option :value="null">Без инструмента</option>
          <option v-for="inst in instruments" :key="inst.id" :value="inst.id">
            {{ inst.name }} ({{ inst.type }})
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
          <label for="lesson-date">Дата</label>
          <div class="picker-input-wrap">
            <input
              id="lesson-date"
              v-model="form.date"
              type="text"
              maxlength="10"
              placeholder="21.12.2026"
              class="input"
              :class="{ invalid: errors.date }"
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
          <span v-if="errors.date" class="field-error">{{ errors.date }}</span>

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

        <div ref="timeBoxRef" class="field picker-wrap">
          <label for="lesson-time">Время</label>
          <div class="picker-input-wrap">
            <input
              id="lesson-time"
              v-model="form.clock"
              type="text"
              maxlength="5"
              placeholder="14:30"
              class="input"
              :class="{ invalid: errors.clock }"
              @focus="toggleTimePicker"
            />
            <button
              type="button"
              class="picker-icon-btn"
              title="Выбрать время"
              @click="toggleTimePicker"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="9" />
                <polyline points="12 7 12 12 15 14" />
              </svg>
            </button>
          </div>
          <span v-if="errors.clock" class="field-error">{{ errors.clock }}</span>

          <div v-if="showTimePicker" class="picker-popover time-popover">
            <div class="time-columns">
              <div>
                <div class="time-col-title">Часы</div>
                <div class="time-list">
                  <button
                    v-for="h in HOURS"
                    :key="h"
                    type="button"
                    :class="['time-option', { selected: h === selectedHour }]"
                    @click="pickHour(h)"
                  >
                    {{ h }}
                  </button>
                </div>
              </div>
              <div>
                <div class="time-col-title">Минуты</div>
                <div class="time-list">
                  <button
                    v-for="m in MINUTES"
                    :key="m"
                    type="button"
                    :class="['time-option', { selected: m === selectedMinute }]"
                    @click="pickMinute(m)"
                  >
                    {{ m }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <label class="field">
        Длительность (мин)
        <input
          v-model.number="form.duration"
          type="number"
          min="15"
          step="5"
          class="input"
          :class="{ invalid: errors.duration }"
        />
        <span v-if="errors.duration" class="field-error">{{ errors.duration }}</span>
      </label>

      <div class="form-actions">
        <button class="btn btn-primary" type="submit" :disabled="loading">
          {{ loading ? 'Сохранение…' : isEdit ? 'Сохранить изменения' : 'Создать занятие' }}
        </button>
        <button
          v-if="isEdit"
          type="button"
          class="btn btn-danger"
          :disabled="loading"
          @click="removeCurrentLesson"
        >
          Удалить
        </button>
        <RouterLink to="/lessons" class="btn">Отмена</RouterLink>
      </div>
    </form>
  </div>
</template>