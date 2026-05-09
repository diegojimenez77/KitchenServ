import { getSession, signOut } from "./api/auth.js";
import { isSupabaseConfigured } from "./api/supabaseClient.js";
import { initController, reload } from "./controllers/tecnicoController.js";

const loginPage = "login-tecnico.html";

async function gate() {
  const gateEl = document.getElementById("tecnico-panel-gate");
  const emailEl = document.getElementById("tecnico-session-email");
  if (!isSupabaseConfigured()) {
    if (gateEl) {
      gateEl.hidden = false;
      gateEl.textContent = "Configura js/supabase-config.js.";
    }
    return null;
  }
  const {
    data: { session },
  } = await getSession();
  if (!session) {
    window.location.replace(loginPage);
    return null;
  }
  if (emailEl) emailEl.textContent = session.user.email || "—";
  return session;
}

async function init() {
  const session = await gate();
  if (!session) return;

  const btnLogout = document.getElementById("btn-tecnico-logout");
  if (btnLogout) {
    btnLogout.addEventListener("click", async function () {
      btnLogout.disabled = true;
      await signOut();
      window.location.href = loginPage;
    });
  }

  initController();
  await reload();
}

init();
