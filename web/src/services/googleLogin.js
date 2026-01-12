import { setSession } from "./authStore";

const apiBase = import.meta.env.VITE_API_BASE || "http://localhost:3000";
const appOrigin = import.meta.env.VITE_APP_ORIGIN || window.location.origin;

export function loginWithGoogle() {
  const url = `${apiBase}/auth/google/start`;

  const w = 520,
    h = 640;
  const left = window.screenX + (window.outerWidth - w) / 2;
  const top = window.screenY + (window.outerHeight - h) / 2;

  const popup = window.open(
    url,
    "google_oauth",
    `width=${w},height=${h},left=${left},top=${top},noopener=false`
  );

  return new Promise((resolve, reject) => {
    let done = false;

    const onMsg = (event) => {
      // security: accept messages only from our own app origin
      if (event.origin !== appOrigin) return;

      const data = event.data;
      if (!data || data.type !== "oauth-success") return;

      done = true;
      window.removeEventListener("message", onMsg);
      if (popup && !popup.closed) popup.close();

      setSession(data.token, data.user);
      resolve(data.user);
    };

    window.addEventListener("message", onMsg);

    const timer = setInterval(() => {
      if (done) {
        clearInterval(timer);
        return;
      }
      if (popup && popup.closed) {
        clearInterval(timer);
        window.removeEventListener("message", onMsg);
        reject(new Error("Popup closed"));
      }
    }, 400);
  });
}
