import { buildSolicitudPdfDataFromService } from "../tecnicoSolicitudPdf.mjs";
import { mountServicePartsSection } from "../servicePartsUi.mjs";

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

export function setBanner(type, text) {
  const el = document.getElementById("tecnico-ui-banner");
  if (!el) return;
  if (!text) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.className = "registro-status registro-status--" + type;
  el.textContent = text;
}

function textCell(t) {
  const td = document.createElement("td");
  td.textContent = t == null || t === "" ? "—" : String(t);
  return td;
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

export async function renderDetail(svc, container, callbacks) {
  container.replaceChildren();
  if (!svc) {
    const p = document.createElement("p");
    p.className = "field-hint";
    p.textContent = "Selecciona un servicio de la tabla.";
    container.appendChild(p);
    return;
  }

  container.classList.add("tec-solicitud-detail");

  const head = document.createElement("div");
  head.style.display = "flex";
  head.style.flexWrap = "wrap";
  head.style.justifyContent = "space-between";
  head.style.alignItems = "flex-start";
  head.style.gap = "var(--space-md)";

  const h = document.createElement("h3");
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
      setBanner("warn", "Plantilla PDF no cargada (solicitudPdfDesign.js). Recarga la página.");
      return;
    }
    if (typeof window.KITCHENSERV_renderSolicitudToPdfBlob !== "function") {
      setBanner("warn", "Motor PDF no cargado (html2pdf / solicitudPdfRender.js). Recarga.");
      return;
    }
    btnPdf.disabled = true;
    try {
      const evid = await callbacks.onListEvidences(svc.id);
      const doc = buildSolicitudPdfDataFromService(svc, evid || []);
      const html = window.KITCHENSERV_buildSolicitudPdfHtml(doc);
      const blob = await window.KITCHENSERV_renderSolicitudToPdfBlob(html);
      const base = "KitchenServ-servicio-" + String(svc.id).slice(0, 8);
      downloadPdfBlob(blob, base + ".pdf");
      setBanner("ok", "PDF generado con los datos del servicio y las evidencias actuales.");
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
  appendDlSection(container, "Falla / diagnóstico reportado", [
    ["Descripción", falla ? falla : "—"],
  ]);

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

  const f1 = document.createElement("div");
  f1.className = "field";
  const l1 = document.createElement("label");
  l1.setAttribute("for", "tec-status-change");
  l1.textContent = "Cambiar estado";
  const sel = document.createElement("select");
  sel.id = "tec-status-change";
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
      await callbacks.onStatusChange(svc.id, sel.value);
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
  l2.setAttribute("for", "tec-ev-file");
  l2.textContent = "Nueva evidencia (imagen)";
  const inp = document.createElement("input");
  inp.type = "file";
  inp.id = "tec-ev-file";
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
      await callbacks.onUploadEvidence(svc.id, file);
      setBanner("ok", "Evidencia subida.");
      inp.value = "";
      await loadEvidences(svc.id, evList, callbacks);
    } catch (e) {
      setBanner("error", e.message || "Error al subir");
    } finally {
      btnUp.disabled = false;
    }
  });
  f2.appendChild(l2);
  f2.appendChild(inp);
  f2.appendChild(btnUp);

  row.appendChild(f1);
  row.appendChild(f2);
  container.appendChild(row);

  const evTitle = document.createElement("h4");
  evTitle.className = "heading-md tec-sec-title";
  evTitle.style.marginTop = "1rem";
  evTitle.textContent = "Evidencias (fotos de la solicitud y cargas del técnico)";
  container.appendChild(evTitle);
  container.appendChild(evList);
  await loadEvidences(svc.id, evList, callbacks);

  await mountServicePartsSection(container, svc, function (type, msg) {
    setBanner(type, msg);
  });

  const hint = document.createElement("p");
  hint.className = "field-hint";
  hint.style.marginTop = "0.75rem";
  hint.textContent =
    "El PDF arma la página de fotos con las evidencias en orden de carga: tipos «general», «before» y «after» como imágenes 1–3; «placa» en su casilla. Si falta una imagen, puede que el envío web no haya terminado o el tipo de evidencia sea otro.";
  container.appendChild(hint);
}

