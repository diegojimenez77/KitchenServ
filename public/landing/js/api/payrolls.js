import { getSupabase } from "./supabaseClient.js";

export async function listPayrolls(filters = {}) {
  const sb = getSupabase();
  let q = sb
    .from("payrolls")
    .select("*, employees(id, profiles(full_name,email))")
    .order("period_end", { ascending: false });
  if (filters.employeeId) q = q.eq("employee_id", filters.employeeId);
  return q;
}

export async function createPayroll(row) {
  const sb = getSupabase();
  const total =
    Number(row.base_salary || 0) + Number(row.bonuses || 0) - Number(row.deductions || 0);
  return sb.from("payrolls").insert({ ...row, total_paid: row.total_paid ?? total }).select("*").single();
}

export async function updatePayroll(id, patch) {
  const sb = getSupabase();
  return sb.from("payrolls").update(patch).eq("id", id).select("*").single();
}
