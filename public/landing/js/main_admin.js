import { getSession, signOut } from "./api/auth.js";
import { isSupabaseConfigured } from "./api/supabaseClient.js";
import { initController, refreshData, setBanner } from "./controllers/adminController.js";

const loginPage = "login-administrador.html";

async function gate() {
  const gateEl = document.getElementById("admin-panel-gate");
  const emailEl = document.getElementById("admin-session-email");
  
  if (!isSupabaseConfigured()) {
    if (gateEl) {
      gateEl.hidden = false;
      gateEl.textContent = "Configura url y anonKey en js/supabase-config.js antes de usar el panel.";
    }
    return null;
  }
  
  const { data: { session } } = await getSession();
  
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

  const logout = document.getElementById("btn-admin-logout");
  if (logout) {
    logout.addEventListener("click", async function () {
      logout.disabled = true;
      await signOut();
      window.location.href = loginPage;
    });
  }

  // Initialize the controller and its event listeners
  initController();

  // Load initial data
  await refreshData();
}

init();