export async function loadEvidences(serviceId, ul, callbacks) {
  ul.replaceChildren();
  let data = null;
  try {
    data = await callbacks.onListEvidences(serviceId);
  } catch (error) {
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

export function renderBandejaTabs(tabRoot, activeBandejaTab, onTabChange) {
  const BANDEJA_TABS = [
    { value: "", label: "Todos" },
    { value: "pendiente", label: "Pendiente" },
    { value: "asignado", label: "Asignado" },
    { value: "en_proceso", label: "En proceso" },
    { value: "completado", label: "Completado" },
    { value: "facturado", label: "Facturado" },
    { value: "cancelado", label: "Cancelado" },
  ];
  if (!tabRoot) return;
  tabRoot.replaceChildren();
  for (const t of BANDEJA_TABS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tecnico-bandeja-tab";
    btn.setAttribute("role", "tab");
    btn.dataset.statusFilter = t.value;
    btn.textContent = t.label;
    
    const on = t.value === activeBandejaTab;
    btn.classList.toggle("tecnico-bandeja-tab--active", on);
    btn.setAttribute("aria-selected", on ? "true" : "false");
    
    btn.addEventListener("click", function () {
      onTabChange(t.value);
    });
    tabRoot.appendChild(btn);
  }
}

export async function selectServiceRow(svc, tr, card, tbody, cardsRoot, detail, callbacks) {
  if (tbody) {
    for (const r of tbody.querySelectorAll("tr")) r.classList.remove("row-selected");
  }
  if (tr) tr.classList.add("row-selected");
  if (cardsRoot) {
    for (const c of cardsRoot.querySelectorAll(".tecnico-svc-card")) {
      c.classList.remove("tecnico-svc-card--active");
    }
  }
  if (card) card.classList.add("tecnico-svc-card--active");
  if (detail) {
    detail.hidden = false;
    await renderDetail(svc, detail, callbacks);
  }
  try {
    if (detail) detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (_) {
    /* ignore */
  }
}

export function renderServiceLists(filtered, tbody, cardsRoot, detail, callbacks) {
  if (!tbody || !cardsRoot) return;
  tbody.replaceChildren();
  cardsRoot.replaceChildren();
  const noServicesAtAll = filtered.length === 0; // Simplified for now

  if (!filtered.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.textContent = noServicesAtAll
      ? "No hay servicios asignados. Cuando el administrador te asigne uno, aparecerá aquí."
      : "No hay servicios en esta bandeja. Prueba otro filtro o actualiza la lista.";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  for (const svc of filtered) {
    const st = svc.service_status && svc.service_status.name ? svc.service_status.name : "—";
    const c = pickRelation(svc.clients);
    const clientName = c && c.name ? c.name : "—";

    const tr = document.createElement("tr");
    tr.style.cursor = "pointer";
    tr.appendChild(textCell(String(svc.id).slice(0, 8)));
    tr.appendChild(textCell(clientName));
    
    const tdStatus = document.createElement("td");
    const spanStatus = document.createElement("span");
    spanStatus.className = `status-badge status-badge--${st.replace(' ', '_')}`;
    spanStatus.textContent = st;
    tdStatus.appendChild(spanStatus);
    tr.appendChild(tdStatus);

    tr.appendChild(textCell(svc.scheduled_date ? String(svc.scheduled_date).slice(0, 16) : "—"));

    const tdAct = document.createElement("td");
    const btnAct = document.createElement("button");
    btnAct.className = "btn btn--secondary";
    btnAct.textContent = "Ver detalle";
    tdAct.appendChild(btnAct);
    tr.appendChild(tdAct);

    tr.addEventListener("click", async function () {
      await selectServiceRow(svc, tr, null, tbody, cardsRoot, detail, callbacks);
    });
    tbody.appendChild(tr);

    const card = document.createElement("article");
    card.className = "glass-card tecnico-svc-card animate-slide-up";
    card.tabIndex = 0;
    const head = document.createElement("div");
    head.className = "tecnico-svc-card__head";
    const idSpan = document.createElement("span");
    idSpan.className = "tecnico-svc-card__id";
    idSpan.textContent = "#" + String(svc.id).slice(0, 8) + "…";
    const stBadge = document.createElement("span");
    stBadge.className = "tecnico-svc-card__status";
    stBadge.textContent = st;
    head.appendChild(idSpan);
    head.appendChild(stBadge);
    const clientP = document.createElement("p");
    clientP.className = "tecnico-svc-card__client";
    clientP.textContent = clientName;
    card.appendChild(head);
    card.appendChild(clientP);
    const hint = document.createElement("p");
    hint.className = "tecnico-svc-card__hint";
    hint.textContent = "Toca para ver detalle e historial";
    card.appendChild(hint);
    async function activate() {
      await selectServiceRow(svc, tr, card, tbody, cardsRoot, detail, callbacks);
    }
    card.addEventListener("click", activate);
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
    cardsRoot.appendChild(card);
  }
}
