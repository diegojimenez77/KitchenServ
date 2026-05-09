import { isSupabaseConfigured } from "./api/supabaseClient.js";
import { submitGuestService, addEvidenceUrl, guestSetSolicitudPdfUrl } from "./api/services.js";
import { uploadServiceEvidence, uploadSolicitudPdfBlob } from "./api/storage.js";

/** Evita segundo `submit` paralelo (p. ej. doble clic en vista prevía) sobrescribiendo el estado UI. */
let solicitudSubmitInFlight = false;
const MIN_ARCHIVE_PDF_BYTES = 20 * 1024;

function statusBox() {
  return document.getElementById("remote-save-status");
}

function showStatus(type, message) {
  const el = statusBox();
  if (!el) return;
  delete el.dataset.ksSolicitudBusy;
  el.hidden = false;
  el.className = "registro-status registro-status--" + type;
  el.replaceChildren(document.createTextNode(message));
}

function showEnviandoSolicitudBanner() {
  const el = statusBox();
  if (!el) return;
  el.hidden = false;
  el.dataset.ksSolicitudBusy = "1";
  el.className = "registro-status registro-status--warn";
  el.replaceChildren(document.createTextNode("Enviando solicitud…"));
}

function showSolicitudEnviadaOk(serviceId, pdfArchivado) {
  const el = statusBox();
  if (!el) return;
  delete el.dataset.ksSolicitudBusy;
  el.hidden = false;
  el.className =
    "registro-status registro-status--ok registro-status--solicitud-enviada";
  el.replaceChildren();

  const row = document.createElement("div");
  row.className = "registro-status__sent-row";
  const icon = document.createElement("span");
  icon.className = "material-symbols-outlined registro-status__sent-tick";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "check_circle";
  const label = document.createElement("strong");
  label.className = "registro-status__sent-label";
  label.textContent = "Solicitud enviada";
  row.append(icon, label);

  const detail = document.createElement("span");
  detail.className = "registro-status__sent-detail";
  detail.textContent =
    "Folio interno: " +
    String(serviceId).slice(0, 8) +
    "… Conserva tu PDF como respaldo local si lo necesitas.";
  el.append(row, detail);
  if (pdfArchivado) {
    appendPdfArchivadoNote(el);
  }
}

function appendPdfArchivadoNote(el) {
  if (!el) return;
  const arch = document.createElement("span");
  arch.className = "registro-status__sent-detail registro-status__pdf-archived-note";
  arch.style.marginTop = "0.35rem";
  arch.textContent =
    "El PDF también quedó guardado en el sistema para administración y técnico asignado.";
  el.appendChild(arch);
}

function appendPdfArchivingPendingNote(el) {
  if (!el || el.querySelector(".registro-status__pdf-pending-note")) return;
  const p = document.createElement("span");
  p.className = "registro-status__sent-detail registro-status__pdf-pending-note";
  p.style.marginTop = "0.35rem";
  p.style.opacity = "0.9";
  p.textContent = "Guardando copia del PDF en el sistema… (puede tardar unos segundos)";
  el.appendChild(p);
}

function removePdfArchivingPendingNote(el) {
  const n = el && el.querySelector(".registro-status__pdf-pending-note");
  if (n) n.remove();
}

function withTimeout(promise, ms, label) {
  return new Promise(function (resolve, reject) {
    const t = setTimeout(function () {
      reject(new Error(label || "Tiempo de espera agotado"));
    }, ms);
    promise.then(
      function (v) {
        clearTimeout(t);
        resolve(v);
      },
      function (e) {
        clearTimeout(t);
        reject(e);
      }
    );
  });
}

function assertArchivePdfBlob(blob, sourceLabel) {
  if (!(blob instanceof Blob)) {
    throw new Error("No se obtuvo un PDF valido para archivar.");
  }
  if (blob.size < MIN_ARCHIVE_PDF_BYTES) {
    throw new Error(
      (sourceLabel || "PDF") +
        " demasiado pequeno para archivarse (" +
        String(blob.size) +
        " bytes)."
    );
  }
}

/**
 * html2pdf suele bloquear o tardar mucho al regenerar con fotos pesadas; no debe retrasar el mensaje de éxito.
 */
