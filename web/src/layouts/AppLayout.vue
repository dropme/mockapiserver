<template>
  <v-app>
    <v-app-bar>
      <v-app-bar-title>Mock API Builder</v-app-bar-title>
      <v-spacer />
      <div class="mr-3 text-caption text-medium-emphasis" v-if="me">
        {{ me.email }}
      </div>
      <v-btn variant="text" @click="logout">Logout</v-btn>
    </v-app-bar>

    <v-navigation-drawer permanent>
      <v-list nav density="comfortable">
        <v-list-item title="Dashboard" :to="{ path: '/dashboard' }" />
        <v-list-item title="Routes" :to="{ path: '/routes' }" />
      </v-list>
    </v-navigation-drawer>

    <v-main>
      <v-container class="py-6">
        <router-view />
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { computed } from "vue";
import { user, clearSession } from "../services/authStore";

const me = computed(() => user.value);

function logout() {
  clearSession();
  location.href = "/login";
}
</script>
