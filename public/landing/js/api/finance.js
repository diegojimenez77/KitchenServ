import { getSupabase } from "./supabaseClient.js";

export async function getServiceCharges(serviceId) {
  const sb = getSupabase();
  if (!serviceId) return { data: null, error: null };
  return sb.from("service_charges").select("*").eq("service_id", serviceId).maybeSingle();
}

export async function upsertServiceCharges(row) {
  const sb = getSupabase();
  const { service_id, labor_cost, parts_cost, extra_cost } = row;
  const total =
    Number(labor_cost || 0) +
    Number(parts_cost || 0) +
    Number(extra_cost || 0);
  const patch = { ...row, total };
  const { data: existing } = await sb.from("service_charges").select("id").eq("service_id", service_id).maybeSingle();
  if (existing?.id) {
    return sb.from("service_charges").update(patch).eq("id", existing.id).select("*").single();
  }
  return sb.from("service_charges").insert(patch).select("*").single();
}

export async function listPayments(serviceId) {
  const sb = getSupabase();
  let q = sb.from("payments").select("*").order("payment_date", { ascending: false });
  if (serviceId) q = q.eq("service_id", serviceId);
  return q;
}

export async function createPayment(row) {
  const sb = getSupabase();
  return sb.from("payments").insert(row).select("*").single();
}

export async function listInvoices() {
  const sb = getSupabase();
  return sb.from("invoices").select("*").order("issued_at", { ascending: false });
}

export async function createInvoice(row) {
  const sb = getSupabase();
  return sb.from("invoices").insert(row).select("*").single();
}

export async function updateInvoice(id, patch) {
  const sb = getSupabase();
  return sb.from("invoices").update(patch).eq("id", id).select("*").single();
}

export async function listExpenses() {
  const sb = getSupabase();
  return sb.from("expenses").select("*").order("date", { ascending: false });
}

export async function createExpense(row) {
  const sb = getSupabase();
  return sb.from("expenses").insert(row).select("*").single();
}
