<script setup lang="ts">
import { RouterView, RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { watch } from 'vue'
import { syncPendingBeneficiary } from '@/utils/rentals'

const auth = useAuthStore()
const router = useRouter()

function logout() {
  auth.logout()
  router.push('/')
}
watch(
  () => auth.user,
  (user) => {
    if (user) {
      syncPendingBeneficiary(user as { id?: number; username?: string })
    }
  },
  { immediate: true },
)
</script>

<template>
  <div class="layout">
    <header class="header">
      <div class="container header-inner">
        <RouterLink to="/" class="logo">Музыкальная школа</RouterLink>

        <nav class="nav">
          <RouterLink to="/">Главная</RouterLink>
          <RouterLink to="/rentals">Аренда</RouterLink>
          <RouterLink to="/lessons">Расписание</RouterLink>
          <RouterLink v-if="auth.isAuthenticated" to="/rentals/list">
            {{ auth.user?.role === 'Ученик' ? 'Мои аренды' : 'Журнал аренд' }}
          </RouterLink>
          <RouterLink v-if="auth.user?.role === 'Администратор'" to="/admin/instruments">
            Инструменты
          </RouterLink>
          <RouterLink v-if="auth.user?.role === 'Администратор'" to="/users">
            Пользователи
          </RouterLink>

        </nav>

        <div class="header-user">
          <template v-if="auth.isAuthenticated">
            <RouterLink to="/profile">{{ auth.fullName || 'Профиль' }}</RouterLink>
            <button class="btn btn-sm" type="button" @click="logout">Выйти</button>
          </template>
          <template v-else>
            <RouterLink to="/login">Вход</RouterLink>
            <RouterLink to="/register" class="btn btn-sm">Регистрация</RouterLink>
          </template>
        </div>
      </div>
    </header>

    <main class="layout-main">
      <RouterView />
    </main>

    <footer class="footer">
      <div class="container muted">Учебный проект «Музыкальная школа»</div>
    </footer>
  </div>
</template>