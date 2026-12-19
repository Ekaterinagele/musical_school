<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import http from '../api/http'
import { useAuthStore } from '../stores/auth'
import type { User } from '../types/api'
import { getErrorMessage } from '../utils/errors'

const ROLES = ['Ученик', 'Преподаватель', 'Администратор']

const auth = useAuthStore()
const users = ref<User[]>([])
const loading = ref(true)
const savingId = ref<number | null>(null)
const error = ref('')
const success = ref('')
const passwordErrors = reactive<Record<number, string>>({})

const isAdmin = computed(() => auth.user?.role === 'Администратор')

onMounted(async () => {
  if (!isAdmin.value) {
    error.value = 'Доступ разрешён только администратору'
    loading.value = false
    return
  }

  try {
    const res = await http.get<User[]>('/users')
    users.value = res.data
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось загрузить пользователей')
  } finally {
    loading.value = false
  }
})

function fullName(u: User): string {
  return [u.lastname, u.firstname, u.middlename].filter(Boolean).join(' ')
}

async function changeRole(u: User, event: Event) {
  const select = event.target as HTMLSelectElement
  const newRole = select.value
  const oldRole = u.role
  if (newRole === oldRole) return

  savingId.value = u.id
  error.value = ''
  success.value = ''
  try {
    const res = await http.patch<User>(`/users/${u.id}/role`, { role: newRole })
    u.role = res.data?.role ?? newRole
    success.value = `Роль пользователя ${u.lastname} ${u.firstname} изменена на «${u.role}»`
  } catch (e: unknown) {
    select.value = oldRole
    error.value = getErrorMessage(e, 'Не удалось изменить роль')
  } finally {
    savingId.value = null
  }
}

function validateRowPassword(u: User, event: Event) {
  const val = (event.target as HTMLInputElement).value
  if (val.length > 0 && val.length < 6) {
    passwordErrors[u.id] = 'Минимум 6 символов'
  } else {
    delete passwordErrors[u.id]
  }
}

function onPasswordEnter(event: KeyboardEvent) {
  ;(event.target as HTMLInputElement).blur()
}

async function changePassword(u: User, event: Event) {
  const input = event.target as HTMLInputElement
  const newPassword = input.value
  if (!newPassword) {
    delete passwordErrors[u.id]
    return
  }

  error.value = ''
  success.value = ''

  if (newPassword.length < 6) {
    passwordErrors[u.id] = 'Минимум 6 символов'
    return
  }
  delete passwordErrors[u.id]

  if (!confirm(`Вы действительно хотите изменить пароль пользователя ${fullName(u)}?`)) {
    input.value = ''
    return
  }

  savingId.value = u.id
  try {
    await http.patch(`/users/${u.id}/password`, { password: newPassword })
    input.value = ''
    success.value = `Пароль пользователя ${u.lastname} ${u.firstname} обновлён`
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось изменить пароль')
  } finally {
    savingId.value = null
  }
}

async function removeUser(u: User) {
  if (!confirm(`Удалить пользователя ${fullName(u)} (${u.username})?`)) {
    return
  }

  savingId.value = u.id
  error.value = ''
  success.value = ''
  try {
    await http.delete(`/users/${u.id}`)
    users.value = users.value.filter((item) => item.id !== u.id)
    delete passwordErrors[u.id]
    success.value = `Пользователь ${u.lastname} ${u.firstname} удалён`
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось удалить пользователя')
  } finally {
    savingId.value = null
  }
}
</script>

<template>
  <div class="page container">
    <h1>Пользователи и роли</h1>

    <p v-if="error" class="alert alert-error">{{ error }}</p>
    <p v-if="success" class="alert alert-success">{{ success }}</p>

    <p v-if="loading" class="muted">Загрузка…</p>

    <div v-else-if="users.length" class="panel table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>ID</th>
            <th>ФИО</th>
            <th>Логин</th>
            <th>Роль</th>
            <th>Пароль</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in users" :key="u.id">
            <td>{{ u.id }}</td>
            <td>{{ fullName(u) }}</td>
            <td class="muted">{{ u.username }}</td>
            <td>
              <select
                :value="u.role"
                class="input"
                :disabled="u.id === auth.user?.id || savingId === u.id"
                @change="changeRole(u, $event)"
              >
                <option v-for="role in ROLES" :key="role" :value="role">
                  {{ role }}
                </option>
              </select>
            </td>
            <td>
              <input
                type="password"
                class="input"
                :class="{ invalid: Boolean(passwordErrors[u.id]) }"
                placeholder="••••••"
                autocomplete="new-password"
                :disabled="savingId === u.id"
                @input="validateRowPassword(u, $event)"
                @blur="validateRowPassword(u, $event)"
                @keydown.enter.prevent="onPasswordEnter"
                @change="changePassword(u, $event)"
              />
              <span v-if="passwordErrors[u.id]" class="field-error">
                {{ passwordErrors[u.id] }}
              </span>
            </td>
            <td class="table-actions">
              <button
                type="button"
                class="btn btn-sm btn-danger"
                :disabled="u.id === auth.user?.id || savingId === u.id"
                @click="removeUser(u)"
              >
                Удалить
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-else-if="!error" class="empty">Пользователей нет.</p>
  </div>
</template>