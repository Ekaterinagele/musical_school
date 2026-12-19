<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
</script>

<template>
  <div class="page container">
    <div class="home-layout">
      <div class="home-left">
        <h1>Добро пожаловать!</h1>
        <p class="muted">
          Аренда музыкальных инструментов и расписание занятий
        </p>

        <RouterLink v-if="!auth.isAuthenticated" to="/login" class="btn btn-primary">
          Войти в систему
        </RouterLink>
      </div>

      <div class="home-right">
        <img src="/img/photo.jpg" alt="Дети играют на музыкальных инструментах" />
      </div>
    </div>

    <section class="home-features" style="margin-top: 32px;">
      <RouterLink to="/rentals" class="panel feature-card">
        <h2>Аренда инструментов</h2>
        <p class="muted">Каталог, поиск, наличие и расчёт стоимости аренды.</p>
        <span class="feature-link">Открыть каталог →</span>
      </RouterLink>

      <RouterLink to="/lessons" class="panel feature-card">
        <h2>Расписание занятий</h2>
        <p class="muted">Недельная сетка уроков по дням и времени.</p>
        <span class="feature-link">Смотреть расписание →</span>
      </RouterLink>

      <RouterLink
        :to="auth.isAuthenticated ? '/profile' : '/login'"
        class="panel feature-card"
      >
        <h2>Личный кабинет</h2>
        <p class="muted">
          {{
            auth.isAuthenticated
              ? 'Ваши аренды и домашние задания.'
              : 'Вход в профиль, просмотр ваших аренд и домашних заданий.'
          }}
        </p>
        <span class="feature-link">{{ auth.isAuthenticated ? 'Перейти →' : 'Войти →' }}</span>
      </RouterLink>
    </section>
  </div>
</template>