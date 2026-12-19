<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { getLessons } from '../api/catalog'
import { useAuthStore } from '../stores/auth'
import type { Lesson, UserShort } from '../types/api'
import { isBeneficiaryUser } from '../utils/rentals'
import { getLessonComment, getLessonHomework, isHomeworkDone, setHomeworkDone,} from '../utils/lessons'
import { getErrorMessage } from '../utils/errors'

const auth = useAuthStore()
const router = useRouter()

const myLessons = ref<Lesson[]>([])
const loadingLessons = ref(false)
const lessonsError = ref('')

const userId = computed(() => (auth.user as { id?: number } | null)?.id ?? null)
const isStudent = computed(() => auth.user?.role === 'Ученик')
const isBeneficiary = computed(() => isBeneficiaryUser(userId.value))

const homeworkLessons = computed(() =>
  myLessons.value
    .filter((l) => Boolean(getLessonHomework(l.id) || getLessonComment(l.id)))
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()),
)

const doneCount = computed(
  () => homeworkLessons.value.filter((l) => isHomeworkDone(l.id)).length,
)

function formatDateRu(dateStr: string): string {
  const normalized =
    dateStr.includes(' ') && !dateStr.includes('T') ? dateStr.replace(' ', 'T') : dateStr
  const d = new Date(normalized)
  return Number.isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('ru-RU')
}

function formatFio(user?: UserShort | null): string {
  if (!user) return ''
  return [user.lastname, user.firstname, user.middlename].filter(Boolean).join(' ')
}

function getHomeworkText(lesson: Lesson): string {
  return getLessonHomework(lesson.id) || getLessonComment(lesson.id)
}

function toggleHomeworkDone(lessonId: number, event: Event) {
  const checked = (event.target as HTMLInputElement).checked
  setHomeworkDone(lessonId, checked)
}

onMounted(async () => {
  if (!auth.isAuthenticated || !isStudent.value) return

  loadingLessons.value = true
  try {
    const all = await getLessons()
    myLessons.value = all.filter((l) => l.student?.user_id === userId.value)
  } catch (err: unknown) {
    lessonsError.value = getErrorMessage(err, 'Не удалось загрузить домашние задания')
  }finally {
    loadingLessons.value = false
  }
})

function logout() {
  auth.logout()
  router.push('/')
}
</script>

<template>
  <div class="page container">
    <h1>Профиль</h1>

    <div v-if="auth.user" class="profile-top">
      <div class="panel profile">
        <dl class="profile-data">
          <dt>Логин</dt>
          <dd>{{ auth.user.username }}</dd>
          <dt>ФИО</dt>
          <dd>
            {{ [auth.user.lastname, auth.user.firstname, auth.user.middlename].filter(Boolean).join(' ') }}
          </dd>
          <template v-if="auth.user.role === 'Преподаватель' && auth.teacher">
            <dt>Стаж</dt>
            <dd>{{ auth.teacher.years }} лет</dd>
          </template>
          <template v-if="isStudent">
            <dt>Льготная категория</dt>
            <dd>
              <span v-if="isBeneficiary" class="rental-free">Да (аренда бесплатно)</span>
              <span v-else>Нет</span>
            </dd>
          </template>
        </dl>

        <div class="form-actions">
          <RouterLink to="/rentals/list" class="btn btn-primary">
            {{ isStudent ? 'Мои аренды' : 'Журнал аренд' }}
          </RouterLink>
          <button class="btn" type="button" @click="logout">Выйти</button>
        </div>
      </div>

      <section v-if="isStudent" class="panel profile-homeworks">
        <div class="admin-head">
          <h2>Домашние задания</h2>
          <RouterLink to="/lessons" class="btn btn-sm">Расписание</RouterLink>
        </div>

        <p v-if="!loadingLessons && !lessonsError" class="muted schedule-summary">
          Всего заданий: <strong>{{ homeworkLessons.length }}</strong> · Выполнено:
          <strong>{{ doneCount }}</strong>
        </p>

        <p v-if="lessonsError" class="alert alert-error">{{ lessonsError }}</p>
        <p v-else-if="loadingLessons" class="muted">Загрузка…</p>

        <div v-else-if="homeworkLessons.length" class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Предмет</th>
                <th>Задание</th>
                <th>Статус</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in homeworkLessons" :key="l.id">
                <td>{{ formatDateRu(l.time) }}</td>
                <td>
                  <div><strong>{{ l.teacher?.subject || l.instrument?.type || 'Занятие' }}</strong></div>
                  <div class="muted">{{ formatFio(l.teacher?.user) || `Преподаватель #${l.teacher_id}` }}</div>
                </td>
                <td>
                  <div :class="{ 'homework-done': isHomeworkDone(l.id) }">
                    {{ getHomeworkText(l) }}
                  </div>
                  <div
                    v-if="getLessonHomework(l.id) && getLessonComment(l.id)"
                    class="muted"
                  >
                    Комментарий: {{ getLessonComment(l.id) }}
                  </div>
                </td>
                <td>
                  <label class="beneficiary-toggle beneficiary-toggle--compact">
                    <input
                      type="checkbox"
                      :checked="isHomeworkDone(l.id)"
                      @change="toggleHomeworkDone(l.id, $event)"
                    />
                    <span>{{ isHomeworkDone(l.id) ? 'Выполнено' : 'В работе' }}</span>
                  </label>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p v-else class="empty">Домашних заданий пока нет.</p>
      </section>
    </div>

    <div v-else class="panel">
      <p class="muted schedule-summary">Вы не авторизованы.</p>
      <RouterLink to="/login" class="btn btn-primary">Войти</RouterLink>
    </div>
  </div>
</template>