function persistSolicitudPdfAfterSubmit(serviceId, guestToken) {
  const el = statusBox();
  if (el) appendPdfArchivingPendingNote(el);

  const run = async function () {
    let blob = null;
    const previewBlob =
      typeof window !== "undefined" ? window.KITCHENSERV_LAST_PREVIEW_PDF_BLOB : null;
    if (previewBlob instanceof Blob) {
      try {
        assertArchivePdfBlob(previewBlob, "PDF de vista previa");
        blob = previewBlob;
      } catch (previewErr) {
        console.warn("PDF previo no utilizable para archivo:", previewErr);
      }
    }

    if (!blob) {
      const buildDoc =
        typeof window !== "undefined" && typeof window.KITCHENSERV_buildSolicitudDocumentData === "function"
          ? window.KITCHENSERV_buildSolicitudDocumentData
          : null;
      if (
        !buildDoc ||
        typeof window.KITCHENSERV_buildSolicitudPdfHtml !== "function" ||
        typeof window.KITCHENSERV_renderSolicitudToPdfBlob !== "function"
      ) {
        throw new Error("Componentes PDF no disponibles");
      }
      if (typeof globalThis.html2pdf === "undefined") {
        throw new Error("html2pdf no cargado");
      }
      const doc = await buildDoc();
      const html = window.KITCHENSERV_buildSolicitudPdfHtml(doc);
      const PDF_MS = 120000;
      blob = await withTimeout(
        window.KITCHENSERV_renderSolicitudToPdfBlob(html),
        PDF_MS,
        "Generación PDF tardó demasiado; puedes descargar el PDF desde la vista previa."
      );
      assertArchivePdfBlob(blob, "PDF regenerado");
    }

    const pdfUrl = await uploadSolicitudPdfBlob(serviceId, blob);
    const { error: pdfErr } = await guestSetSolicitudPdfUrl(serviceId, guestToken, pdfUrl);
    if (pdfErr) throw pdfErr;
    return true;
  };

  run()
    .then(function () {
      const box = statusBox();
      removePdfArchivingPendingNote(box);
      if (box && box.querySelector(".registro-status__sent-label")) {
        appendPdfArchivadoNote(box);
      }
      try {
        window.dispatchEvent(
          new CustomEvent("kitchenserv-solicitud-pdf-archived", {
            bubbles: true,
            detail: { serviceId },
          })
        );
      } catch (_) {
        /* ignore */
      }
    })
    .catch(function (err) {
      console.warn("Archivo PDF en servidor omitido o falló:", err);
      const box = statusBox();
      removePdfArchivingPendingNote(box);
      const fail = document.createElement("span");
      fail.className = "registro-status__sent-detail";
      fail.style.marginTop = "0.35rem";
      fail.style.color = "#6d4c0d";
      fail.textContent =
        "La solicitud quedó registrada. La copia del PDF en el servidor no se pudo guardar a tiempo; conserva tu PDF descargado o vuelve a generarlo desde la vista previa.";
      if (box && !box.querySelector(".registro-status__pdf-archive-fail")) {
        fail.classList.add("registro-status__pdf-archive-fail");
        box.appendChild(fail);
      }
    });
}

function getRadioValue(form, name) {
  const checked = form.querySelector('input[name="' + name + '"]:checked');
  return checked ? checked.value : "";
}

function collectFormExtras(form) {
  return {
    distribuidor: (form.querySelector("#distribuidor") && form.querySelector("#distribuidor").value) || "",
    fecha: (form.querySelector("#fecha") && form.querySelector("#fecha").value) || "",
    ubicacion: (form.querySelector("#ubicacion-texto") && form.querySelector("#ubicacion-texto").value) || "",
    amperaje: (form.querySelector("#amperaje") && form.querySelector("#amperaje").value) || "",
    voltaje: (form.querySelector("#voltaje") && form.querySelector("#voltaje").value) || "",
    presion: (form.querySelector("#presion") && form.querySelector("#presion").value) || "",
    temp_ambiente: (form.querySelector("#temp-ambiente") && form.querySelector("#temp-ambiente").value) || "",
    temp_cabina: (form.querySelector("#temp-cabina") && form.querySelector("#temp-cabina").value) || "",
    tipo_servicio: getRadioValue(form, "tipo-servicio"),
    garantia: getRadioValue(form, "garantia"),
    refacciones: (form.querySelector("#refacciones") && form.querySelector("#refacciones").value) || "",
  };
}

