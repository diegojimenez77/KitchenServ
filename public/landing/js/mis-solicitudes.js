import { getSession, signOut } from "./api/auth.js";
import { isSupabaseConfigured } from "./api/supabaseClient.js";
import { listMyServicesAsClient } from "./api/services.js";

function pickRelation(row) {
  if (row == null) return null;
  return Array.isArray(row) ? row[0] || null : row;
}

function setBanner(type, text) {
  const el = document.getElementById("mis-solicitudes-banner");
  if (!el) return;
  if (!text) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.className = "registro-status registro-status--" + type;
  el.textContent = text;
}

function setGate(text) {
  const el = document.getElementById("mis-solicitudes-gate");
  if (!el) return;
  if (!text) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  el.textContent = text;
}

async function refreshTable(tbody) {
  if (!tbody) return;
  tbody.replaceChildren();
  const { data, error } = await listMyServicesAsClient();
  if (error) throw error;
  for (const s of data || []) {
    const tr = document.createElement("tr");
    const st = pickRelation(s.service_status);
    const eq = pickRelation(s.equipment);
    const eqLabel =
      eq && (eq.brand || eq.model) ? [eq.brand, eq.model].filter(Boolean).join(" ") : "—";

    tr.appendChild(document.createElement("td")).textContent = String(s.id).slice(0, 8) + "…";
    tr.appendChild(document.createElement("td")).textContent = s.created_at
      ? String(s.created_at).slice(0, 16).replace("T", " ")
      : "—";
    tr.appendChild(document.createElement("td")).textContent = st && st.name ? st.name : "—";
    tr.appendChild(document.createElement("td")).textContent = eqLabel;

    const tdPdf = document.createElement("td");
    if (s.solicitud_pdf_url) {
      const a = document.createElement("a");
      a.href = s.solicitud_pdf_url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.className = "btn btn--secondary";
      a.textContent = "Ver";
      tdPdf.appendChild(a);
    } else {
      tdPdf.textContent = "—";
    }
    tr.appendChild(tdPdf);
    tbody.appendChild(tr);
  }
  if (!(data || []).length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.textContent = "Aún no hay solicitudes vinculadas a tu cuenta.";
    tr.appendChild(td);
    tbody.appendChild(tr);
  }
}

async function init() {
  if (!isSupabaseConfigured()) {
    setGate("Configura js/supabase-config.js para ver tus solicitudes.");
    return;
  }

  const {
    data: { session },
  } = await getSession();
  const emailEl = document.getElementById("mis-solicitudes-email");
  const logoutBtn = document.getElementById("btn-mis-sol-logout");

  if (!session) {
    if (emailEl) emailEl.textContent = "invitado";
    if (logoutBtn) logoutBtn.hidden = true;
    setGate("Inicia sesión como cliente para ver el historial de solicitudes vinculadas a tu cuenta.");
    return;
  }

  if (emailEl) emailEl.textContent = session.user.email || "cliente";
  if (logoutBtn) logoutBtn.hidden = false;
  setGate("");

  logoutBtn?.addEventListener("click", async function () {
    await signOut();
    window.location.href = "login-cliente.html";
  });

  const tbody = document.getElementById("mis-solicitudes-body");
  document.getElementById("btn-mis-sol-reload")?.addEventListener("click", async function () {
    setBanner("", "");
    try {
      await refreshTable(tbody);
    } catch (e) {
      setBanner("error", e.message || "Error al cargar");
    }
  });

  try {
    await refreshTable(tbody);
  } catch (e) {
    setBanner("error", e.message || "Error al cargar");
  }
}

init();
