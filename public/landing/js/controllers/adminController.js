import { getServicesForAdmin, assignTechnician, listEmployees, createEmployee } from "../api/services.js";
import { renderServicesTable, renderMetrics, fillTechnicianFilterSelect, renderEmployeesTable } from "../components/adminTable.js";

let cachedServices = [];
let cachedEmployees = [];
let searchDebounceTimer = null;

export function setBanner(type, text) {
  const el = document.getElementById("admin-ui-banner");
  if (!el) return;
  el.hidden = !text;
  if (!text) return;
  el.className = "registro-status registro-status--" + type;
  el.innerHTML = text; // Allow HTML for icons if needed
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

function applyFiltersAndRender() {
  const techF = document.getElementById("filter-technician");
  const searchEl = document.getElementById("admin-service-search");
  const techId = techF && techF.value ? techF.value : "";
  const search = searchEl && searchEl.value ? searchEl.value : "";

  let rows = (cachedServices || []).slice();
  if (techId) rows = rows.filter(s => s.assigned_to === techId);
  rows = rows.filter(s => matchesServiceSearch(s, search));

  renderMetrics("admin-metrics", rows);
  
  renderServicesTable("admin-services-body", rows, cachedEmployees, async (serviceId, employeeId) => {
    setBanner("warn", "Asignando técnico...");
    try {
      const { error } = await assignTechnician(serviceId, employeeId);
      if (error) throw error;
      setBanner("ok", "Técnico asignado exitosamente.");
      await refreshData();
    } catch (e) {
      setBanner("error", e.message || "Error al asignar técnico");
    }
  });
}

export async function refreshData() {
  const filter = document.getElementById("filter-status");
  const filterStatus = filter && filter.value ? filter.value : "";
  
  try {
    const { data: sData, error: sErr } = await getServicesForAdmin(filterStatus || null);
    if (sErr) throw sErr;
    cachedServices = sData || [];

    const { data: eData, error: eErr } = await listEmployees(true);
    if (eErr) throw eErr;
    cachedEmployees = eData || [];

    fillTechnicianFilterSelect("filter-technician", cachedEmployees);
    applyFiltersAndRender();
    
    // Refresh employee table data as well (all employees)
    const { data: allEmp, error: allEmpErr } = await listEmployees(false);
    if (!allEmpErr) {
      renderEmployeesTable("admin-employees-body", allEmp);
    }
  } catch (e) {
    setBanner("error", e.message || "Error al cargar datos.");
  }
}

export function initController() {
  const filter = document.getElementById("filter-status");
  const btnReload = document.getElementById("btn-admin-reload");
  const techFilter = document.getElementById("filter-technician");
  const searchInput = document.getElementById("admin-service-search");

  if (filter) filter.addEventListener("change", refreshData);
  if (btnReload) btnReload.addEventListener("click", () => {
    setBanner("", "");
    refreshData();
  });
  if (techFilter) {
    techFilter.addEventListener("change", applyFiltersAndRender);
  }
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(applyFiltersAndRender, 220);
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
        await refreshData();
      } catch (err) {
        setBanner("error", err.message || "Error al crear empleado");
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }
}