function parseCoord(input) {
  if (!input || !String(input).trim()) return null;
  const n = parseFloat(String(input).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function normalizeUploadFileName(baseName) {
  return String(baseName || "imagen.jpg")
    .replace(/[^\w.-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 70);
}

async function optimizePhotoForUpload(file, fallbackName) {
  if (!file) return null;
  const safeName = normalizeUploadFileName(fallbackName || file.name || "imagen.jpg");
  try {
    if (typeof window === "undefined" || typeof window.KITCHENSERV_optimizeImageFile !== "function") {
      return file;
    }
    const optimized = await window.KITCHENSERV_optimizeImageFile(file, {
      maxWidth: 1600,
      maxHeight: 1600,
      targetBytes: 260 * 1024,
      initialQuality: 0.74,
      minQuality: 0.46,
      qualityStep: 0.08,
    });
    const finalName = safeName.toLowerCase().endsWith(".jpg")
      ? safeName
      : safeName.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([optimized.blob], finalName, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch (err) {
    console.warn("No se pudo optimizar foto para upload, se usa original:", err);
    return file;
  }
}

export function initSolicitudSupabase() {
  const form = document.getElementById("solicitud-form");
  if (!form) return;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const btnSubmit = document.getElementById("btn-enviar");
    const pdfReady =
      typeof window !== "undefined" && !!window.KITCHENSERV_SOLICITUD_PDF_READY;

    if (!pdfReady) {
      showStatus("warn", "Genera el documento PDF antes de enviar (requisito del flujo actual).");
      return;
    }

    if (!isSupabaseConfigured()) {
      showStatus(
        "warn",
        "Configura url y anonKey en js/supabase-config.js y vuelve a intentar. Genera el PDF en la vista previa como respaldo local."
      );
      return;
    }

    const nombre = (document.getElementById("nombre-cliente") && document.getElementById("nombre-cliente").value.trim()) || "";
    if (!nombre) {
      showStatus("error", "Indica el nombre del cliente o empresa.");
      return;
    }

    const telEl = document.getElementById("telefono-cliente");
    const emailEl = document.getElementById("email-cliente");
    const linkedEl = document.getElementById("linked-client-id");
    const clientPhone = (telEl && telEl.value.trim()) || "";
    const clientEmail = (emailEl && emailEl.value.trim()) || "";
    const linkedRaw = linkedEl && linkedEl.value ? String(linkedEl.value).trim() : "";
    const existingClientId =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(linkedRaw)
        ? linkedRaw
        : null;

    const foto1 = document.getElementById("foto1").files[0];
    const foto2 = document.getElementById("foto2").files[0];
    const foto3El = document.getElementById("foto3");
    const foto3 = foto3El && foto3El.files.length ? foto3El.files[0] : null;
    const placa = document.getElementById("foto-placa").files[0];
    if (!foto1 || !foto2 || !placa) {
      showStatus("error", "Las fotos 1, 2 y la placa son obligatorias para enviar a Supabase.");
      return;
    }

    if (solicitudSubmitInFlight) return;
    solicitudSubmitInFlight = true;

    const latInput = document.getElementById("lat");
    const lonInput = document.getElementById("lon");
    const lat = parseCoord(latInput && latInput.value);
    const lon = parseCoord(lonInput && lonInput.value);

    if (btnSubmit) btnSubmit.disabled = true;

    try {
      showEnviandoSolicitudBanner();

      const payload = {
        clientName: nombre,
        clientPhone,
        clientEmail,
        existingClientId,
        address: (document.getElementById("ubicacion-texto") && document.getElementById("ubicacion-texto").value) || "",
        latitude: lat,
        longitude: lon,
        brand: (document.getElementById("marca") && document.getElementById("marca").value) || "",
        model: (document.getElementById("modelo") && document.getElementById("modelo").value) || "",
        serial: (document.getElementById("serie") && document.getElementById("serie").value) || "",
        failure: (document.getElementById("falla") && document.getElementById("falla").value) || "",
        formExtras: collectFormExtras(form),
      };

      const { data: serviceId, guestToken, error: e1 } = await submitGuestService(payload);
      if (e1) throw e1;
      if (!serviceId) throw new Error("No se recibió id de servicio");
      if (!guestToken) throw new Error("No se recibió token de carga de evidencias (migraciones actualizadas?)");

      const upFoto1 = await optimizePhotoForUpload(foto1, "foto1.jpg");
      const u1 = await uploadServiceEvidence(serviceId, upFoto1, "foto1.jpg");
      await addEvidenceUrl(serviceId, u1, "general", guestToken);

      const upFoto2 = await optimizePhotoForUpload(foto2, "foto2.jpg");
      const u2 = await uploadServiceEvidence(serviceId, upFoto2, "foto2.jpg");
      await addEvidenceUrl(serviceId, u2, "general", guestToken);

      if (foto3) {
        const upFoto3 = await optimizePhotoForUpload(foto3, "foto3.jpg");
        const u3 = await uploadServiceEvidence(serviceId, upFoto3, "foto3.jpg");
        await addEvidenceUrl(serviceId, u3, "general", guestToken);
      }

      const upPlaca = await optimizePhotoForUpload(placa, "placa.jpg");
      const up = await uploadServiceEvidence(serviceId, upPlaca, "placa.jpg");
      await addEvidenceUrl(serviceId, up, "placa", guestToken);

      showSolicitudEnviadaOk(serviceId, false);
      try {
        window.dispatchEvent(
          new CustomEvent("kitchenserv-solicitud-submit-ok", { bubbles: true })
        );
      } catch (_) {
        /* ignore */
      }

      persistSolicitudPdfAfterSubmit(serviceId, guestToken);
    } catch (err) {
      const msg = err && err.message ? err.message : "Error al enviar la solicitud.";
      showStatus("error", msg);
    } finally {
      solicitudSubmitInFlight = false;
      if (btnSubmit) btnSubmit.disabled = false;
    }
  });
}

initSolicitudSupabase();
