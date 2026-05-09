import { getSupabase } from "./supabaseClient.js";

export async function listInventoryItems() {
  const sb = getSupabase();
  return sb.from("inventory_items").select("*").order("name");
}

export async function createInventoryItem(row) {
  const sb = getSupabase();
  return sb.from("inventory_items").insert(row).select("*").single();
}

export async function updateInventoryItem(id, patch) {
  const sb = getSupabase();
  return sb.from("inventory_items").update(patch).eq("id", id).select("*").single();
}

export async function deleteInventoryItem(id) {
  const sb = getSupabase();
  return sb.from("inventory_items").delete().eq("id", id);
}

export async function listMovements(itemId) {
  const sb = getSupabase();
  let q = sb.from("inventory_movements").select("*").order("created_at", { ascending: false });
  if (itemId) q = q.eq("item_id", itemId);
  return q;
}

export async function createMovement(row) {
  const sb = getSupabase();
  return sb.from("inventory_movements").insert(row).select("*").single();
}

export async function listLowStock() {
  const sb = getSupabase();
  const { data, error } = await sb.from("inventory_items").select("*");
  if (error) return { data: null, error };
  const rows = (data || []).filter(function (it) {
    return Number(it.stock || 0) <= Number(it.min_stock || 0);
  });
  return { data: rows, error: null };
}

/** Refacciones usadas en servicio (precio histórico al registrar). */
export async function addServicePart(row) {
  const sb = getSupabase();
  const r = { ...row };
  if (r.price_at_time == null && r.item_id) {
    const { data: it } = await sb.from("inventory_items").select("price").eq("id", r.item_id).maybeSingle();
    r.price_at_time = it?.price ?? 0;
  }
  return sb.from("service_parts").insert(r).select("*").single();
}

export async function listServiceParts(serviceId) {
  const sb = getSupabase();
  return sb
    .from("service_parts")
    .select("*, inventory_items(name,sku,unit)")
    .eq("service_id", serviceId);
}

/** Registra pieza en el servicio y genera salida de inventario (mismo precio histórico que addServicePart). */
export async function registerServicePartWithStock(serviceId, itemId, quantity) {
  const q = Number(quantity);
  if (!(q > 0)) return { data: null, error: new Error("Indica una cantidad mayor a cero.") };
  const { error: e1 } = await addServicePart({ service_id: serviceId, item_id: itemId, quantity: q });
  if (e1) return { data: null, error: e1 };
  return createMovement({
    item_id: itemId,
    type: "salida",
    quantity: q,
    reason: "Refacción servicio",
    related_service_id: serviceId,
  });
}
