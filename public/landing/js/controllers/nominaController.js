import { listEmployees } from "../api/services.js";
import { listPayrolls, createPayroll } from "../api/payrolls.js";
import { setBanner, renderEmployeeSelect, renderPayrollTable } from "../components/nominaTable.js";

async function reload(tb, empSel) {
  try {
    const { data: emps, error: errEmps } = await listEmployees(true);
    if (errEmps) throw errEmps;
    renderEmployeeSelect(empSel, emps);

    const { data: rows, error } = await listPayrolls({});
    if (error) throw error;
    renderPayrollTable(tb, rows);
  } catch (err) {
    setBanner("error", err.message);
  }
}

export async function reloadAll() {
  const tb = document.getElementById("nom-body");
  const empSel = document.getElementById("nom-employee");
  await reload(tb, empSel);
}

export function initController() {
  const tb = document.getElementById("nom-body");
  const empSel = document.getElementById("nom-employee");

  document.getElementById("btn-nom-reload")?.addEventListener("click", async function () {
    try {
      setBanner("", "");
      await reload(tb, empSel);
    } catch (e) {
      setBanner("error", e.message);
    }
  });

  document.getElementById("form-nomina")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const emp = empSel.value;
    if (!emp) {
      setBanner("warn", "Elige empleado.");
      return;
    }
    const row = {
      employee_id: emp,
      period_start: document.getElementById("nom-start").value,
      period_end: document.getElementById("nom-end").value,
      base_salary: parseFloat(document.getElementById("nom-base").value) || 0,
      bonuses: parseFloat(document.getElementById("nom-bonus").value) || 0,
      deductions: parseFloat(document.getElementById("nom-ded").value) || 0,
      paid_at: new Date().toISOString(),
    };
    const { error } = await createPayroll(row);
    if (error) setBanner("error", error.message);
    else {
      setBanner("ok", "Nómina registrada.");
      (e.target).reset();
      await reload(tb, empSel);
    }
  });
}
