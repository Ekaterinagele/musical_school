<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { setBeneficiaryUser, setPendingBeneficiaryUsername } from '@/utils/rentals'
import { getErrorMessage } from '../utils/errors'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({
  username: '',
  password: '',
  passwordRepeat: '',
  lastname: '',
  firstname: '',
  middlename: '',
  isBeneficiary: false,
})

type FormErrors = Partial<Record<keyof typeof form, string>>

const submitted = ref(false)
const loading = ref(false)
const error = ref('')

function getRedirectPath(): string {
  const value = route.query.redirect
  return typeof value === 'string' && value.startsWith('/') ? value : '/'
}

function validate(): FormErrors {
  const result: FormErrors = {}

  if (form.username.length < 3 || form.username.length > 50) {
    result.username = 'Логин должен содержать от 3 до 50 символов'
  }
  if (form.password.length < 6) {
    result.password = 'Пароль должен содержать не менее 6 символов'
  }
  if (form.passwordRepeat !== form.password) {
    result.passwordRepeat = 'Пароли не совпадают'
  }
  if (!form.lastname) {
    result.lastname = 'Введите фамилию'
  } else if (form.lastname.length > 20) {
    result.lastname = 'Фамилия не должна быть длиннее 20 символов'
  }
  if (!form.firstname) {
    result.firstname = 'Введите имя'
  } else if (form.firstname.length > 20) {
    result.firstname = 'Имя не должно быть длиннее 20 символов'
  }
  if (form.middlename.length > 20) {
    result.middlename = 'Отчество не должно быть длиннее 20 символов'
  }

  return result
}

const errors = computed<FormErrors>(() => (submitted.value ? validate() : {}))

async function submit() {
  submitted.value = true
  error.value = ''
  if (Object.keys(validate()).length > 0) {
    return
  }

  const data: {
    username: string
    password: string
    firstname: string
    lastname: string
    middlename?: string
  } = {
    username: form.username,
    password: form.password,
    firstname: form.firstname,
    lastname: form.lastname,
  }
  if (form.middlename) {
    data.middlename = form.middlename
  }

  loading.value = true
  try {
      const res: unknown = await auth.register(data)
      if (form.isBeneficiary) {
        const reg = res as { id?: number; user?: { id?: number } } | null | undefined
        const createdId =
          (auth.user as { id?: number } | null)?.id ?? reg?.id ?? reg?.user?.id
      if (createdId) {
        setBeneficiaryUser(createdId, true)
      } else {
        setPendingBeneficiaryUsername(form.username)
      }
    }
    router.push(getRedirectPath())
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Ошибка регистрации')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="page container auth-page">
    <form class="panel form" novalidate @submit.prevent="submit">
      <h1>Регистрация</h1>
      <p v-if="error" class="alert alert-error">{{ error }}</p>

      <label class="field">
        Логин
        <input
          v-model.trim="form.username"
          class="input"
          :class="{ invalid: errors.username }"
          autocomplete="username"
        />
        <span v-if="errors.username" class="field-error">{{ errors.username }}</span>
      </label>

      <div class="form-row">
        <label class="field">
          Придумайте пароль
          <input
            v-model="form.password"
            class="input"
            :class="{ invalid: errors.password }"
            type="password"
            autocomplete="new-password"
          />
          <span v-if="errors.password" class="field-error">{{ errors.password }}</span>
        </label>
        <label class="field">
          Повторите пароль
          <input
            v-model="form.passwordRepeat"
            class="input"
            :class="{ invalid: errors.passwordRepeat }"
            type="password"
            autocomplete="new-password"
          />
          <span v-if="errors.passwordRepeat" class="field-error">{{ errors.passwordRepeat }}</span>
        </label>
      </div>

      <div class="form-row">
        <label class="field">
          Фамилия
          <input
            v-model.trim="form.lastname"
            class="input"
            :class="{ invalid: errors.lastname }"
            autocomplete="family-name"
          />
          <span v-if="errors.lastname" class="field-error">{{ errors.lastname }}</span>
        </label>
        <label class="field">
          Имя
          <input
            v-model.trim="form.firstname"
            class="input"
            :class="{ invalid: errors.firstname }"
            autocomplete="given-name"
          />
          <span v-if="errors.firstname" class="field-error">{{ errors.firstname }}</span>
        </label>
      </div>

      <label class="field">
        Отчество (необязательно)
        <input
          v-model.trim="form.middlename"
          class="input"
          :class="{ invalid: errors.middlename }"
          autocomplete="additional-name"
        />
        <span v-if="errors.middlename" class="field-error">{{ errors.middlename }}</span>
      </label>

      <label class="beneficiary-toggle">
        <input v-model="form.isBeneficiary" type="checkbox" />
        <span>Льготная категория (бесплатная аренда инструментов)</span>
      </label>

      <button class="btn btn-primary" type="submit" :disabled="loading">
        {{ loading ? 'Регистрация…' : 'Зарегистрироваться' }}
      </button>

      <p class="muted">
        Уже есть аккаунт?
        <RouterLink :to="{ name: 'login', query: route.query }">Войдите</RouterLink>
      </p>
    </form>
  </div>
</template>