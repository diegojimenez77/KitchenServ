import { signUp } from "./api/auth.js";
import { isSupabaseConfigured } from "./api/supabaseClient.js";

const form = document.getElementById("registro-cliente-form");
const banner = document.getElementById("registro-status");
const submitBtn = document.getElementById("btn-registro-submit");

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
    const empresa = String(fd.get("empresa") || "").trim();
    const contacto = String(fd.get("contacto") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const telefono = String(fd.get("telefono") || "").trim();
    const password = String(fd.get("password") || "");
    const password2 = String(fd.get("password_confirm") || "");

    if (!empresa || !email || !password) {
      showBanner("error", "Completa empresa, correo y contraseña.");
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
      showBanner(
        "warn",
        "Configura Supabase en js/supabase-config.js. Mientras tanto puedes usar la solicitud como invitado."
      );
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    const redirect = new URL("solicitud.html", window.location.href).href;
    try {
      const result = await signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirect,
          data: {
            account_type: "cliente",
            full_name: contacto || empresa,
            company_name: empresa,
            contact_name: contacto,
            phone: telefono,
          },
        },
      });

      if (result.error) {
        showBanner("error", result.error.message || "No se pudo completar el registro.");
        return;
      }

      showBanner(
        "ok",
        "Cuenta creada. Revisa tu correo si la verificación está activada en Supabase. Puedes continuar con una nueva solicitud."
      );
      form.reset();
    } catch (err) {
      showBanner("error", err && err.message ? err.message : "Error al registrar.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}
