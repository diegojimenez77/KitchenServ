import { getSupabase } from "./supabaseClient.js";

export async function listClients() {
  const sb = getSupabase();
  return sb.from("clients").select("*").order("name");
}

export async function getClient(id) {
  const sb = getSupabase();
  return sb.from("clients").select("*").eq("id", id).maybeSingle();
}

export async function createClient(row) {
  const sb = getSupabase();
  return sb.from("clients").insert(row).select("*").single();
}

export async function updateClient(id, patch) {
  const sb = getSupabase();
  return sb.from("clients").update(patch).eq("id", id).select("*").single();
}

export async function deleteClient(id) {
  const sb = getSupabase();
  return sb.from("clients").delete().eq("id", id);
}

/** Cliente enlazado al usuario Auth actual (registro cliente). */
export async function fetchMyLinkedClient() {
  const sb = getSupabase();
  const { data: u, error: e1 } = await sb.auth.getUser();
  if (e1) return { data: null, error: e1 };
  const uid = u.user?.id;
  if (!uid) return { data: null, error: null };
  return sb.from("clients").select("*").eq("auth_user_id", uid).maybeSingle();
}

export async function listLocations(clientId) {
  const sb = getSupabase();
  return sb.from("client_locations").select("*").eq("client_id", clientId);
}

export async function createLocation(row) {
  const sb = getSupabase();
  return sb.from("client_locations").insert(row).select("*").single();
}

export async function updateLocation(id, patch) {
  const sb = getSupabase();
  return sb.from("client_locations").update(patch).eq("id", id).select("*").single();
}

export async function deleteLocation(id) {
  const sb = getSupabase();
  return sb.from("client_locations").delete().eq("id", id);
}
