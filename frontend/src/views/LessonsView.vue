<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import http from '@/api/http'
import { getLessons } from '@/api/catalog'
import { useAuthStore } from '@/stores/auth'
import type { Lesson, UserShort } from '@/types/api'
import { getErrorMessage } from '@/utils/errors'
import {
  getLessonComment,
  getLessonHomework,
  isHomeworkDone,
  removeLessonComment,
  setLessonComment,
  setLessonHomework,
} from '@/utils/lessons'

interface TimeSlot {
  startMinutes: number
  startLabel: string
  endLabel: string
}

const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль',
  'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',]
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
const DAY_NAMES = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота','Воскресенье',]
const DEFAULT_HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18]

const auth = useAuthStore()
const router = useRouter()
const lessons = ref<Lesson[]>([])
const loading = ref(true)
const deletingId = ref<number | null>(null)
const error = ref('')
const weekStart = ref(getMonday(new Date()))

const calBoxRef = ref<HTMLElement | null>(null)
const showCalendar = ref(false)
const calYear = ref(weekStart.value.getFullYear())
const calMonth = ref(weekStart.value.getMonth())

const selectedLesson = ref<Lesson | null>(null)
const noteSaved = ref(false)
const noteForm = reactive({
  homework: '',
  comment: '',
})

const canManage = computed(
  () => auth.user?.role === 'Администратор' || auth.user?.role === 'Преподаватель',
)

function getMonday(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return d
}

function parseLessonDate(timeStr: string): Date | null {
  const normalized =
    timeStr.includes(' ') && !timeStr.includes('T') ? timeStr.replace(' ', 'T') : timeStr
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDayDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yy = String(date.getFullYear()).slice(-2)
  return `${dd}.${mm}.${yy}`
}

function formatFullDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  return `${dd}.${mm}.${date.getFullYear()}`
}

function formatLessonDateRu(timeStr: string): string {
  const d = parseLessonDate(timeStr)
  return d ? formatFullDate(d) : timeStr
}

function formatLessonRange(lesson: Lesson): string {
  const d = parseLessonDate(lesson.time)
  if (!d) return ''
  const start = d.getHours() * 60 + d.getMinutes()
  const end = start + (lesson.duration || 60)
  return `${formatMinutes(start)}–${formatMinutes(end)}`
}

function formatMinutes(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440
  const hh = String(Math.floor(normalized / 60)).padStart(2, '0')
  const mm = String(normalized % 60).padStart(2, '0')
  return `${hh}.${mm}`
}

function toggleCalendar() {
  if (!showCalendar.value) {
    calYear.value = weekStart.value.getFullYear()
    calMonth.value = weekStart.value.getMonth()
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

function selectWeekByDay(day: number) {
  weekStart.value = getMonday(new Date(calYear.value, calMonth.value, day))
  showCalendar.value = false
}

function selectCurrentWeek() {
  const monday = getMonday(new Date())
  weekStart.value = monday
  calYear.value = monday.getFullYear()
  calMonth.value = monday.getMonth()
  showCalendar.value = false
}

function handleOutsideClick(e: MouseEvent) {
  if (showCalendar.value && calBoxRef.value && !calBoxRef.value.contains(e.target as Node)) {
    showCalendar.value = false
  }
}

const weekRangeLabel = computed(() => {
  const start = weekStart.value
  const end = new Date(start)
  end.setDate(end.getDate() + 5)
  return `${formatFullDate(start)} – ${formatFullDate(end)}`
})

const calendarCells = computed(() => {
  const firstDay = new Date(calYear.value, calMonth.value, 1)
  const offset = (firstDay.getDay() + 6) % 7
  const daysInMonth = new Date(calYear.value, calMonth.value + 1, 0).getDate()
  const todayKey = toDateKey(new Date())

  const wStart = weekStart.value.getTime()
  const wEndDate = new Date(weekStart.value)
  wEndDate.setDate(wEndDate.getDate() + 6)
  const wEnd = wEndDate.getTime()

  const cells: Array<{
    key: string
    day: number | null
    inWeek: boolean
    isStart: boolean
    isToday: boolean
  }> = []

  for (let i = 0; i < offset; i++) {
    cells.push({ key: `empty-${i}`, day: null, inWeek: false, isStart: false, isToday: false })
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(calYear.value, calMonth.value, day)
    const ms = d.getTime()
    const key = toDateKey(d)
    cells.push({
      key,
      day,
      inWeek: ms >= wStart && ms <= wEnd,
      isStart: ms === wStart,
      isToday: key === todayKey,
    })
  }

  return cells
})

onMounted(async () => {
  document.addEventListener('click', handleOutsideClick)

  try {
    lessons.value = await getLessons()

    const currentStart = getMonday(new Date())
    const currentEnd = new Date(currentStart)
    currentEnd.setDate(currentEnd.getDate() + 7)

    const parsedDates = lessons.value
      .map((l) => parseLessonDate(l.time))
      .filter((d): d is Date => d !== null)
      .sort((a, b) => a.getTime() - b.getTime())

    const hasInCurrentWeek = parsedDates.some((d) => d >= currentStart && d < currentEnd)
    if (!hasInCurrentWeek) {
      const upcoming = parsedDates.find((d) => d >= currentStart) ?? parsedDates[0]
      if (upcoming) {
        weekStart.value = getMonday(upcoming)
      }
    }
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось загрузить расписание')
  } finally {
    loading.value = false
  }
})

onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
})

