import { signInWithPassword } from "./api/auth.js";
import { isSupabaseConfigured } from "./api/supabaseClient.js";

const form = document.getElementById("login-cliente-form");
const banner = document.getElementById("login-status");
const submitBtn = document.getElementById("btn-login-submit");

function showBanner(type, message) {
  if (!banner) return;
  banner.hidden = false;
  banner.className = "registro-status registro-status--" + type;
  banner.textContent = message;
}

function hideBanner() {
  if (!banner) return;
  banner.hidden = true;
  banner.textContent = "";
}

const forgotLink = document.getElementById("link-forgot-placeholder");
if (forgotLink) {
  forgotLink.addEventListener("click", function (e) {
    e.preventDefault();
    showBanner(
      "warn",
      "La recuperación de contraseña se activa desde Supabase Auth (plantillas de correo). Contacta a soporte si necesitas restablecerla manualmente."
    );
  });
}

if (form) {
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    hideBanner();

    const fd = new FormData(form);
    const email = String(fd.get("email") || "").trim();
    const password = String(fd.get("password") || "");

    if (!email || !password) {
      showBanner("error", "Introduce correo y contraseña.");
      return;
    }

    if (!isSupabaseConfigured()) {
      showBanner("warn", "Configura js/supabase-config.js (url y anonKey).");
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    try {
      const result = await signInWithPassword(email, password);
      if (result.error) {
        showBanner("error", result.error.message || "Credenciales incorrectas.");
        return;
      }
      window.location.href = new URL("solicitud.html", window.location.href).href;
    } catch (err) {
      showBanner("error", err && err.message ? err.message : "Error al iniciar sesión.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}
