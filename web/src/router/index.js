import { createRouter, createWebHistory } from "vue-router";
import { isAuthed } from "../services/authStore";

import AuthLayout from "../layouts/AuthLayout.vue";
import AppLayout from "../layouts/AppLayout.vue";

import LoginPage from "../pages/LoginPage.vue";
import RegisterPage from "../pages/RegisterPage.vue";
import DashboardPage from "../pages/DashboardPage.vue";
import RoutesPage from "../pages/RoutesPage.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      redirect: () => (isAuthed() ? "/dashboard" : "/login"),
    },
    {
      path: "/",
      component: AuthLayout,
      meta: { guestOnly: true },
      children: [
        { path: "login", component: LoginPage },
        { path: "register", component: RegisterPage },
      ],
    },
    {
      path: "/",
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        { path: "dashboard", component: DashboardPage },
        { path: "routes", component: RoutesPage },
      ],
    },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
});

router.beforeEach((to) => {
  const authed = isAuthed();

  if (to.meta.requiresAuth && !authed) return "/login";
  if (to.meta.guestOnly && authed) return "/dashboard";
});

export default router;
