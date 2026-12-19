import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as authApi from '../api/auth'
import type { RegisterData } from '../api/auth'
import type { User } from '../types/api'

const TOKEN_KEY = 'token'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem(TOKEN_KEY))
  const user = ref<User | null>(null)
  const teacher = ref<{ years?: number } | null>(null)

  const isAuthenticated = computed(() => Boolean(token.value))
  const fullName = computed(() =>
    user.value ? `${user.value.firstname} ${user.value.lastname}` : '',
  )

  function setToken(value: string | null) {
    token.value = value
    if (value) localStorage.setItem(TOKEN_KEY, value)
    else localStorage.removeItem(TOKEN_KEY)
  }

  async function loadTeacher() {
    if (!user.value || user.value.role !== 'Преподаватель') {
      teacher.value = null
      return
    }
    try {
      const res = await fetch('/api/teachers', {
        headers: { Authorization: `Bearer ${token.value}` },
      })
      const list = await res.json()
      teacher.value =
        list.find((t: { user_id: number | null }) => t.user_id === user.value?.id) ?? null
    } catch {
      teacher.value = null
    }
  }

  async function fetchProfile() {
    user.value = await authApi.getProfile()
    await loadTeacher()
  }

  async function login(username: string, password: string) {
    const data = await authApi.login(username, password)
    setToken(data.access_token)
    await fetchProfile()
  }

  async function register(data: RegisterData) {
    const res = await authApi.register(data)
    if (res?.access_token) {
      setToken(res.access_token)
      await fetchProfile()
    } else {
      await login(data.username, data.password)
    }
  }

  function logout() {
    setToken(null)
    user.value = null
    teacher.value = null
  }

  let initPromise: Promise<void> | null = null
  function init(): Promise<void> {
    if (!initPromise) {
      initPromise = token.value ? fetchProfile().catch(logout) : Promise.resolve()
    }
    return initPromise
  }

  return {token, user, teacher, isAuthenticated, fullName, login, register, logout, fetchProfile, init,
  }
})