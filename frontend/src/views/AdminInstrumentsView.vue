<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import http from '../api/http'
import { getInstruments } from '../api/catalog'
import { useAuthStore } from '../stores/auth'
import type { Instrument } from '../types/api'
import { getErrorMessage } from '../utils/errors'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE_BYTES = 2 * 1024 * 1024

const auth = useAuthStore()
const instruments = ref<Instrument[]>([])
const loading = ref(true)
const saving = ref(false)
const uploading = ref(false)
const editingId = ref<number | null>(null)
const error = ref('')
const success = ref('')

const isAdmin = computed(() => auth.user?.role === 'Администратор')

const form = reactive({
  name: '',
  type: '',
  number: '',
  status: 'В наличии',
  description: '',
  url_image: '',
})

async function loadInstruments() {
  loading.value = true
  try {
    const data = await getInstruments({ limit: 100 })
    instruments.value = data.items
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось загрузить инструменты')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  if (!isAdmin.value) {
    error.value = 'Доступ разрешён только администратору'
    loading.value = false
    return
  }
  await loadInstruments()
})

function resetForm() {
  editingId.value = null
  form.name = ''
  form.type = ''
  form.number = ''
  form.status = 'В наличии'
  form.description = ''
  form.url_image = ''
}

function startEdit(inst: Instrument) {
  editingId.value = inst.id
  form.name = inst.name
  form.type = inst.type
  form.number = inst.number
  form.status = inst.status
  form.description = inst.description || ''
  form.url_image = inst.url_image || ''
  error.value = ''
  success.value = ''
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function handleFileUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  error.value = ''
  if (!ALLOWED_TYPES.includes(file.type)) {
    error.value = 'Допустимы только изображения JPEG, PNG или WEBP'
    input.value = ''
    return
  }
  if (file.size > MAX_SIZE_BYTES) {
    error.value = 'Размер файла не должен превышать 2 МБ'
    input.value = ''
    return
  }

  const formData = new FormData()
  formData.append('file', file)

  uploading.value = true
  try {
    const res = await http.post<{ url: string }>('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    form.url_image = res.data.url
    success.value = 'Изображение загружено'
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Ошибка загрузки изображения')
  } finally {
    uploading.value = false
    input.value = ''
  }
}

async function submit() {
  error.value = ''
  success.value = ''

  if (!form.name.trim() || !form.type.trim() || !form.number.trim() || !form.status.trim()) {
    error.value = 'Заполните название, тип, серийный номер и статус'
    return
  }

  const payload = {
    name: form.name.trim(),
    type: form.type.trim(),
    number: form.number.trim(),
    status: form.status.trim(),
    description: form.description.trim() || null,
    url_image: form.url_image.trim() || null,
  }

  saving.value = true
  try {
    if (editingId.value) {
      await http.patch(`/instruments/${editingId.value}`, payload)
      success.value = 'Инструмент обновлён'
    } else {
      await http.post('/instruments', payload)
      success.value = 'Инструмент добавлен'
    }
    resetForm()
    await loadInstruments()
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Ошибка сохранения инструмента')
  } finally {
    saving.value = false
  }
}

async function removeInstrument(inst: Instrument) {
  if (!confirm(`Удалить инструмент «${inst.name}»?`)) return
  error.value = ''
  success.value = ''
  try {
    await http.delete(`/instruments/${inst.id}`)
    instruments.value = instruments.value.filter((i) => i.id !== inst.id)
    if (editingId.value === inst.id) resetForm()
    success.value = 'Инструмент удалён'
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось удалить инструмент')
  }
}
</script>

<template>
  <div class="page container">
    <h1>Управление инструментами</h1>

    <p v-if="error" class="alert alert-error">{{ error }}</p>
    <p v-if="success" class="alert alert-success">{{ success }}</p>

    <template v-if="isAdmin">
      <form class="panel form" style="margin-bottom: 24px;" @submit.prevent="submit">
        <h2>{{ editingId ? `Редактировать инструмент #${editingId}` : 'Добавить инструмент' }}</h2>

        <div class="form-row">
          <label class="field">
            Название
            <input v-model="form.name" class="input" placeholder="Гитара Yamaha F310" required />
          </label>
          <label class="field">
            Тип
            <input v-model="form.type" class="input" placeholder="Гитара" required />
          </label>
        </div>

        <div class="form-row">
          <label class="field">
            Серийный номер
            <input v-model="form.number" class="input" placeholder="YM-1024" required />
          </label>
          <label class="field">
            Статус
            <input
              v-model="form.status"
              list="instrument-statuses"
              class="input"
              required
            />
            <datalist id="instrument-statuses">
              <option value="В наличии" />
              <option value="В аренде" />
              <option value="На ремонте" />
            </datalist>
          </label>
        </div>

        <label class="field">
          Описание
          <textarea v-model="form.description" rows="2" class="input" />
        </label>

        <div class="form-row">
          <label class="field">
            Загрузить фото (JPEG, PNG, WEBP до 2 МБ)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              class="input"
              :disabled="uploading"
              @change="handleFileUpload"
            />
          </label>
          <label class="field">
            Ссылка на фото (url_image)
            <input v-model="form.url_image" class="input" placeholder="/uploads/..." />
          </label>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" type="submit" :disabled="saving || uploading">
            {{ saving ? 'Сохранение…' : editingId ? 'Сохранить изменения' : 'Добавить инструмент' }}
          </button>
          <button v-if="editingId" type="button" class="btn" @click="resetForm">Отмена</button>
        </div>
      </form>

      <p v-if="loading" class="muted">Загрузка…</p>
      <div v-else-if="instruments.length" class="panel table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Название</th>
              <th>Тип</th>
              <th>Номер</th>
              <th>Статус</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="inst in instruments" :key="inst.id">
              <td>{{ inst.id }}</td>
              <td>{{ inst.name }}</td>
              <td>{{ inst.type }}</td>
              <td class="muted">{{ inst.number }}</td>
              <td>{{ inst.status }}</td>
              <td class="table-actions">
                <button type="button" class="btn btn-sm" @click="startEdit(inst)">
                  Изменить
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-danger"
                  @click="removeInstrument(inst)"
                >
                  Удалить
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="empty">Инструментов пока нет.</p>
    </template>
  </div>
</template>