function openLessonModal(lesson: Lesson) {
  if (!auth.isAuthenticated) return
  selectedLesson.value = lesson
  noteSaved.value = false
  noteForm.homework = getLessonHomework(lesson.id)
  noteForm.comment = getLessonComment(lesson.id)
}

function closeModal() {
  selectedLesson.value = null
  noteSaved.value = false
}

function saveNotes() {
  if (!selectedLesson.value || !canManage.value) return
  setLessonHomework(selectedLesson.value.id, noteForm.homework)
  setLessonComment(selectedLesson.value.id, noteForm.comment)
  noteSaved.value = true
}

function editLesson(lesson: Lesson) {
  if (!canManage.value) return
  router.push({ name: 'lessons-edit', params: { id: lesson.id } })
}

async function removeLesson(lesson: Lesson) {
  if (!canManage.value || deletingId.value !== null) {
    return
  }
  if (!confirm(`Удалить занятие «${getSubjectName(lesson)}»?`)) {
    return
  }

  deletingId.value = lesson.id
  error.value = ''
  try {
    await http.delete(`/lessons/${lesson.id}`)
    removeLessonComment(lesson.id)
    lessons.value = lessons.value.filter((item) => item.id !== lesson.id)
    if (selectedLesson.value?.id === lesson.id) {
      selectedLesson.value = null
    }
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось удалить занятие')
  } finally {
    deletingId.value = null
  }
}

const weekDays = computed(() => {
  const start = weekStart.value
  const end = new Date(start)
  end.setDate(end.getDate() + 7)

  const hasSundayLesson = lessons.value.some((lesson) => {
    const d = parseLessonDate(lesson.time)
    return d !== null && d >= start && d < end && d.getDay() === 0
  })

  const count = hasSundayLesson ? 7 : 6
  return Array.from({ length: count }, (_, idx) => {
    const date = new Date(start)
    date.setDate(date.getDate() + idx)
    return {
      key: toDateKey(date),
      title: `${DAY_NAMES[idx]} (${formatDayDate(date)})`,
    }
  })
})

const weekLessons = computed(() => {
  const dayKeys = new Set(weekDays.value.map((d) => d.key))
  return lessons.value
    .map((lesson) => {
      const date = parseLessonDate(lesson.time)
      if (!date) return null
      const dayKey = toDateKey(date)
      if (!dayKeys.has(dayKey)) return null
      const startMinutes = date.getHours() * 60 + date.getMinutes()
      return { lesson, dayKey, startMinutes }
    })
    .filter(
      (item): item is { lesson: Lesson; dayKey: string; startMinutes: number } =>
        item !== null,
    )
})

const weekSummary = computed(() => {
  const list = weekLessons.value.map((i) => i.lesson)
  const totalMinutes = list.reduce((sum, l) => sum + (l.duration || 0), 0)
  const hours = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60
  const timeText = mins > 0 ? `${hours} ч ${mins} мин` : `${hours} ч`
  return { count: list.length, timeText }
})

const timeSlots = computed<TimeSlot[]>(() => {
  const slotsMap = new Map<number, TimeSlot>()
  const busyHours = new Set<number>()

  for (const item of weekLessons.value) {
    busyHours.add(Math.floor(item.startMinutes / 60))
    if (!slotsMap.has(item.startMinutes)) {
      const duration = item.lesson.duration || 60
      slotsMap.set(item.startMinutes, {
        startMinutes: item.startMinutes,
        startLabel: formatMinutes(item.startMinutes),
        endLabel: formatMinutes(item.startMinutes + duration),
      })
    }
  }

  for (const hour of DEFAULT_HOURS) {
    if (!busyHours.has(hour)) {
      const startMinutes = hour * 60
      slotsMap.set(startMinutes, {
        startMinutes,
        startLabel: formatMinutes(startMinutes),
        endLabel: formatMinutes(startMinutes + 60),
      })
    }
  }

  return Array.from(slotsMap.values()).sort((a, b) => a.startMinutes - b.startMinutes)
})

