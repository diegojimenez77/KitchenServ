import { getSession, signOut } from "./api/auth.js";
import { isSupabaseConfigured, getSupabase } from "./api/supabaseClient.js";
import {
  getServiceByIdForAdmin,
  getEmployeeWithProfile,
  assignTechnician,
  listEmployees,
  updateServiceStatus,
  listEvidences,
  addEvidenceUrl,
} from "./api/services.js";
import { uploadServiceEvidence } from "./api/storage.js";
import { buildSolicitudPdfDataFromService } from "./tecnicoSolicitudPdf.mjs";
import { mountServicePartsSection } from "./servicePartsUi.mjs";

const loginPage = "login-administrador.html";

const FX_LABELS = {
  distribuidor: "Distribuidor",
  fecha: "Fecha (formulario)",
  ubicacion: "Ubicación (texto enviado)",
  amperaje: "Amperaje",
  voltaje: "Voltaje",
  presion: "Presión",
  temp_ambiente: "Temp. ambiente",
  temp_cabina: "Temp. cabina",
  tipo_servicio: "Tipo de servicio",
  garantia: "Garantía",
  refacciones: "Refacciones (código)",
};

async function requireAdminOrContador() {
  if (!isSupabaseConfigured()) {
    window.location.replace(loginPage);
    return null;
  }
  const {
    data: { session },
  } = await getSession();
  if (!session) {
    window.location.replace(loginPage);
    return null;
  }
  const sb = getSupabase();
  const { data: prof, error } = await sb.from("profiles").select("roles(name)").eq("id", session.user.id).maybeSingle();
  if (error || !prof) {
    window.location.replace(loginPage);
    return null;
  }
  const roleRow = pickRelation(prof.roles);
  const roleName = roleRow && roleRow.name ? roleRow.name : "";
  if (roleName !== "admin" && roleName !== "contador") {
    window.location.replace("panel-tecnico.html");
    return null;
  }
  return session;
}

function setBanner(type, text) {
  const el = document.getElementById("admin-servicio-banner");
  if (!el) return;
  if (!text) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.className = "registro-status registro-status--" + type;
  el.textContent = text;
}

function pickRelation(row) {
  if (row == null) return null;
  return Array.isArray(row) ? row[0] || null : row;
}

function appendDlSection(container, title, rows) {
  const h = document.createElement("h4");
  h.className = "heading-md tec-sec-title";
  h.textContent = title;
  container.appendChild(h);
  const dl = document.createElement("dl");
  dl.className = "tec-dl";
  for (const [k, v] of rows) {
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    if (v && String(v).length > 400) {
      dd.style.whiteSpace = "pre-wrap";
    }
    dd.textContent = v == null || v === "" ? "—" : String(v);
    dl.appendChild(dt);
    dl.appendChild(dd);
  }
  container.appendChild(dl);
}

function downloadPdfBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 4500);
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

async function loadEvidences(serviceId, ul) {
  ul.replaceChildren();
  const { data, error } = await listEvidences(serviceId);
  if (error) {
    const li = document.createElement("li");
    li.textContent = "Error al listar evidencias";
    ul.appendChild(li);
    return;
  }
  for (const ev of data || []) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = ev.file_url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = ev.type + " · " + String(ev.uploaded_at || "").slice(0, 19);
    li.appendChild(a);
    ul.appendChild(li);
  }
  if (!(data || []).length) {
    const li = document.createElement("li");
    li.textContent = "Sin evidencias aún.";
    ul.appendChild(li);
  }
}

