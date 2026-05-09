import { listClients } from "../api/clients.js";
import { listEquipment, createEquipment, updateEquipment, deleteEquipment } from "../api/equipment.js";
import { setBanner, renderClientSelect, renderLocationSelect, renderEquipmentTable } from "../components/equiposTable.js";

async function loadClientSelect() {
  const sel = document.getElementById("eq-client");
  try {
    const { data, error } = await listClients();
    if (error) throw error;
    renderClientSelect(sel, data);
  } catch (err) {
    setBanner("error", err.message);
  }
}

async function loadLocationSelect(clientId) {
  const sel = document.getElementById("eq-location");
  if (!clientId) {
    renderLocationSelect(sel, []);
    return;
  }
  try {
    const { listLocations } = await import("../api/clients.js");
    const { data, error } = await listLocations(clientId);
    if (error) throw error;
    renderLocationSelect(sel, data);
  } catch (err) {
    setBanner("error", err.message);
  }
}

async function refreshTable(clientId) {
  const tbody = document.getElementById("eq-body");
  if (!clientId) {
    if (tbody) tbody.replaceChildren();
    return;
  }
  try {
    const { data, error } = await listEquipment({ clientId });
    if (error) throw error;
    
    renderEquipmentTable(tbody, data, (eq) => {
      document.getElementById("e-id").value = eq.id;
      document.getElementById("e-type").value = eq.type || "";
      document.getElementById("e-brand").value = eq.brand || "";
      document.getElementById("e-model").value = eq.model || "";
      document.getElementById("e-serial").value = eq.serial_number || "";
      document.getElementById("e-notes").value = eq.notes || "";
    }, async (id) => {
      const { error: e2 } = await deleteEquipment(id);
      if (e2) setBanner("error", e2.message);
      else {
        setBanner("ok", "Equipo eliminado.");
        await refreshTable(clientId);
      }
    });
  } catch (err) {
    setBanner("error", err.message);
  }
}

export async function reloadAll() {
  await loadClientSelect();
}

export function initController() {
  const selC = document.getElementById("eq-client");
  const selL = document.getElementById("eq-location");

  selC?.addEventListener("change", async function () {
    await loadLocationSelect(selC.value);
    await refreshTable(selC.value);
  });
  
  selL?.addEventListener("change", async function () {
    await refreshTable(selC.value);
  });

  document.getElementById("form-equipment")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const cid = selC?.value;
    const lid = selL?.value;
    if (!cid || !lid) {
      setBanner("warn", "Elige cliente y ubicación.");
      return;
    }
    const id = document.getElementById("e-id").value.trim();
    const row = {
      client_id: cid,
      location_id: lid,
      type: document.getElementById("e-type").value.trim() || null,
      brand: document.getElementById("e-brand").value.trim() || null,
      model: document.getElementById("e-model").value.trim() || null,
      serial_number: document.getElementById("e-serial").value.trim() || null,
      notes: document.getElementById("e-notes").value.trim() || null,
    };
    try {
      if (id) {
        const { error } = await updateEquipment(id, row);
        if (error) throw error;
        setBanner("ok", "Equipo actualizado.");
      } else {
        const { error } = await createEquipment(row);
        if (error) throw error;
        setBanner("ok", "Equipo creado.");
      }
      document.getElementById("e-id").value = "";
      (e.target).reset();
      await refreshTable(cid);
    } catch (err) {
      setBanner("error", err.message || "Error");
    }
  });

  document.getElementById("btn-eq-reload")?.addEventListener("click", async function () {
    setBanner("", "");
    await loadClientSelect();
    if (selC?.value) {
      await loadLocationSelect(selC.value);
      await refreshTable(selC.value);
    }
  });
}
