import { getSession, signOut } from "./api/auth.js";
import { isSupabaseConfigured } from "./api/supabaseClient.js";
import { initController, reloadData } from "./controllers/inventarioController.js";

const loginPage = "login-administrador.html";

async function gate() {
  if (!isSupabaseConfigured()) {
    window.location.href = loginPage;
    return null;
  }
  const {
    data: { session },
  } = await getSession();
  if (!session) {
    window.location.replace(loginPage);
    return null;
  }
  const { getSupabase } = await import("./api/supabaseClient.js");
  const sb = getSupabase();
  const { data: prof } = await sb.from("profiles").select("roles(name)").eq("id", session.user.id).maybeSingle();
  const rn = prof && prof.roles && prof.roles.name ? prof.roles.name : "";
  if (rn !== "admin" && rn !== "contador") {
    window.location.replace("panel-tecnico.html");
    return null;
  }
  const emailEl = document.getElementById("admin-session-email");
  if (emailEl) emailEl.textContent = session.user.email || "—";
  return session;
}

async function init() {
  const session = await gate();
  if (!session) return;

  const btnLogout = document.getElementById("btn-admin-logout");
  if (btnLogout) {
    btnLogout.addEventListener("click", async function () {
      btnLogout.disabled = true;
      await signOut();
      window.location.href = loginPage;
    });
  }

  initController();
  await reloadData();
}

init();
