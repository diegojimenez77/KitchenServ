export function setBanner(type, text) {
  const el = document.getElementById("eq-banner");
  if (!el) return;
  if (!text) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.className = "registro-status registro-status--" + type;
  el.textContent = text;
}

export function renderClientSelect(sel, data) {
  if (!sel) return;
  sel.replaceChildren();
  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = "— Cliente —";
  sel.appendChild(ph);
  for (const c of data || []) {
    const o = document.createElement("option");
    o.value = c.id;
    o.textContent = c.name;
    sel.appendChild(o);
  }
}

export function renderLocationSelect(sel, data) {
  if (!sel) return;
  sel.replaceChildren();
  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = "— Ubicación —";
  sel.appendChild(ph);
  for (const l of data || []) {
    const o = document.createElement("option");
    o.value = l.id;
    o.textContent = (l.address || "Sin dirección") + (l.city ? ", " + l.city : "");
    sel.appendChild(o);
  }
}

export function renderEquipmentTable(tbody, data, onEdit, onDelete) {
  if (!tbody) return;
  tbody.replaceChildren();
  
  for (const eq of data || []) {
    const tr = document.createElement("tr");
    
    tr.appendChild(document.createElement("td")).textContent = eq.brand || "—";
    tr.appendChild(document.createElement("td")).textContent = eq.model || "—";
    tr.appendChild(document.createElement("td")).textContent = eq.serial_number || "—";
    tr.appendChild(document.createElement("td")).textContent = eq.type || "—";
    
    const td = document.createElement("td");
    td.style.display = "flex";
    td.style.gap = "var(--space-sm)";
    
    const b1 = document.createElement("button");
    b1.type = "button";
    b1.className = "btn btn--secondary";
    b1.textContent = "Editar";
    b1.addEventListener("click", function () {
      onEdit(eq);
    });
    
    const b2 = document.createElement("button");
    b2.type = "button";
    b2.className = "btn btn--danger";
    b2.textContent = "Eliminar";
    b2.addEventListener("click", function () {
      onDelete(eq.id);
    });
    
    td.appendChild(b1);
    td.appendChild(b2);
    tr.appendChild(td);
    
    tbody.appendChild(tr);
  }
}
