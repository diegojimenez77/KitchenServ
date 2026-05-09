import { getSupabase } from "./supabaseClient.js";

export async function listEquipment(filters = {}) {
  const sb = getSupabase();
  let q = sb.from("equipment").select("*").order("brand");
  if (filters.clientId) q = q.eq("client_id", filters.clientId);
  return q;
}

export async function createEquipment(row) {
  const sb = getSupabase();
  return sb.from("equipment").insert(row).select("*").single();
}

export async function updateEquipment(id, patch) {
  const sb = getSupabase();
  return sb.from("equipment").update(patch).eq("id", id).select("*").single();
}

export async function deleteEquipment(id) {
  const sb = getSupabase();
  return sb.from("equipment").delete().eq("id", id);
}
