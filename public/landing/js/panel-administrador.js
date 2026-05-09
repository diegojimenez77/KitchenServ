import { getSession, signOut } from "./api/auth.js";
import { isSupabaseConfigured } from "./api/supabaseClient.js";
import {
  getServicesForAdmin,
  assignTechnician,
  listEmployees,
  createEmployee,
} from "./api/services.js";

const loginPage = "login-administrador.html";

function pickRelation(row) {
  if (row == null) return null;
  return Array.isArray(row) ? row[0] || null : row;
}

async function gate() {
  const gateEl = document.getElementById("admin-panel-gate");
  const emailEl = document.getElementById("admin-session-email");
  if (!isSupabaseConfigured()) {
    if (gateEl) {
      gateEl.hidden = false;
      gateEl.textContent =
        "Configura url y anonKey en js/supabase-config.js antes de usar el panel.";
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

function setBanner(type, text) {
  const el = document.getElementById("admin-ui-banner");
  if (!el) return;
  el.hidden = !text;
  if (!text) return;
  el.className = "registro-status registro-status--" + type;
  el.textContent = text;
}

function textCell(t) {
  const td = document.createElement("td");
  td.textContent = t == null || t === "" ? "—" : String(t);
  return td;
}

/** Tras este tiempo sin URL de PDF se muestra alerta operativa (archivo en servidor tardío o fallido). */
const PDF_PENDING_THRESHOLD_MS = 20 * 60 * 1000;

function solicitudPdfStatus(svc) {
  const url = svc.solicitud_pdf_url;
  if (url && String(url).trim()) {
    return { kind: "ok", label: "" };
  }
  const created = svc.created_at ? Date.parse(svc.created_at) : NaN;
  const ageMs = Number.isFinite(created) ? Date.now() - created : PDF_PENDING_THRESHOLD_MS + 1;
  if (ageMs > PDF_PENDING_THRESHOLD_MS) {
    return { kind: "stale", label: "PDF pendiente" };
  }
  return { kind: "recent", label: "PDF en proceso" };
}

function renderMetrics(rows) {
  const wrap = document.getElementById("admin-metrics");
  if (!wrap) return;
  wrap.replaceChildren();
  const by = {};
  for (const r of rows || []) {
    const n = r.service_status && r.service_status.name ? r.service_status.name : "?";
    by[n] = (by[n] || 0) + 1;
  }
  for (const [k, v] of Object.entries(by)) {
    const card = document.createElement("div");
    card.className = "metric-card";
    const n = document.createElement("strong");
    n.textContent = String(v);
    const l = document.createElement("span");
    l.className = "metric-card__label";
    l.textContent = k;
    card.appendChild(n);
    card.appendChild(l);
    wrap.appendChild(card);
  }
}

function fillEmployeesSelect(selectEl, employees) {
  selectEl.replaceChildren();
  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = "— Elegir técnico —";
  selectEl.appendChild(ph);
  for (const row of employees || []) {
    const o = document.createElement("option");
    o.value = row.id;
    const p = row.profiles;
    const label = p && (p.full_name || p.email) ? p.full_name || p.email : row.id;
    o.textContent = label;
    selectEl.appendChild(o);
  }
}

let cachedServices = [];
let cachedEmployees = [];
let searchDebounceTimer = null;

function fillTechnicianFilterSelect(selectEl, employees) {
  const cur = selectEl.value;
  selectEl.replaceChildren();
  const all = document.createElement("option");
  all.value = "";
  all.textContent = "Todos";
  selectEl.appendChild(all);
  for (const row of employees || []) {
    const o = document.createElement("option");
    o.value = row.id;
    const p = row.profiles;
    const label = p && (p.full_name || p.email) ? p.full_name || p.email : row.id;
    o.textContent = label;
    selectEl.appendChild(o);
  }
  if (cur && [...selectEl.options].some(function (opt) { return opt.value === cur; })) {
    selectEl.value = cur;
  }
}

function matchesServiceSearch(svc, q) {
  const needle = (q || "").trim().toLowerCase();
  if (!needle) return true;
  const clientName = (svc.clients && svc.clients.name) || "";
  const eq = svc.equipment || {};
  const eqStr = [eq.brand, eq.model, eq.serial_number].filter(Boolean).join(" ");
  const idFull = String(svc.id).toLowerCase();
  const needleCompact = needle.replace(/-/g, "");
  return (
    clientName.toLowerCase().includes(needle) ||
    eqStr.toLowerCase().includes(needle) ||
    idFull.includes(needle) ||
    (needleCompact.length >= 6 && idFull.replace(/-/g, "").includes(needleCompact))
  );
}

function applyFiltersAndRender(tbody) {
  if (!tbody) return;
  const techF = document.getElementById("filter-technician");
  const searchEl = document.getElementById("admin-service-search");
  const techId = techF && techF.value ? techF.value : "";
  const search = searchEl && searchEl.value ? searchEl.value : "";

  let rows = (cachedServices || []).slice();
  if (techId) rows = rows.filter(function (s) { return s.assigned_to === techId; });
  rows = rows.filter(function (s) { return matchesServiceSearch(s, search); });

  tbody.replaceChildren();
  renderMetrics(rows);
  const employees = cachedEmployees;

  for (const svc of rows) {
    const tr = document.createElement("tr");
    const statusName = svc.service_status && svc.service_status.name ? svc.service_status.name : "—";
    const clientName = svc.clients && svc.clients.name ? svc.clients.name : "—";
    const eq =
      svc.equipment && (svc.equipment.brand || svc.equipment.model)
        ? [svc.equipment.brand, svc.equipment.model].filter(Boolean).join(" ")
        : "—";

    tr.appendChild(textCell(String(svc.id).slice(0, 8) + "…"));
    tr.appendChild(textCell(clientName));
    tr.appendChild(textCell(eq));
    tr.appendChild(textCell(statusName));
    tr.appendChild(textCell(svc.created_at ? String(svc.created_at).slice(0, 16) : "—"));

    const tdDet = document.createElement("td");
    const aDet = document.createElement("a");
    aDet.className = "btn btn--secondary";
    aDet.href = "admin-servicio.html?id=" + encodeURIComponent(svc.id);
    aDet.textContent = "Ver";
    tdDet.appendChild(aDet);
    tr.appendChild(tdDet);

    const tdPdf = document.createElement("td");
    const pdfSt = solicitudPdfStatus(svc);
    if (svc.solicitud_pdf_url) {
      const aPdf = document.createElement("a");
      aPdf.className = "btn btn--secondary";
      aPdf.href = svc.solicitud_pdf_url;
      aPdf.target = "_blank";
      aPdf.rel = "noopener noreferrer";
      aPdf.textContent = "Descargar";
      tdPdf.appendChild(aPdf);
    } else {
      const badge = document.createElement("span");
      badge.className =
        "admin-pdf-badge" +
        (pdfSt.kind === "stale" ? " admin-pdf-badge--warn" : " admin-pdf-badge--muted");
      badge.textContent = pdfSt.label;
      badge.title =
        pdfSt.kind === "stale"
          ? "Sin PDF en servidor tras varios minutos. Revisar carga o pedir al cliente el archivo."
          : "La solicitud es reciente; el PDF puede estar subiendo aún.";
      tdPdf.appendChild(badge);
    }
    tr.appendChild(tdPdf);

    const tdAct = document.createElement("td");
    const sel = document.createElement("select");
    sel.className = "field";
    sel.style.minWidth = "10rem";
    sel.dataset.serviceId = svc.id;
    fillEmployeesSelect(sel, employees);
    if (svc.assigned_to) sel.value = svc.assigned_to;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn--secondary";
    btn.textContent = "Asignar";
    btn.addEventListener("click", async function () {
      const empId = sel.value;
      if (!empId) {
        setBanner("warn", "Elige un técnico (empleado) en la lista.");
        return;
      }
      btn.disabled = true;
      setBanner("warn", "Asignando…");
      try {
        const { error: e2 } = await assignTechnician(svc.id, empId);
        if (e2) throw e2;
        setBanner("ok", "Técnico asignado.");
        await refreshServices(tbody, document.getElementById("filter-status")?.value || "");
      } catch (e) {
        setBanner("error", e.message || "Error al asignar");
      } finally {
        btn.disabled = false;
      }
    });

    tdAct.appendChild(sel);
    tdAct.appendChild(btn);
    tr.appendChild(tdAct);
    tbody.appendChild(tr);
  }
}

async function refreshEmployeesTable(tbody) {
  if (!tbody) return;
  const { data, error } = await listEmployees(false);
  if (error) throw error;
  tbody.replaceChildren();
  for (const row of data || []) {
    const tr = document.createElement("tr");
    const p = pickRelation(row.profiles);
    tr.appendChild(textCell(String(row.id).slice(0, 8) + "…"));
    tr.appendChild(textCell(row.profile_id ? String(row.profile_id) : "—"));
    tr.appendChild(textCell(p && p.full_name ? p.full_name : "—"));
    tr.appendChild(textCell(p && p.email ? p.email : "—"));
    tr.appendChild(textCell(row.hire_date ? String(row.hire_date).slice(0, 10) : "—"));
    tr.appendChild(textCell(row.is_active ? "Sí" : "No"));
    tbody.appendChild(tr);
  }
}

async function refreshServices(tbody, filterStatus) {
  const { data, error } = await getServicesForAdmin(filterStatus || null);
  if (error) throw error;
  cachedServices = data || [];

  const { data: employees, error: ee } = await listEmployees(true);
  if (ee) throw ee;
  cachedEmployees = employees || [];

  const techSel = document.getElementById("filter-technician");
  if (techSel) fillTechnicianFilterSelect(techSel, cachedEmployees);

  applyFiltersAndRender(tbody);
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

  const tbody = document.getElementById("admin-services-body");
  const empTbody = document.getElementById("admin-employees-body");
  const filter = document.getElementById("filter-status");
  const btnReload = document.getElementById("btn-admin-reload");
  const techFilter = document.getElementById("filter-technician");
  const searchInput = document.getElementById("admin-service-search");

  async function reload() {
    if (!tbody) return;
    setBanner("", "");
    try {
      await refreshServices(tbody, filter && filter.value ? filter.value : "");
      await refreshEmployeesTable(empTbody);
    } catch (e) {
      setBanner("error", e.message || "Error al cargar servicios");
    }
  }

  if (filter) filter.addEventListener("change", reload);
  if (btnReload) btnReload.addEventListener("click", reload);
  if (techFilter) {
    techFilter.addEventListener("change", function () {
      if (tbody) applyFiltersAndRender(tbody);
    });
  }
  if (searchInput && tbody) {
    searchInput.addEventListener("input", function () {
      if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(function () {
        applyFiltersAndRender(tbody);
      }, 220);
    });
  }

  const empForm = document.getElementById("form-new-employee");
  if (empForm) {
    empForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const pid = document.getElementById("emp-profile-id").value.trim();
      if (!pid) {
        setBanner("warn", "Indica el UUID de perfil (auth.users) del técnico.");
        return;
      }
      const btn = empForm.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        const { error } = await createEmployee({
          profile_id: pid,
          is_active: true,
          hire_date: new Date().toISOString().slice(0, 10),
        });
        if (error) throw error;
        setBanner("ok", "Empleado registrado. Ya puede asignarse en servicios.");
        empForm.reset();
        await reload();
      } catch (err) {
        setBanner("error", err.message || "Error al crear empleado");
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  await reload();
}

init();
