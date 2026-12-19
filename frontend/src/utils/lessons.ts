import { ref } from 'vue'

const COMMENTS_STORAGE_KEY = 'music_school_lesson_comments'
const HOMEWORK_STORAGE_KEY = 'music_school_lesson_homeworks'
const HOMEWORK_DONE_STORAGE_KEY = 'music_school_lesson_homeworks_done'

function loadRecord<T>(key: string): Record<number, T> {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveRecord<T>(key: string, data: Record<number, T>): void {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    // ignore storage quota errors
  }
}

const commentsMap = ref<Record<number, string>>(loadRecord<string>(COMMENTS_STORAGE_KEY))
const homeworkMap = ref<Record<number, string>>(loadRecord<string>(HOMEWORK_STORAGE_KEY))
const homeworkDoneMap = ref<Record<number, boolean>>(loadRecord<boolean>(HOMEWORK_DONE_STORAGE_KEY))

export function getLessonComment(lessonId?: number | null): string {
  if (!lessonId) return ''
  return commentsMap.value[lessonId] ?? ''
}

export function setLessonComment(lessonId: number, comment: string): void {
  const trimmed = comment.trim()
  const next = { ...commentsMap.value }
  if (trimmed) next[lessonId] = trimmed
  else delete next[lessonId]
  commentsMap.value = next
  saveRecord(COMMENTS_STORAGE_KEY, next)
}

export function getLessonHomework(lessonId?: number | null): string {
  if (!lessonId) return ''
  return homeworkMap.value[lessonId] ?? ''
}

export function setLessonHomework(lessonId: number, homework: string): void {
  const trimmed = homework.trim()
  const next = { ...homeworkMap.value }
  if (trimmed) next[lessonId] = trimmed
  else delete next[lessonId]
  homeworkMap.value = next
  saveRecord(HOMEWORK_STORAGE_KEY, next)

  // Если ДЗ удалили — сбрасываем отметку выполнения
  if (!trimmed && homeworkDoneMap.value[lessonId]) {
    setHomeworkDone(lessonId, false)
  }
}

export function isHomeworkDone(lessonId?: number | null): boolean {
  if (!lessonId) return false
  return Boolean(homeworkDoneMap.value[lessonId])
}

export function setHomeworkDone(lessonId: number, done: boolean): void {
  const next = { ...homeworkDoneMap.value }
  if (done) next[lessonId] = true
  else delete next[lessonId]
  homeworkDoneMap.value = next
  saveRecord(HOMEWORK_DONE_STORAGE_KEY, next)
}

export function removeLessonComment(lessonId: number): void {
  if (commentsMap.value[lessonId]) {
    const next = { ...commentsMap.value }
    delete next[lessonId]
    commentsMap.value = next
    saveRecord(COMMENTS_STORAGE_KEY, next)
  }
  if (homeworkMap.value[lessonId]) {
    const next = { ...homeworkMap.value }
    delete next[lessonId]
    homeworkMap.value = next
    saveRecord(HOMEWORK_STORAGE_KEY, next)
  }
  if (homeworkDoneMap.value[lessonId]) {
    const next = { ...homeworkDoneMap.value }
    delete next[lessonId]
    homeworkDoneMap.value = next
    saveRecord(HOMEWORK_DONE_STORAGE_KEY, next)
  }
}