<template>
  <v-card>
    <v-card-title>Sign in</v-card-title>

    <v-card-text>
      <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
        {{ error }}
      </v-alert>

      <v-form @submit.prevent="login">
        <v-text-field v-model="email" label="Email" type="email" autocomplete="email" required />
        <v-text-field
          v-model="password"
          label="Password"
          type="password"
          autocomplete="current-password"
          required
        />

        <v-btn :loading="loading" type="submit" block class="mt-2">Login</v-btn>
      </v-form>

      <v-divider class="my-4" />

      <v-btn :loading="googleLoading" variant="outlined" block @click="google">
        Continue with Google
      </v-btn>

      <div class="text-body-2 mt-4">
        No account?
        <router-link to="/register">Register</router-link>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { api } from "../services/api";
import { setSession } from "../services/authStore";
import { loginWithGoogle } from "../services/googleLogin";

const router = useRouter();

const email = ref("");
const password = ref("");
const loading = ref(false);
const googleLoading = ref(false);
const error = ref("");

async function login() {
  error.value = "";
  loading.value = true;
  try {
    const res = await api.post("/auth/login", { email: email.value, password: password.value });
    setSession(res.data.token, res.data.user);
    router.push("/dashboard");
  } catch (e) {
    error.value = e?.response?.data?.error || "Login failed";
  } finally {
    loading.value = false;
  }
}

async function google() {
  error.value = "";
  googleLoading.value = true;
  try {
    await loginWithGoogle();
    router.push("/dashboard");
  } catch {
    error.value = "Google sign-in cancelled or failed";
  } finally {
    googleLoading.value = false;
  }
}
</script>
