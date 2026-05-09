import { signUp } from "./api/auth.js";
import { isSupabaseConfigured } from "./api/supabaseClient.js";

const form = document.getElementById("registro-administrador-form");
const banner = document.getElementById("registro-admin-status");
const submitBtn = document.getElementById("btn-registro-admin-submit");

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

if (form) {
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    hideBanner();

    const fd = new FormData(form);
    const nombre = String(fd.get("nombre_completo") || "").trim();
    const cargo = String(fd.get("cargo") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const telefono = String(fd.get("telefono") || "").trim();
    const password = String(fd.get("password") || "");
    const password2 = String(fd.get("password_confirm") || "");

    if (!nombre || !email || !password) {
      showBanner("error", "Completa nombre, correo y contraseña.");
      return;
    }
    if (password.length < 8) {
      showBanner("error", "La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== password2) {
      showBanner("error", "Las contraseñas no coinciden.");
      return;
    }

    if (!isSupabaseConfigured()) {
      showBanner("warn", "Configura js/supabase-config.js.");
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    const afterVerify = new URL("login-administrador.html", window.location.href).href;
    try {
      const result = await signUp({
        email,
        password,
        options: {
          emailRedirectTo: afterVerify,
          data: {
            account_type: "admin",
            full_name: nombre,
            phone: telefono,
            job_title: cargo,
          },
        },
      });
      if (result.error) {
        showBanner("error", result.error.message || "No se pudo completar el registro.");
        return;
      }
      showBanner(
        "ok",
        "Solicitud de alta registrada. Revisa tu correo si aplica verificación en Supabase; después entra con el login de administrador."
      );
      form.reset();
    } catch (err) {
      showBanner("error", err && err.message ? err.message : "Error al registrar.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}