async function renderDetail(svc, assigneeLabel, employees, container) {
  container.replaceChildren();
  container.classList.add("tec-solicitud-detail");

  const head = document.createElement("div");
  head.style.display = "flex";
  head.style.flexWrap = "wrap";
  head.style.justifyContent = "space-between";
  head.style.alignItems = "flex-start";
  head.style.gap = "var(--space-md)";

  const h = document.createElement("h2");
  h.className = "heading-md";
  h.style.margin = "0";
  h.textContent = "Servicio " + String(svc.id).slice(0, 8) + "…";
  head.appendChild(h);

  const btnPdfWrap = document.createElement("div");
  btnPdfWrap.style.display = "flex";
  btnPdfWrap.style.flexWrap = "wrap";
  btnPdfWrap.style.gap = "var(--space-sm)";
  if (svc.solicitud_pdf_url) {
    const aArch = document.createElement("a");
    aArch.href = svc.solicitud_pdf_url;
    aArch.target = "_blank";
    aArch.rel = "noopener noreferrer";
    aArch.className = "btn btn--primary-fill";
    aArch.innerHTML =
      '<span class="material-symbols-outlined" aria-hidden="true">download</span> PDF archivado (envío original)';
    btnPdfWrap.appendChild(aArch);
  }
  const btnPdf = document.createElement("button");
  btnPdf.type = "button";
  btnPdf.className = "btn btn--secondary";
  btnPdf.innerHTML =
    '<span class="material-symbols-outlined" aria-hidden="true">picture_as_pdf</span> Descargar PDF de solicitud';
  btnPdf.addEventListener("click", async function () {
    if (typeof window.KITCHENSERV_buildSolicitudPdfHtml !== "function") {
      setBanner("warn", "Plantilla PDF no cargada. Recarga la página.");
      return;
    }
    if (typeof window.KITCHENSERV_renderSolicitudToPdfBlob !== "function") {
      setBanner("warn", "Motor PDF no cargado. Recarga.");
      return;
    }
    btnPdf.disabled = true;
    try {
      const { data: evid, error: evErr } = await listEvidences(svc.id);
      if (evErr) throw evErr;
      const doc = buildSolicitudPdfDataFromService(svc, evid || []);
      const html = window.KITCHENSERV_buildSolicitudPdfHtml(doc);
      const blob = await window.KITCHENSERV_renderSolicitudToPdfBlob(html);
      downloadPdfBlob(blob, "KitchenServ-servicio-" + String(svc.id).slice(0, 8) + ".pdf");
      setBanner("ok", "PDF generado.");
    } catch (e) {
      console.error(e);
      setBanner("error", (e && e.message) || "No se pudo generar el PDF.");
    } finally {
      btnPdf.disabled = false;
    }
  });
  btnPdfWrap.appendChild(btnPdf);
  head.appendChild(btnPdfWrap);
  container.appendChild(head);

  const client = pickRelation(svc.clients);
  const eq = pickRelation(svc.equipment);
  const loc = pickRelation(svc.client_locations);
  const fx = svc.form_extras && typeof svc.form_extras === "object" ? svc.form_extras : {};
  const stName = svc.service_status && svc.service_status.name ? svc.service_status.name : "—";

  appendDlSection(container, "Resumen", [
    ["Estado", stName],
    ["Técnico asignado", assigneeLabel || "—"],
    ["Alta en sistema", svc.created_at ? String(svc.created_at).slice(0, 19).replace("T", " ") : "—"],
    ["Id interno", String(svc.id)],
  ]);

  appendDlSection(container, "Cliente", [
    ["Nombre", client && client.name ? client.name : "—"],
    ["Correo", client && client.email ? client.email : "—"],
    ["Teléfono", client && client.phone ? client.phone : "—"],
  ]);

  const addr = loc && loc.address ? String(loc.address) : "";
  const lat = loc && loc.latitude != null ? String(loc.latitude) : "";
  const lon = loc && loc.longitude != null ? String(loc.longitude) : "";
  appendDlSection(container, "Ubicación", [
    ["Dirección (registrada)", addr || (fx.ubicacion ? String(fx.ubicacion) : "") || "—"],
    ["Latitud", lat || "—"],
    ["Longitud", lon || "—"],
  ]);

  appendDlSection(container, "Equipo", [
    ["Marca", eq && eq.brand ? eq.brand : "—"],
    ["Modelo", eq && eq.model ? eq.model : "—"],
    ["No. serie", eq && eq.serial_number ? eq.serial_number : "—"],
  ]);

  const falla =
    (svc.failure_description && String(svc.failure_description).trim()) ||
    (svc.description && String(svc.description).trim()) ||
    "";
  appendDlSection(container, "Falla / diagnóstico reportado", [["Descripción", falla ? falla : "—"]]);

  const extrasRows = [];
  const keys = Object.keys(fx).sort();
  for (const key of keys) {
    const label = FX_LABELS[key] || key;
    let val = fx[key];
    if (val != null && typeof val === "object") {
      try {
        val = JSON.stringify(val);
      } catch (_) {
        val = String(val);
      }
    }
    extrasRows.push([label, val != null && val !== "" ? String(val) : "—"]);
  }
  if (extrasRows.length) {
    appendDlSection(container, "Datos adicionales de la solicitud", extrasRows);
  }

  const row = document.createElement("div");
  row.className = "form-grid form-grid--2";
  row.style.marginTop = "1rem";

  const f0 = document.createElement("div");
  f0.className = "field";
  const l0 = document.createElement("label");
  l0.setAttribute("for", "adm-assign-tech");
  l0.textContent = "Asignar o cambiar técnico";
  const selAsg = document.createElement("select");
  selAsg.id = "adm-assign-tech";
  selAsg.className = "field";
  fillEmployeesSelect(selAsg, employees);
  if (svc.assigned_to) selAsg.value = svc.assigned_to;
  const btnAsg = document.createElement("button");
  btnAsg.type = "button";
  btnAsg.className = "btn btn--secondary";
  btnAsg.textContent = "Guardar asignación";
  btnAsg.style.marginTop = "0.5rem";
  btnAsg.addEventListener("click", async function () {
    const empId = selAsg.value;
    if (!empId) {
      setBanner("warn", "Elige un técnico en la lista.");
      return;
    }
    btnAsg.disabled = true;
    try {
      const { error } = await assignTechnician(svc.id, empId);
      if (error) throw error;
      setBanner("ok", "Técnico asignado. Actualizando…");
      window.location.reload();
    } catch (e) {
      setBanner("error", e.message || "Error al asignar");
    } finally {
      btnAsg.disabled = false;
    }
  });
  f0.appendChild(l0);
  f0.appendChild(selAsg);
  f0.appendChild(btnAsg);

  const f1 = document.createElement("div");
  f1.className = "field";
  const l1 = document.createElement("label");
  l1.setAttribute("for", "adm-status-change");
  l1.textContent = "Cambiar estado";
  const sel = document.createElement("select");
  sel.id = "adm-status-change";
  for (const name of ["pendiente", "asignado", "en_proceso", "completado", "cancelado", "facturado"]) {
    const o = document.createElement("option");
    o.value = name;
    o.textContent = name;
    if (svc.service_status && svc.service_status.name === name) o.selected = true;
    sel.appendChild(o);
  }
  const btnSt = document.createElement("button");
  btnSt.type = "button";
  btnSt.className = "btn btn--primary-fill";
  btnSt.textContent = "Guardar estado";
  btnSt.style.marginTop = "0.5rem";
  btnSt.addEventListener("click", async function () {
    btnSt.disabled = true;
    try {
      const { error } = await updateServiceStatus(svc.id, sel.value);
      if (error) throw error;
      if (svc.service_status) svc.service_status.name = sel.value;
      setBanner("ok", "Estado actualizado.");
    } catch (e) {
      setBanner("error", e.message || "Error");
    } finally {
      btnSt.disabled = false;
    }
  });
  f1.appendChild(l1);
  f1.appendChild(sel);
  f1.appendChild(btnSt);

  const f2 = document.createElement("div");
  f2.className = "field";
  const l2 = document.createElement("label");
  l2.setAttribute("for", "adm-ev-file");
  l2.textContent = "Nueva evidencia (imagen)";
  const inp = document.createElement("input");
  inp.type = "file";
  inp.id = "adm-ev-file";
  inp.accept = "image/*";
  const btnUp = document.createElement("button");
  btnUp.type = "button";
  btnUp.className = "btn btn--secondary";
  btnUp.textContent = "Subir evidencia";
  btnUp.style.marginTop = "0.5rem";
  const evList = document.createElement("ul");
  evList.className = "evidence-list";
  btnUp.addEventListener("click", async function () {
    const file = inp.files && inp.files[0];
    if (!file) {
      setBanner("warn", "Elige un archivo.");
      return;
    }
    btnUp.disabled = true;
    try {
      const url = await uploadServiceEvidence(svc.id, file, file.name);
      await addEvidenceUrl(svc.id, url, "after", null);
      setBanner("ok", "Evidencia subida.");
      inp.value = "";
      await loadEvidences(svc.id, evList);
    } catch (e) {
      setBanner("error", e.message || "Error al subir");
    } finally {
      btnUp.disabled = false;
    }
  });
  f2.appendChild(l2);
  f2.appendChild(inp);
  f2.appendChild(btnUp);

  row.appendChild(f0);
  row.appendChild(f1);
  row.appendChild(f2);
  container.appendChild(row);

  const evTitle = document.createElement("h4");
  evTitle.className = "heading-md tec-sec-title";
  evTitle.style.marginTop = "1rem";
  evTitle.textContent = "Evidencias";
  container.appendChild(evTitle);
  container.appendChild(evList);
  await loadEvidences(svc.id, evList);

  await mountServicePartsSection(container, svc, function (type, msg) {
    setBanner(type, msg);
  });
}

