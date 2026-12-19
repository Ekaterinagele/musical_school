<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { getErrorMessage } from '../utils/errors'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({ username: '', password: '' })
const loading = ref(false)
const error = ref('')

function getRedirectPath(): string {
  const value = route.query.redirect
  return typeof value === 'string' && value.startsWith('/') ? value : '/'
}

async function submit() {
  loading.value = true
  error.value = ''
  try {
    await auth.login(form.username, form.password)
    router.push(getRedirectPath())
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Ошибка входа')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="page container auth-shell">
    <form class="panel form auth-card" @submit.prevent="submit">
      <div class="auth-header">
        <h1>Вход</h1>
      </div>

      <p v-if="error" class="alert alert-error">{{ error }}</p>

      <label class="field">
        Логин
        <input
          v-model.trim="form.username"
          class="input"
          placeholder="Введите логин"
          autocomplete="username"
          required
        />
      </label>

      <label class="field">
        Пароль
        <input
          v-model="form.password"
          type="password"
          class="input"
          placeholder="Введите пароль"
          autocomplete="current-password"
          required
        />
      </label>

      <button class="btn btn-primary btn-block" type="submit" :disabled="loading">
        {{ loading ? 'Вход…' : 'Войти' }}
      </button>

      <p class="auth-footer muted">
        Нет аккаунта?
        <RouterLink :to="{ name: 'register', query: route.query }">Зарегистрируйтесь</RouterLink>
      </p>
    </form>
  </div>
</template>