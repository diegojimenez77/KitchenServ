import { getServicesForTechnician, updateServiceStatus, listEvidences, addEvidenceUrl } from "../api/services.js";
import { uploadServiceEvidence } from "../api/storage.js";
import { renderServiceLists, renderBandejaTabs, setBanner } from "../components/tecnicoUI.js";

let cachedTechnicianServices = [];
let activeBandejaTab = "";

function filterServicesForBandeja(list) {
  if (!activeBandejaTab) return list.slice();
  return list.filter(function (s) {
    const n = s.service_status && s.service_status.name ? s.service_status.name : "";
    return n === activeBandejaTab;
  });
}

function redrawFromCache() {
  const tbody = document.getElementById("tecnico-services-body");
  const detail = document.getElementById("tecnico-service-detail");
  const cardsRoot = document.getElementById("tecnico-services-cards");
  
  const filtered = filterServicesForBandeja(cachedTechnicianServices);
  
  const callbacks = {
    onStatusChange: async (serviceId, newStatus) => {
      const { error } = await updateServiceStatus(serviceId, newStatus);
      if (error) throw error;
      // Update cache
      const svc = cachedTechnicianServices.find(s => s.id === serviceId);
      if (svc && svc.service_status) svc.service_status.name = newStatus;
    },
    onUploadEvidence: async (serviceId, file) => {
      const url = await uploadServiceEvidence(serviceId, file, file.name);
      await addEvidenceUrl(serviceId, url, "after", null);
      return url;
    },
    onListEvidences: async (serviceId) => {
      const { data, error } = await listEvidences(serviceId);
      if (error) throw error;
      return data;
    }
  };

  renderServiceLists(filtered, tbody, cardsRoot, detail, callbacks);
  
  if (detail) {
    detail.replaceChildren();
    const p = document.createElement("p");
    p.className = "field-hint";
    p.textContent = "Selecciona un servicio de la lista o de las tarjetas (móvil).";
    detail.appendChild(p);
    detail.hidden = true;
  }
}

export async function reload() {
  setBanner("", "");
  try {
    const { data, error } = await getServicesForTechnician();
    if (error) throw error;
    cachedTechnicianServices = data || [];
    redrawFromCache();
  } catch (e) {
    setBanner("error", e.message || "Error al cargar");
  }
}

export function initController() {
  const tabRoot = document.getElementById("tecnico-bandeja-tabs");
  const btnReload = document.getElementById("btn-tecnico-reload");

  if (tabRoot) {
    renderBandejaTabs(tabRoot, activeBandejaTab, (newTab) => {
      activeBandejaTab = newTab;
      renderBandejaTabs(tabRoot, activeBandejaTab, () => {}); // Just to update visual state
      redrawFromCache();
    });
  }

  if (btnReload) {
    btnReload.addEventListener("click", reload);
  }
}
