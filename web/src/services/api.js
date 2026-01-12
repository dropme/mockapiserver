import axios from "axios";
import { token, clearSession } from "./authStore";

const apiBase = import.meta.env.VITE_API_BASE || "http://localhost:3000";

export const api = axios.create({
  baseURL: apiBase,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (token.value) config.headers.Authorization = `Bearer ${token.value}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      clearSession();
      // optional: hard redirect if token expired
      if (location.pathname !== "/login") location.href = "/login";
    }
    return Promise.reject(err);
  }
);
