export function setBanner(type, t) {
  const el = document.getElementById("nom-banner");
  if (!el) return;
  if (!t) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.className = "registro-status registro-status--" + type;
  el.textContent = t;
}

export function renderEmployeeSelect(empSel, emps) {
  if (!empSel) return;
  empSel.replaceChildren();
  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = "— Empleado —";
  empSel.appendChild(ph);
  for (const e of emps || []) {
    const p = e.profiles;
    const lab = p && (p.full_name || p.email) ? p.full_name || p.email : e.id;
    const o = document.createElement("option");
    o.value = e.id;
    o.textContent = lab;
    empSel.appendChild(o);
  }
}

export function renderPayrollTable(tb, rows) {
  if (!tb) return;
  tb.replaceChildren();
  for (const row of rows || []) {
    const tr = document.createElement("tr");
    const emp = row.employees;
    const pname = emp && emp.profiles && (emp.profiles.full_name || emp.profiles.email) ? emp.profiles.full_name || emp.profiles.email : "—";
    tr.appendChild(document.createElement("td")).textContent = pname;
    tr.appendChild(document.createElement("td")).textContent = row.period_start || "—";
    tr.appendChild(document.createElement("td")).textContent = row.period_end || "—";
    tr.appendChild(document.createElement("td")).textContent = "$" + String(row.total_paid ?? "");
    tb.appendChild(tr);
  }
}
