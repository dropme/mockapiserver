import { ref, computed } from "vue";

const _token = ref(localStorage.getItem("token") || "");
const _user = ref(JSON.parse(localStorage.getItem("user") || "null"));

export const token = computed(() => _token.value);
export const user = computed(() => _user.value);

export function setSession(t, u) {
  _token.value = t || "";
  _user.value = u || null;
  localStorage.setItem("token", _token.value);
  localStorage.setItem("user", JSON.stringify(_user.value));
}

export function clearSession() {
  _token.value = "";
  _user.value = null;
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

export function isAuthed() {
  return Boolean(_token.value);
}
