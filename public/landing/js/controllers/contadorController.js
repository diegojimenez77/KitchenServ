import {
  upsertServiceCharges,
  listPayments,
  createPayment,
  listExpenses,
  createExpense,
  listInvoices,
  createInvoice,
  getServiceCharges,
} from "../api/finance.js";
import { listServicesFinancePicker } from "../api/services.js";
import { 
  setBanner, 
  fillServicePicker, 
  renderServiceSummary,
  renderPaymentsTable,
  renderExpensesTable,
  renderInvoicesTable
} from "../components/contadorTable.js";

async function reloadServicePicker(selectEl) {
  try {
    const { data, error } = await listServicesFinancePicker(400);
    if (error) throw error;
    fillServicePicker(selectEl, data);
  } catch (e1) {
    setBanner("error", (e1 && e1.message) || "No se cargó la lista de servicios");
  }
}

async function refreshServiceFinanceSummary(serviceId) {
  const summaryEl = document.getElementById("fin-service-summary");
  const laborIn = document.getElementById("ch-labor");
  const partsIn = document.getElementById("ch-parts");
  const extraIn = document.getElementById("ch-extra");
  
  if (!serviceId) {
    if (summaryEl) {
      summaryEl.hidden = true;
      summaryEl.replaceChildren();
    }
    return;
  }

  const { data: ch, error: ce } = await getServiceCharges(serviceId);
  if (ce && summaryEl) {
    summaryEl.textContent = ce.message || "Error al cargar cargos";
    return;
  }
  const { data: pays, error: pe } = await listPayments(serviceId);
  if (pe && summaryEl) {
    summaryEl.textContent = pe.message || "Error al cargar pagos";
    return;
  }

  const costs = renderServiceSummary(summaryEl, ch, pays);
  if (costs) {
    if (laborIn) laborIn.value = String(costs.labor);
    if (partsIn) partsIn.value = String(costs.parts);
    if (extraIn) extraIn.value = String(costs.extra);
  }
}

export async function reloadLists() {
  const payBody = document.getElementById("pay-body");
  const expBody = document.getElementById("exp-body");
  const invBody = document.getElementById("inv-body");
  
  try {
    const { data: pData, error: pErr } = await listPayments();
    if (pErr) throw pErr;
    renderPaymentsTable(payBody, pData);
    
    const { data: eData, error: eErr } = await listExpenses();
    if (eErr) throw eErr;
    renderExpensesTable(expBody, eData);
    
    const { data: iData, error: iErr } = await listInvoices();
    if (iErr) throw iErr;
    renderInvoicesTable(invBody, iData);
  } catch (err) {
    setBanner("error", err.message);
  }
}

export async function initController() {
  const chServiceSel = document.getElementById("ch-service");
  const payServiceIn = document.getElementById("pay-service");
  const inServiceIn = document.getElementById("in-service");

  await reloadServicePicker(chServiceSel);

  async function onServiceSelected() {
    const svc = chServiceSel && chServiceSel.value ? chServiceSel.value : "";
    await refreshServiceFinanceSummary(svc);
    if (payServiceIn && svc) payServiceIn.value = svc;
    if (inServiceIn && svc) inServiceIn.value = svc;
  }

  if (chServiceSel) {
    chServiceSel.addEventListener("change", async function () {
      await onServiceSelected();
    });
  }
  await onServiceSelected();

  document.getElementById("btn-reload-fin")?.addEventListener("click", async function () {
    try {
      setBanner("", "");
      await reloadServicePicker(chServiceSel);
      await onServiceSelected();
      await reloadLists();
    } catch (e) {
      setBanner("error", e.message);
    }
  });

  document.getElementById("form-charges")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const svc = chServiceSel && chServiceSel.value ? chServiceSel.value.trim() : "";
    if (!svc) {
      setBanner("warn", "Elige un servicio en la lista.");
      return;
    }
    const row = {
      service_id: svc,
      labor_cost: parseFloat(document.getElementById("ch-labor").value) || 0,
      parts_cost: parseFloat(document.getElementById("ch-parts").value) || 0,
      extra_cost: parseFloat(document.getElementById("ch-extra").value) || 0,
    };
    const { error } = await upsertServiceCharges(row);
    if (error) setBanner("error", error.message);
    else {
      setBanner("ok", "Cargos guardados.");
      await refreshServiceFinanceSummary(svc);
    }
  });

  document.getElementById("form-payment")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const row = {
      service_id: document.getElementById("pay-service").value.trim() || null,
      amount: parseFloat(document.getElementById("pay-amount").value) || 0,
      payment_method: document.getElementById("pay-method").value.trim() || null,
      payment_date: new Date().toISOString(),
      status: document.getElementById("pay-status").value.trim() || "recibido",
    };
    const { error } = await createPayment(row);
    if (error) setBanner("error", error.message);
    else {
      setBanner("ok", "Pago registrado.");
      (e.target).reset();
      await reloadLists();
      const sid = chServiceSel && chServiceSel.value ? chServiceSel.value : "";
      if (sid) await refreshServiceFinanceSummary(sid);
    }
  });

  document.getElementById("form-expense")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const row = {
      description: document.getElementById("ex-desc").value.trim(),
      amount: parseFloat(document.getElementById("ex-amount").value) || 0,
      category: document.getElementById("ex-cat").value.trim() || null,
      date: new Date().toISOString(),
    };
    const { error } = await createExpense(row);
    if (error) setBanner("error", error.message);
    else {
      setBanner("ok", "Gasto registrado.");
      (e.target).reset();
      await reloadLists();
    }
  });

  document.getElementById("form-invoice")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const row = {
      service_id: document.getElementById("in-service").value.trim() || null,
      folio: document.getElementById("in-folio").value.trim(),
      total: parseFloat(document.getElementById("in-total").value) || 0,
      tax: parseFloat(document.getElementById("in-tax").value) || 0,
      rfc_client: document.getElementById("in-rfc").value.trim() || null,
      issued_at: new Date().toISOString(),
      status: document.getElementById("in-status").value.trim() || "emitida",
    };
    const { error } = await createInvoice(row);
    if (error) setBanner("error", error.message);
    else {
      setBanner("ok", "Factura registrada.");
      (e.target).reset();
      await reloadLists();
    }
  });
}