function getLessonsInCell(dayKey: string, startMinutes: number): Lesson[] {
  return weekLessons.value
    .filter((item) => item.dayKey === dayKey && item.startMinutes === startMinutes)
    .map((item) => item.lesson)
}

function formatFio(user?: UserShort | null): string {
  if (!user) return ''
  return [user.lastname, user.firstname, user.middlename].filter(Boolean).join(' ')
}

function getSubjectName(lesson: Lesson): string {
  return lesson.teacher?.subject || lesson.instrument?.type || 'Занятие'
}

function getTeacherFio(lesson: Lesson): string {
  return formatFio(lesson.teacher?.user) || `Преподаватель #${lesson.teacher_id}`
}

function getStudentFull(lesson: Lesson): string {
  return formatFio(lesson.student?.user) || `Ученик #${lesson.student_id}`
}

function getStudentShort(lesson: Lesson): string {
  const user = lesson.student?.user
  if (!user) return `Уч. #${lesson.student_id}`
  const f = user.firstname ? ` ${user.firstname[0]}.` : ''
  const m = user.middlename ? `${user.middlename[0]}.` : ''
  return `${user.lastname}${f}${m}`
}

function isOwnLesson(lesson: Lesson): boolean {
  const userId = (auth.user as { id?: number } | null)?.id
  if (!userId) return false
  return lesson.student?.user_id === userId || lesson.teacher?.user_id === userId
}
</script>