function parseServiceId() {
  const u = new URL(window.location.href);
  const id = (u.searchParams.get("id") || "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return null;
  return id;
}

async function init() {
  const session = await requireAdminOrContador();
  if (!session) return;

  const emailEl = document.getElementById("admin-servicio-session");
  if (emailEl) emailEl.textContent = session.user.email || "—";

  document.getElementById("btn-admin-servicio-logout")?.addEventListener("click", async function () {
    await signOut();
    window.location.href = loginPage;
  });

  const sid = parseServiceId();
  const root = document.getElementById("admin-servicio-root");
  if (!sid || !root) {
    if (root) {
      root.innerHTML = "";
      const p = document.createElement("p");
      p.className = "registro-status registro-status--warn";
      p.textContent = "Indica un id de servicio válido en la URL (?id=uuid).";
      root.appendChild(p);
    }
    return;
  }

  try {
    const { data: svc, error } = await getServiceByIdForAdmin(sid);
    if (error) throw error;
    if (!svc) {
      const p = document.createElement("p");
      p.className = "registro-status registro-status--warn";
      p.textContent = "Servicio no encontrado o sin permiso.";
      root.appendChild(p);
      return;
    }

    let assigneeLabel = "";
    if (svc.assigned_to) {
      const { data: emp } = await getEmployeeWithProfile(svc.assigned_to);
      const pr = emp && pickRelation(emp.profiles);
      assigneeLabel = pr && (pr.full_name || pr.email) ? pr.full_name || pr.email : String(svc.assigned_to).slice(0, 8) + "…";
    }

    const { data: employees, error: ee } = await listEmployees(true);
    if (ee) throw ee;

    await renderDetail(svc, assigneeLabel, employees || [], root);
  } catch (e) {
    setBanner("error", e.message || "Error al cargar el servicio");
  }
}

init();
