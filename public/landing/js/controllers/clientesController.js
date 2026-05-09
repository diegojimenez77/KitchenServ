import { listClients, createClient, updateClient, deleteClient, listLocations, createLocation, updateLocation } from "../api/clients.js";
import { setBanner, renderClientsTable, renderLocationsTable } from "../components/clientesTable.js";

async function refreshClients() {
  const tbody = document.getElementById("clients-body");
  const locClient = document.getElementById("loc-client");
  
  try {
    const { data, error } = await listClients();
    if (error) throw error;
    
    renderClientsTable(tbody, locClient, data, 
      (c) => {
        document.getElementById("c-id").value = c.id;
        document.getElementById("c-name").value = c.name || "";
        document.getElementById("c-email").value = c.email || "";
        document.getElementById("c-phone").value = c.phone || "";
        document.getElementById("c-rfc").value = c.rfc || "";
      },
      async (id) => {
        const { error: e2 } = await deleteClient(id);
        if (e2) {
          setBanner("error", e2.message);
          return;
        }
        setBanner("ok", "Cliente eliminado.");
        await refreshClients();
        await refreshLocations(locClient?.value);
      }
    );
  } catch (err) {
    setBanner("error", err.message);
  }
}

async function refreshLocations(clientId) {
  const tbody = document.getElementById("loc-body");
  if (!clientId) {
    if (tbody) tbody.replaceChildren();
    return;
  }
  
  try {
    const { data, error } = await listLocations(clientId);
    if (error) throw error;
    
    renderLocationsTable(tbody, data, (loc) => {
      document.getElementById("l-id").value = loc.id;
      document.getElementById("l-address").value = loc.address || "";
      document.getElementById("l-city").value = loc.city || "";
      document.getElementById("l-state").value = loc.state || "";
      document.getElementById("l-zip").value = loc.zip_code || "";
      document.getElementById("l-lat").value = loc.latitude != null ? String(loc.latitude) : "";
      document.getElementById("l-lon").value = loc.longitude != null ? String(loc.longitude) : "";
    });
  } catch (err) {
    setBanner("error", err.message);
  }
}

export async function reloadAll() {
  await refreshClients();
}

export function initController() {
  const locClient = document.getElementById("loc-client");

  document.getElementById("btn-reload-clients")?.addEventListener("click", async function () {
    try {
      setBanner("", "");
      await refreshClients();
    } catch (e) {
      setBanner("error", e.message);
    }
  });

  locClient?.addEventListener("change", async function () {
    try {
      await refreshLocations(locClient.value);
    } catch (e) {
      setBanner("error", e.message);
    }
  });

  document.getElementById("form-client")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const id = document.getElementById("c-id").value.trim();
    const row = {
      name: document.getElementById("c-name").value.trim(),
      email: document.getElementById("c-email").value.trim() || null,
      phone: document.getElementById("c-phone").value.trim() || null,
      rfc: document.getElementById("c-rfc").value.trim() || null,
    };
    try {
      if (id) {
        const { error } = await updateClient(id, row);
        if (error) throw error;
        setBanner("ok", "Cliente actualizado.");
      } else {
        const { error } = await createClient(row);
        if (error) throw error;
        setBanner("ok", "Cliente creado.");
      }
      (e.target).reset();
      document.getElementById("c-id").value = "";
      await refreshClients();
    } catch (err) {
      setBanner("error", err.message || "Error");
    }
  });

  document.getElementById("form-location")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const cid = locClient.value;
    if (!cid) {
      setBanner("warn", "Elige cliente.");
      return;
    }
    const id = document.getElementById("l-id").value.trim();
    const row = {
      client_id: cid,
      address: document.getElementById("l-address").value.trim() || null,
      city: document.getElementById("l-city").value.trim() || null,
      state: document.getElementById("l-state").value.trim() || null,
      zip_code: document.getElementById("l-zip").value.trim() || null,
      latitude: parseFloat(document.getElementById("l-lat").value) || null,
      longitude: parseFloat(document.getElementById("l-lon").value) || null,
    };
    try {
      if (id) {
        const { error } = await updateLocation(id, {
          address: row.address,
          city: row.city,
          state: row.state,
          zip_code: row.zip_code,
          latitude: row.latitude,
          longitude: row.longitude,
        });
        if (error) throw error;
        setBanner("ok", "Ubicación actualizada.");
      } else {
        const { error } = await createLocation(row);
        if (error) throw error;
        setBanner("ok", "Ubicación creada.");
      }
      document.getElementById("l-id").value = "";
      (e.target).reset();
      await refreshLocations(cid);
    } catch (err) {
      setBanner("error", err.message || "Error");
    }
  });
}
