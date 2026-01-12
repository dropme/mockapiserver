<template>
  <div>
    <div class="d-flex align-center justify-space-between mb-4">
      <div>
        <div class="text-h5">Dashboard</div>
        <div class="text-body-2 text-medium-emphasis">
          Your mock endpoints are served under your routeId.
        </div>
      </div>
      <v-btn to="/routes">Manage Routes</v-btn>
    </div>

    <v-card v-if="me">
      <v-card-text>
        <div class="text-subtitle-1 mb-2">Your routeId</div>
        <div class="d-flex align-center ga-2">
          <v-chip label>{{ me.routeId }}</v-chip>
          <v-btn size="small" variant="outlined" @click="copy(me.routeId)">Copy</v-btn>
        </div>

        <v-divider class="my-4" />

        <div class="text-subtitle-1 mb-2">Base URL</div>
        <div class="d-flex align-center ga-2 flex-wrap">
          <v-chip label>{{ baseUrl }}</v-chip>
          <v-btn size="small" variant="outlined" @click="copy(baseUrl)">Copy</v-btn>
        </div>

        <div class="text-body-2 text-medium-emphasis mt-3">
          Example: <code>{{ baseUrl }}/api/products</code>
        </div>
      </v-card-text>
    </v-card>

    <v-snackbar v-model="snack" timeout="1200">
      Copied
    </v-snackbar>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { user } from "../services/authStore";

const me = computed(() => user.value);
const snack = ref(false);

const apiBase = import.meta.env.VITE_API_BASE || "http://localhost:3000";
const baseUrl = computed(() => {
  if (!me.value) return "";
  return `${apiBase}/routes/${me.value.routeId}`;
});

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    snack.value = true;
  } catch {
    // ignore
  }
}
</script>
