export function setBanner(type, txt) {
  const el = document.getElementById("fin-msg");
  if (!el) return;
  if (!txt) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.className = "registro-status registro-status--" + type;
  el.textContent = txt;
}

export function pickRelation(row) {
  if (row == null) return null;
  return Array.isArray(row) ? row[0] || null : row;
}

export function fillServicePicker(selectEl, data) {
  if (!selectEl) return;
  const prev = selectEl.value;
  selectEl.replaceChildren();
  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = "— Elegir servicio —";
  selectEl.appendChild(ph);
  
  for (const s of data || []) {
    const o = document.createElement("option");
    o.value = s.id;
    const st = pickRelation(s.service_status);
    const cl = pickRelation(s.clients);
    const eq = pickRelation(s.equipment);
    const stn = st && st.name ? st.name : "?";
    const cname = cl && cl.name ? cl.name : "Cliente";
    const eqbit = eq && (eq.brand || eq.model) ? " · " + [eq.brand, eq.model].filter(Boolean).join(" ") : "";
    o.textContent = String(s.id).slice(0, 8) + "… · " + cname + " · " + stn + eqbit;
    selectEl.appendChild(o);
  }
  if (prev && [...selectEl.options].some(function (opt) { return opt.value === prev; })) {
    selectEl.value = prev;
  }
}

export function renderServiceSummary(summaryEl, ch, pays) {
  if (!summaryEl) return;
  
  summaryEl.hidden = false;
  summaryEl.replaceChildren();

  let paySum = 0;
  for (const p of pays || []) paySum += Number(p.amount) || 0;
  const labor = ch ? Number(ch.labor_cost) || 0 : 0;
  const parts = ch ? Number(ch.parts_cost) || 0 : 0;
  const extra = ch ? Number(ch.extra_cost) || 0 : 0;
  const totalCharges = ch && ch.total != null ? Number(ch.total) : labor + parts + extra;

  const title = document.createElement("p");
  title.style.marginTop = "0";
  title.style.fontWeight = "600";
  title.textContent = "Resumen del servicio seleccionado";
  const dl = document.createElement("dl");
  dl.className = "tec-dl";

  function addRow(k, v) {
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = v;
    dl.appendChild(dt);
    dl.appendChild(dd);
  }

  addRow("Mano de obra registrada", "$" + labor.toFixed(2));
  addRow("Refacciones (cargos)", "$" + parts.toFixed(2));
  addRow("Extras", "$" + extra.toFixed(2));
  addRow("Total cargos", "$" + totalCharges.toFixed(2));
  addRow("Pagos registrados (suma)", "$" + paySum.toFixed(2));
  addRow("Saldo aproximado", "$" + (totalCharges - paySum).toFixed(2));
  
  summaryEl.appendChild(title);
  summaryEl.appendChild(dl);
  
  return { labor, parts, extra };
}

export function renderPaymentsTable(tb, data) {
  if (!tb) return;
  tb.replaceChildren();
  for (const row of data || []) {
    const tr = document.createElement("tr");
    tr.appendChild(document.createElement("td")).textContent = row.payment_date ? String(row.payment_date).slice(0, 19).replace("T", " ") : "—";
    tr.appendChild(document.createElement("td")).textContent = "$" + String(row.amount ?? "");
    tr.appendChild(document.createElement("td")).textContent = row.payment_method || "—";
    
    const tdStatus = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "status-badge status-badge--" + (row.status === "recibido" ? "completado" : "pendiente");
    badge.textContent = row.status || "—";
    tdStatus.appendChild(badge);
    tr.appendChild(tdStatus);
    
    tr.appendChild(document.createElement("td")).textContent = row.service_id ? String(row.service_id).slice(0, 8) + "…" : "—";
    tb.appendChild(tr);
  }
}

export function renderExpensesTable(tb, data) {
  if (!tb) return;
  tb.replaceChildren();
  for (const row of data || []) {
    const tr = document.createElement("tr");
    tr.appendChild(document.createElement("td")).textContent = row.date ? String(row.date).slice(0, 19).replace("T", " ") : "—";
    tr.appendChild(document.createElement("td")).textContent = "$" + String(row.amount ?? "");
    tr.appendChild(document.createElement("td")).textContent = row.category || "—";
    tr.appendChild(document.createElement("td")).textContent = row.description || "—";
    tb.appendChild(tr);
  }
}

export function renderInvoicesTable(tb, data) {
  if (!tb) return;
  tb.replaceChildren();
  for (const row of data || []) {
    const tr = document.createElement("tr");
    tr.appendChild(document.createElement("td")).textContent = row.folio || "—";
    tr.appendChild(document.createElement("td")).textContent = "$" + String(row.total ?? "");
    
    const tdStatus = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "status-badge status-badge--" + (row.status === "emitida" ? "asignado" : "pendiente");
    badge.textContent = row.status || "—";
    tdStatus.appendChild(badge);
    tr.appendChild(tdStatus);
    
    tb.appendChild(tr);
  }
}
