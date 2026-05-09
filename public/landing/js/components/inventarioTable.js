export function setBanner(type, text) {
  const el = document.getElementById("inv-banner");
  if (!el) return;
  if (!text) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.className = "registro-status registro-status--" + type;
  el.textContent = text;
}

export function renderLowStockTable(lowBody, data) {
  if (!lowBody) return;
  lowBody.replaceChildren();
  for (const it of data || []) {
    const tr = document.createElement("tr");
    
    const tdName = document.createElement("td");
    tdName.textContent = it.name || "";
    tr.appendChild(tdName);
    
    const tdStock = document.createElement("td");
    tdStock.textContent = String(it.stock);
    tdStock.style.color = "var(--color-error)";
    tdStock.style.fontWeight = "600";
    tr.appendChild(tdStock);
    
    const tdMin = document.createElement("td");
    tdMin.textContent = String(it.min_stock);
    tr.appendChild(tdMin);
    
    lowBody.appendChild(tr);
  }
}

export function renderItemsTable(body, data, onEdit, onDelete) {
  if (!body) return;
  body.replaceChildren();
  for (const it of data || []) {
    const tr = document.createElement("tr");
    
    const tdName = document.createElement("td");
    tdName.textContent = it.name || "—";
    tr.appendChild(tdName);
    
    const tdSku = document.createElement("td");
    tdSku.textContent = it.sku || "—";
    tr.appendChild(tdSku);
    
    const tdStock = document.createElement("td");
    tdStock.textContent = String(it.stock ?? "0");
    tr.appendChild(tdStock);
    
    const tdMin = document.createElement("td");
    tdMin.textContent = String(it.min_stock ?? "0");
    tr.appendChild(tdMin);
    
    const tdActs = document.createElement("td");
    tdActs.style.display = "flex";
    tdActs.style.gap = "var(--space-sm)";
    
    const be = document.createElement("button");
    be.type = "button";
    be.className = "btn btn--secondary";
    be.textContent = "Editar";
    be.addEventListener("click", function () {
      onEdit(it);
    });
    
    const bd = document.createElement("button");
    bd.type = "button";
    bd.className = "btn btn--danger";
    bd.textContent = "Eliminar";
    bd.addEventListener("click", function () {
      onDelete(it.id);
    });
    
    tdActs.appendChild(be);
    tdActs.appendChild(bd);
    tr.appendChild(tdActs);
    body.appendChild(tr);
  }
}

export function renderMovementsTable(mt, movements) {
  if (!mt) return;
  mt.replaceChildren();
  for (const m of movements || []) {
    const tr = document.createElement("tr");
    
    const tdDate = document.createElement("td");
    tdDate.textContent = m.created_at ? String(m.created_at).slice(0, 19).replace("T", " ") : "";
    tr.appendChild(tdDate);
    
    const tdType = document.createElement("td");
    const span = document.createElement("span");
    span.className = m.type === "entrada" ? "status-badge status-badge--completado" : "status-badge status-badge--error";
    span.textContent = m.type;
    tdType.appendChild(span);
    tr.appendChild(tdType);
    
    const tdQty = document.createElement("td");
    tdQty.textContent = String(m.quantity);
    tr.appendChild(tdQty);
    
    const tdReason = document.createElement("td");
    tdReason.textContent = m.reason || "—";
    tr.appendChild(tdReason);
    
    mt.appendChild(tr);
  }
}

export function fillItemSelects(data) {
  for (const id of ["m-item", "p-item"]) {
    const sel = document.getElementById(id);
    if (!sel) continue;
    const v = sel.value;
    sel.replaceChildren();
    const ph = document.createElement("option");
    ph.value = "";
    ph.textContent = "— Artículo —";
    sel.appendChild(ph);
    for (const it of data || []) {
      const o = document.createElement("option");
      o.value = it.id;
      o.textContent = (it.name || "") + " (" + String(it.stock) + ")";
      sel.appendChild(o);
    }
    sel.value = v;
  }
}
