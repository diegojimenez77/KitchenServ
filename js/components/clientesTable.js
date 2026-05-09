export function setBanner(type, text) {
  const el = document.getElementById("crm-banner");
  if (!el) return;
  if (!text) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.className = "registro-status registro-status--" + type;
  el.textContent = text;
}

export function renderClientsTable(tbody, clientSelect, data, onEdit, onDelete) {
  if (tbody) tbody.replaceChildren();
  if (clientSelect) {
    clientSelect.replaceChildren();
    const ph = document.createElement("option");
    ph.value = "";
    ph.textContent = "— Cliente —";
    clientSelect.appendChild(ph);
  }
  
  for (const c of data || []) {
    if (clientSelect) {
      const o = document.createElement("option");
      o.value = c.id;
      o.textContent = c.name;
      clientSelect.appendChild(o);
    }
    
    if (tbody) {
      const tr = document.createElement("tr");
      
      const tdN = document.createElement("td");
      tdN.textContent = c.name;
      tr.appendChild(tdN);
      
      const tdE = document.createElement("td");
      tdE.textContent = c.email || "—";
      tr.appendChild(tdE);
      
      const tdP = document.createElement("td");
      tdP.textContent = c.phone || "—";
      tr.appendChild(tdP);
      
      const tdA = document.createElement("td");
      tdA.style.display = "flex";
      tdA.style.gap = "var(--space-sm)";
      
      const btnE = document.createElement("button");
      btnE.type = "button";
      btnE.className = "btn btn--secondary";
      btnE.textContent = "Editar";
      btnE.addEventListener("click", function () {
        onEdit(c);
      });
      
      const btnD = document.createElement("button");
      btnD.type = "button";
      btnD.className = "btn btn--danger";
      btnD.textContent = "Eliminar";
      btnD.addEventListener("click", function () {
        onDelete(c.id);
      });
      
      tdA.appendChild(btnE);
      tdA.appendChild(btnD);
      tr.appendChild(tdA);
      
      tbody.appendChild(tr);
    }
  }
}

export function renderLocationsTable(tbody, data, onEdit) {
  if (!tbody) return;
  tbody.replaceChildren();
  
  for (const loc of data || []) {
    const tr = document.createElement("tr");
    
    const tdAddr = document.createElement("td");
    tdAddr.textContent = loc.address || "—";
    tr.appendChild(tdAddr);
    
    const tdCity = document.createElement("td");
    tdCity.textContent = loc.city || "—";
    tr.appendChild(tdCity);
    
    const tdGps = document.createElement("td");
    tdGps.textContent = loc.latitude != null && loc.longitude != null ? loc.latitude + ", " + loc.longitude : "—";
    tr.appendChild(tdGps);
    
    const tdA = document.createElement("td");
    const btnE = document.createElement("button");
    btnE.type = "button";
    btnE.className = "btn btn--secondary";
    btnE.textContent = "Editar";
    btnE.addEventListener("click", function () {
      onEdit(loc);
    });
    
    tdA.appendChild(btnE);
    tr.appendChild(tdA);
    
    tbody.appendChild(tr);
  }
}
