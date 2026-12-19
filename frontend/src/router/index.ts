import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import RentalsView from '../views/RentalsView.vue'
import CreateRentalsView from '../views/CreateRentalsView.vue'
import InstrumentView from '../views/InstrumentView.vue'
import LessonsView from '../views/LessonsView.vue'
import CreateLessonView from '../views/CreateLessonView.vue'
import ProfileView from '../views/ProfileView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import UsersView from '../views/UsersView.vue'
import AdminInstrumentsView from '../views/AdminInstrumentsView.vue'
import RentalsListView from '../views/RentalsListView.vue'
import { useAuthStore } from '../stores/auth'
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/rentals', name: 'rentals', component: RentalsView },
    { path: '/rentals/create', name: 'rentals-create', component: CreateRentalsView, meta: { requiresAuth: true },},
    { path: '/instruments/:id', name: 'instrument', component: InstrumentView },
    { path: '/lessons', name: 'lessons', component: LessonsView },
    { path: '/lessons/create', name: 'lessons-create', component: CreateLessonView },
    { path: '/lessons/:id/edit', name: 'lessons-edit', component: CreateLessonView, meta: { requiresAuth: true },},
    { path: '/profile', name: 'profile', component: ProfileView },
    { path: '/login', name: 'login', component: LoginView },
    { path: '/register', name: 'register', component: RegisterView },
    { path: '/users', name: 'users', component: UsersView },
    { path: '/admin/instruments', name: 'admin-instruments', component: AdminInstrumentsView },
    { path: '/rentals/list', name: 'rentals-list', component: RentalsListView },
  ],
})
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.init()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.requiresAdmin && auth.user?.role !== 'Администратор') {
    return { name: 'home' }
  }

  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'home' }
  }
})
export default router