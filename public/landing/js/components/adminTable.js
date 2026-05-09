/**
 * Componente puro de UI para la tabla de administrador.
 * No debe importar APIs de negocio. Recibe callbacks.
 */

function textCell(t) {
  const td = document.createElement("td");
  td.textContent = t == null || t === "" ? "—" : String(t);
  return td;
}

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

/**
 * Renderiza las métricas agrupadas por estado.
 */
export function renderMetrics(wrapId, rows) {
  const wrap = document.getElementById(wrapId);
  if (!wrap) return;
  wrap.replaceChildren();
  
  const by = {};
  for (const r of rows || []) {
    const n = r.service_status && r.service_status.name ? r.service_status.name : "?";
    by[n] = (by[n] || 0) + 1;
  }
  
  for (const [k, v] of Object.entries(by)) {
    const card = document.createElement("div");
    card.className = "metric-card animate-slide-up";
    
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

/**
 * Renderiza la tabla de servicios y asocia eventos a los callbacks.
 * @param {Array} services Lista de servicios (ya filtrada)
 * @param {Array} employees Lista de empleados (técnicos)
 * @param {Function} onAssign Callback `async function(serviceId, employeeId)` 
 */
export function renderServicesTable(tbodyId, services, employees, onAssign) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  
  tbody.replaceChildren();
  
  if (!services || services.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.textContent = "No se encontraron servicios.";
    td.style.textAlign = "center";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  for (const svc of services) {
    const tr = document.createElement("tr");
    
    const statusName = svc.service_status && svc.service_status.name ? svc.service_status.name : "—";
    const clientName = svc.clients && svc.clients.name ? svc.clients.name : "—";
    const eq = svc.equipment && (svc.equipment.brand || svc.equipment.model)
        ? [svc.equipment.brand, svc.equipment.model].filter(Boolean).join(" ")
        : "—";

    tr.appendChild(textCell(String(svc.id).slice(0, 8) + "…"));
    tr.appendChild(textCell(clientName));
    tr.appendChild(textCell(eq));
    
    const tdStatus = document.createElement("td");
    const spanStatus = document.createElement("span");
    spanStatus.className = `status-badge status-badge--${statusName.replace(' ', '_')}`;
    spanStatus.textContent = statusName;
    tdStatus.appendChild(spanStatus);
    tr.appendChild(tdStatus);

    tr.appendChild(textCell(svc.created_at ? String(svc.created_at).slice(0, 16) : "—"));

    // Detalle
    const tdDet = document.createElement("td");
    const aDet = document.createElement("a");
    aDet.className = "btn btn--secondary";
    aDet.href = "admin-servicio.html?id=" + encodeURIComponent(svc.id);
    aDet.textContent = "Ver";
    tdDet.appendChild(aDet);
    tr.appendChild(tdDet);

    // PDF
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
      badge.className = "admin-pdf-badge" + (pdfSt.kind === "stale" ? " admin-pdf-badge--warn" : " admin-pdf-badge--muted");
      badge.textContent = pdfSt.label;
      badge.title = pdfSt.kind === "stale"
          ? "Sin PDF en servidor tras varios minutos."
          : "PDF en proceso...";
      tdPdf.appendChild(badge);
    }
    tr.appendChild(tdPdf);

    // Asignación
    const tdAct = document.createElement("td");
    tdAct.style.display = "flex";
    tdAct.style.gap = "var(--space-sm)";
    
    const sel = document.createElement("select");
    sel.className = "field";
    sel.style.minWidth = "10rem";
    fillEmployeesSelect(sel, employees);
    if (svc.assigned_to) sel.value = svc.assigned_to;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn--primary-fill";
    btn.textContent = "Asignar";
    
    btn.addEventListener("click", async function () {
      const empId = sel.value;
      if (!empId) {
        alert("Elige un técnico (empleado) en la lista."); // En el controlador mostraremos un banner mejor
        return;
      }
      btn.disabled = true;
      btn.textContent = "Asignando...";
      try {
        await onAssign(svc.id, empId);
      } finally {
        btn.disabled = false;
        btn.textContent = "Asignar";
      }
    });

    tdAct.appendChild(sel);
    tdAct.appendChild(btn);
    tr.appendChild(tdAct);
    
    tbody.appendChild(tr);
  }
}

export function fillTechnicianFilterSelect(selectElId, employees) {
  const selectEl = document.getElementById(selectElId);
  if (!selectEl) return;
  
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
  if (cur && [...selectEl.options].some(opt => opt.value === cur)) {
    selectEl.value = cur;
  }
}

function pickRelation(row) {
  if (row == null) return null;
  return Array.isArray(row) ? row[0] || null : row;
}

export function renderEmployeesTable(tbodyId, data) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  tbody.replaceChildren();
  
  for (const row of data || []) {
    const tr = document.createElement("tr");
    const p = pickRelation(row.profiles);
    tr.appendChild(textCell(String(row.id).slice(0, 8) + "…"));
    tr.appendChild(textCell(row.profile_id ? String(row.profile_id) : "—"));
    tr.appendChild(textCell(p && p.full_name ? p.full_name : "—"));
    tr.appendChild(textCell(p && p.email ? p.email : "—"));
    tr.appendChild(textCell(row.hire_date ? String(row.hire_date).slice(0, 10) : "—"));
    
    const tdActivo = document.createElement("td");
    const spanAct = document.createElement("span");
    spanAct.className = row.is_active ? "status-badge status-badge--completado" : "status-badge status-badge--error";
    spanAct.textContent = row.is_active ? "Sí" : "No";
    tdActivo.appendChild(spanAct);
    tr.appendChild(tdActivo);
    
    tbody.appendChild(tr);
  }
}