<template>
  <div class="page container">
    <div class="admin-head">
      <h1>Расписание занятий</h1>
      <RouterLink v-if="canManage" to="/lessons/create" class="btn btn-primary">
        + Добавить занятие
      </RouterLink>
    </div>

    <p v-if="error" class="alert alert-error">{{ error }}</p>
    <p v-if="loading" class="muted">Загрузка…</p>

    <template v-else-if="!error">
      <div class="schedule-toolbar">
        <div ref="calBoxRef" class="picker-wrap">
          <button type="button" class="btn btn-sm" @click="toggleCalendar">
            Неделя: {{ weekRangeLabel }} ▾
          </button>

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
                  :class="[
                    'cal-day',
                    {
                      'in-week': cell.inWeek,
                      selected: cell.isStart,
                      today: cell.isToday,
                    },
                  ]"
                  @click="selectWeekByDay(cell.day)"
                >
                  {{ cell.day }}
                </button>
              </template>
            </div>
            <div class="cal-footer">
              <button type="button" class="btn btn-sm" @click="selectCurrentWeek">
                Текущая неделя
              </button>
            </div>
          </div>
        </div>

        <span class="muted">
          Занятий на неделе: <strong>{{ weekSummary.count }}</strong> ({{ weekSummary.timeText }})
        </span>
      </div>

      <div class="panel schedule-wrap">
        <table class="schedule-table">
          <thead>
            <tr>
              <th class="schedule-time-col"></th>
              <th v-for="day in weekDays" :key="day.key">{{ day.title }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="slot in timeSlots" :key="slot.startMinutes">
              <th class="schedule-time">
                <div>{{ slot.startLabel }}-</div>
                <div>{{ slot.endLabel }}</div>
              </th>

              <td v-for="day in weekDays" :key="day.key" class="schedule-cell">
                <div class="schedule-cell-list">
                  <div
                    v-for="lesson in getLessonsInCell(day.key, slot.startMinutes)"
                    :key="lesson.id"
                    :class="[
                      'schedule-chip',
                      {
                        'schedule-chip--clickable': auth.isAuthenticated,
                        'schedule-chip--green': isOwnLesson(lesson),
                        'schedule-chip--deleting': deletingId === lesson.id,
                      },
                    ]"
                    :title="auth.isAuthenticated ? 'Нажмите, чтобы открыть карточку занятия' : undefined"
                    @click="openLessonModal(lesson)"
                  >
                    <div class="schedule-chip-top">
                      <div class="schedule-chip-title" :title="getSubjectName(lesson)">
                        {{ getSubjectName(lesson) }}
                      </div>
                      <button
                        v-if="canManage"
                        type="button"
                        class="schedule-chip-del"
                        title="Удалить занятие"
                        @click.stop="removeLesson(lesson)"
                      >
                        ×
                      </button>
                    </div>
                    <div class="schedule-chip-line" :title="getTeacherFio(lesson)">
                      {{ getTeacherFio(lesson) }}
                    </div>
                    <div class="schedule-chip-line muted">
                      {{ getStudentShort(lesson) }} · {{ lesson.duration }} мин.
                    </div>
                    <div
                      v-if="auth.isAuthenticated && (getLessonHomework(lesson.id) || getLessonComment(lesson.id))"
                      class="schedule-chip-comment"
                      :title="getLessonHomework(lesson.id) || getLessonComment(lesson.id)"
                    >
                      {{
                        getLessonHomework(lesson.id)
                          ? `ДЗ: ${getLessonHomework(lesson.id)}`
                          : getLessonComment(lesson.id)
                      }}
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <div
      v-if="selectedLesson && auth.isAuthenticated"
      class="modal-backdrop"
      @click.self="closeModal"
    >
      <div class="panel modal-panel">
        <div class="modal-head">
          <h2>{{ getSubjectName(selectedLesson) }}</h2>
          <button type="button" class="btn btn-sm" @click="closeModal">✕</button>
        </div>

        <dl class="profile-data">
          <dt>Преподаватель</dt>
          <dd>
            {{ getTeacherFio(selectedLesson) }}
            <span v-if="selectedLesson.teacher?.years" class="muted">
              (стаж {{ selectedLesson.teacher.years }} лет)
            </span>
          </dd>
          <dt>Ученик</dt>
          <dd>{{ getStudentFull(selectedLesson) }}</dd>
          <dt>Инструмент</dt>
          <dd>
            {{
              selectedLesson.instrument
                ? `${selectedLesson.instrument.name} (${selectedLesson.instrument.type})`
                : 'Без инструмента'
            }}
          </dd>
          <dt>Дата и время</dt>
          <dd>
            {{ formatLessonDateRu(selectedLesson.time) }} · {{ formatLessonRange(selectedLesson) }}
            ({{ selectedLesson.duration }} мин.)
          </dd>
        </dl>

        <form v-if="canManage" class="form" @submit.prevent="saveNotes">
          <label class="field">
            Домашнее задание
            <span
              v-if="getLessonHomework(selectedLesson.id) && isHomeworkDone(selectedLesson.id)"
              class="rental-free"
            >
              Выполнено учеником
            </span>
            <textarea
              v-model="noteForm.homework"
              rows="2"
              class="input"
              placeholder="Например: проиграть этюд 5 раз…"
              @input="noteSaved = false"
            />
          </label>

          <label class="field">
            Комментарий преподавателя
            <textarea
              v-model="noteForm.comment"
              rows="2"
              class="input"
              placeholder="Например: обратить внимание на ритм…"
              @input="noteSaved = false"
            />
          </label>

          <p v-if="noteSaved" class="alert alert-success">
            Домашнее задание и комментарий сохранены
          </p>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Сохранить</button>
            <button type="button" class="btn" @click="editLesson(selectedLesson)">
              Изменить урок
            </button>
            <button
              type="button"
              class="btn btn-danger"
              :disabled="deletingId === selectedLesson.id"
              @click="removeLesson(selectedLesson)"
            >
              Удалить
            </button>
            <button type="button" class="btn" @click="closeModal">Закрыть</button>
          </div>
        </form>

        <template v-else>
          <div class="lesson-comment-box">
            <div class="lesson-comment-label">
              Домашнее задание
              <span
                v-if="getLessonHomework(selectedLesson.id) && isHomeworkDone(selectedLesson.id)"
                class="rental-free"
              >
                · Выполнено учеником
              </span>
            </div>
            <p v-if="getLessonHomework(selectedLesson.id)" class="lesson-comment-text">
              {{ getLessonHomework(selectedLesson.id) }}
            </p>
            <p v-else class="muted lesson-comment-text">Домашнее задание не задано.</p>
          </div>

          <div class="lesson-comment-box">
            <div class="lesson-comment-label">Комментарий преподавателя</div>
            <p v-if="getLessonComment(selectedLesson.id)" class="lesson-comment-text">
              {{ getLessonComment(selectedLesson.id) }}
            </p>
            <p v-else class="muted lesson-comment-text">Комментария пока нет.</p>
          </div>

          <div class="form-actions">
            <button type="button" class="btn" @click="closeModal">Закрыть</button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>