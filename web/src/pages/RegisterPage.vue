<template>
  <v-card>
    <v-card-title>Create account</v-card-title>

    <v-card-text>
      <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
        {{ error }}
      </v-alert>

      <v-form @submit.prevent="register">
        <v-text-field v-model="email" label="Email" type="email" autocomplete="email" required />
        <v-text-field
          v-model="password"
          label="Password (min 8 chars)"
          type="password"
          autocomplete="new-password"
          required
        />
        <v-text-field
          v-model="password2"
          label="Confirm password"
          type="password"
          autocomplete="new-password"
          required
        />

        <v-btn :loading="loading" type="submit" block class="mt-2">Register</v-btn>
      </v-form>

      <div class="text-body-2 mt-4">
        Already have an account?
        <router-link to="/login">Login</router-link>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { api } from "../services/api";
import { setSession } from "../services/authStore";

const router = useRouter();

const email = ref("");
const password = ref("");
const password2 = ref("");
const loading = ref(false);
const error = ref("");

async function register() {
  error.value = "";

  if (password.value !== password2.value) {
    error.value = "Passwords do not match";
    return;
  }
  if (password.value.length < 8) {
    error.value = "Password must be at least 8 characters";
    return;
  }

  loading.value = true;
  try {
    const res = await api.post("/auth/register", { email: email.value, password: password.value });
    setSession(res.data.token, res.data.user);
    router.push("/dashboard");
  } catch (e) {
    error.value = e?.response?.data?.error || "Registration failed";
  } finally {
    loading.value = false;
  }
}
</script>
