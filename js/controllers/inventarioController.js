import {
  listInventoryItems,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  createMovement,
  listMovements,
  listLowStock,
  addServicePart,
} from "../api/inventory.js";
import { setBanner, renderLowStockTable, renderItemsTable, renderMovementsTable, fillItemSelects } from "../components/inventarioTable.js";

async function reloadItems() {
  const body = document.getElementById("inv-body");
  const lowBody = document.getElementById("inv-low-body");
  
  try {
    const { data, error } = await listInventoryItems();
    if (error) throw error;
    
    renderItemsTable(body, data, (it) => {
      document.getElementById("i-id").value = it.id;
      document.getElementById("i-name").value = it.name || "";
      document.getElementById("i-sku").value = it.sku || "";
      document.getElementById("i-unit").value = it.unit || "";
      document.getElementById("i-cost").value = it.cost != null ? String(it.cost) : "";
      document.getElementById("i-price").value = it.price != null ? String(it.price) : "";
      document.getElementById("i-stock").value = it.stock != null ? String(it.stock) : "";
      document.getElementById("i-min").value = it.min_stock != null ? String(it.min_stock) : "";
      document.getElementById("i-desc").value = it.description || "";
    }, async (id) => {
      const { error: e2 } = await deleteInventoryItem(id);
      if (e2) setBanner("error", e2.message);
      else {
        setBanner("ok", "Eliminado.");
        await reloadData();
      }
    });

    fillItemSelects(data);
    
    const { data: lowData, error: lowErr } = await listLowStock();
    if (!lowErr) {
      renderLowStockTable(lowBody, lowData);
    }
  } catch (err) {
    setBanner("error", err.message);
  }
}

async function reloadMovements() {
  const mt = document.getElementById("mov-body");
  try {
    const { data: movements, error: movErr } = await listMovements();
    if (movErr) throw movErr;
    renderMovementsTable(mt, movements);
  } catch (err) {
    setBanner("error", err.message);
  }
}

export async function reloadData() {
  await reloadItems();
  await reloadMovements();
}

export function initController() {
  document.getElementById("form-item")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const id = document.getElementById("i-id").value.trim();
    const row = {
      name: document.getElementById("i-name").value.trim(),
      sku: document.getElementById("i-sku").value.trim() || null,
      unit: document.getElementById("i-unit").value.trim() || null,
      cost: parseFloat(document.getElementById("i-cost").value) || null,
      price: parseFloat(document.getElementById("i-price").value) || null,
      stock: parseFloat(document.getElementById("i-stock").value) || 0,
      min_stock: parseFloat(document.getElementById("i-min").value) || 0,
      description: document.getElementById("i-desc").value.trim() || null,
    };
    try {
      if (id) {
        const { error } = await updateInventoryItem(id, row);
        if (error) throw error;
        setBanner("ok", "Artículo actualizado.");
      } else {
        const { error } = await createInventoryItem(row);
        if (error) throw error;
        setBanner("ok", "Artículo creado.");
      }
      document.getElementById("i-id").value = "";
      (e.target).reset();
      await reloadData();
    } catch (err) {
      setBanner("error", err.message || "Error");
    }
  });

  document.getElementById("form-move")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const itemId = document.getElementById("m-item").value;
    const type = document.getElementById("m-type").value;
    const qty = parseFloat(document.getElementById("m-qty").value);
    const reason = document.getElementById("m-reason").value.trim() || null;
    const srv = document.getElementById("m-service").value.trim() || null;
    if (!itemId || !type || !(qty > 0)) {
      setBanner("warn", "Completa artículo, tipo y cantidad.");
      return;
    }
    try {
      const { error } = await createMovement({
        item_id: itemId,
        type,
        quantity: qty,
        reason,
        related_service_id: srv || null,
      });
      if (error) throw error;
      setBanner("ok", "Movimiento registrado.");
      (e.target).reset();
      await reloadData();
    } catch (err) {
      setBanner("error", err.message || "Error (¿stock suficiente?)");
    }
  });

  document.getElementById("form-part")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const serviceId = document.getElementById("p-service").value.trim();
    const itemId = document.getElementById("p-item").value;
    const qty = parseFloat(document.getElementById("p-qty").value);
    if (!serviceId || !itemId || !(qty > 0)) {
      setBanner("warn", "Completa servicio, pieza y cantidad.");
      return;
    }
    try {
      const { error } = await addServicePart({ service_id: serviceId, item_id: itemId, quantity: qty });
      if (error) throw error;
      setBanner("ok", "Refacción ligada al servicio (ajusta inventario con movimiento si aplica).");
      (e.target).reset();
    } catch (err) {
      setBanner("error", err.message || "Error");
    }
  });

  document.getElementById("btn-inv-reload")?.addEventListener("click", async function () {
    setBanner("", "");
    await reloadData();
  });
}
