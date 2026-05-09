document.addEventListener("DOMContentLoaded", function () {
  var fecha = document.getElementById("fecha");
  if (fecha && !fecha.value) {
    fecha.valueAsDate = new Date();
  }
});

(function () {
  var form = document.getElementById("solicitud-form");
  var mapFrame = document.getElementById("map-frame");
  var latInput = document.getElementById("lat");
  var lonInput = document.getElementById("lon");
  var btnGeo = document.getElementById("btn-geo");
  var btnApplyCoords = document.getElementById("btn-apply-coords");
  var btnPdf = document.getElementById("btn-generar-pdf");

  /** Señal para otros scripts (p. ej. envío Supabase) de que ya se generó el PDF */
  try {
    window.KITCHENSERV_SOLICITUD_PDF_READY = false;
  } catch (readyErr) {}


  function showGeo(msg) {
    var el = document.getElementById("geo-feedback");
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = msg;
  }

  function showRemote(type, msg) {
    var el = document.getElementById("remote-save-status");
    if (!el) return;
    delete el.dataset.ksSolicitudBusy;
    el.hidden = false;
    el.className = "registro-status registro-status--" + type;
    el.replaceChildren(document.createTextNode(msg));
  }

  /** Orden temporal para vista prevía en otra pestaña (usa localStorage: sessionStorage no se comparte entre pestañas). */
  var SOLICITUD_DOC_PREVIEW_STORAGE_KEY = "kitchenserv_solicitud_doc_v1";
  /** Borrador de texto del formulario (no incluye fotos ni File). */
  var SOLICITUD_FORM_DRAFT_KEY = "kitchenserv_solicitud_campos_v1";
  var draftTimer = null;

  var previewUrls = {};

  function revokePhotoPreview(inputId) {
    if (previewUrls[inputId]) {
      URL.revokeObjectURL(previewUrls[inputId]);
      delete previewUrls[inputId];
    }
  }

  function clearPhotoPreview(inputId, wrapId) {
    var input = document.getElementById(inputId);
    var wrap = document.getElementById(wrapId);
    if (!input || !wrap) return;
    input.value = "";
    revokePhotoPreview(inputId);
    wrap.replaceChildren();
    wrap.hidden = true;
  }

  function clearAllPhotoFields() {
    clearPhotoPreview("foto1", "preview-foto1");
    clearPhotoPreview("foto2", "preview-foto2");
    clearPhotoPreview("foto3", "preview-foto3");
    clearPhotoPreview("foto-placa", "preview-foto-placa");
  }

  function showPhotoThumbnail(inputId, wrapId, file) {
    var input = document.getElementById(inputId);
    var wrap = document.getElementById(wrapId);
    if (!input || !wrap || !file) return;

    if (!file.type || file.type.indexOf("image/") !== 0) {
      showRemote("warn", "Selecciona un archivo de imagen (JPG, PNG, etc.).");
      input.value = "";
      return;
    }

    revokePhotoPreview(inputId);
    wrap.replaceChildren();

    var url = URL.createObjectURL(file);
    previewUrls[inputId] = url;

    var figure = document.createElement("figure");
    figure.className = "photo-thumb-box";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "photo-thumb-remove";
    btn.setAttribute("aria-label", "Quitar esta foto");
    btn.replaceChildren();
    var spanX = document.createElement("span");
    spanX.className = "material-symbols-outlined";
    spanX.setAttribute("aria-hidden", "true");
    spanX.textContent = "close";
    btn.appendChild(spanX);
    btn.addEventListener("click", function () {
      clearPhotoPreview(inputId, wrapId);
    });

    var img = document.createElement("img");
    img.src = url;
    img.alt = "Vista previa de la evidencia";
    img.className = "photo-thumb";

    var caption = document.createElement("figcaption");
    caption.textContent = file.name || "Imagen seleccionada";
    caption.title = file.name || "";

    figure.appendChild(btn);
    figure.appendChild(img);
    figure.appendChild(caption);
    wrap.appendChild(figure);
    wrap.hidden = false;
  }

  function bindPhotoPreview(inputId, wrapId) {
    var input = document.getElementById(inputId);
    if (!input) return;
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) {
        clearPhotoPreview(inputId, wrapId);
        return;
      }
      showPhotoThumbnail(inputId, wrapId, file);
    });
  }

  bindPhotoPreview("foto1", "preview-foto1");
  bindPhotoPreview("foto2", "preview-foto2");
  bindPhotoPreview("foto3", "preview-foto3");
  bindPhotoPreview("foto-placa", "preview-foto-placa");

  function setMapFromLatLon(lat, lon) {
    if (!mapFrame || lat == null || lon == null || isNaN(lat) || isNaN(lon)) return;
    var d = 0.02;
    var minLon = lon - d;
    var minLat = lat - d;
    var maxLon = lon + d;
    var maxLat = lat + d;
    var bbox = encodeURIComponent(minLon + "," + minLat + "," + maxLon + "," + maxLat);
    var marker = encodeURIComponent(lat + "," + lon);
    mapFrame.src =
      "https://www.openstreetmap.org/export/embed.html?bbox=" +
      bbox +
      "&layer=mapnik&marker=" +
      marker;
  }

  function defaultMap() {
    setMapFromLatLon(19.4326, -99.1332);
  }

  if (mapFrame && (!latInput.value || !lonInput.value)) {
    defaultMap();
  }

  function serializeSolicitudCamposSinArchivos() {
    var frm = document.getElementById("solicitud-form");
    if (!frm) return null;
    var byId = {};
    var radios = {};
    Array.from(frm.elements).forEach(function (el) {
      var tag = el.tagName && el.tagName.toLowerCase();
      if (!tag) return;
      if (tag === "fieldset") return;
      if (el.type === "button" || el.type === "submit") return;
      if (el.type === "file") return;
      if (el.disabled) return;
      if (el.type === "radio") {
        if (el.checked) radios[el.name] = el.value;
        return;
      }
      if (!el.id) return;
      if (el.id === "linked-client-id") return;
      if (el.type === "checkbox") {
        byId[el.id] = !!el.checked;
        return;
      }
      byId[el.id] = el.value;
    });
    return { byId: byId, radios: radios };
  }

  function saveFormDraftToStorageSync() {
    try {
      var pack = serializeSolicitudCamposSinArchivos();
      if (!pack || !pack.byId) return;
      localStorage.setItem(
        SOLICITUD_FORM_DRAFT_KEY,
        JSON.stringify({ t: Date.now(), byId: pack.byId, radios: pack.radios })
      );
    } catch (_) {}
  }

  function applySolicitudFormDraftFromStorage() {
    try {
      var raw = localStorage.getItem(SOLICITUD_FORM_DRAFT_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (!data || !data.byId) return;

      Object.keys(data.byId).forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var tag = el.tagName.toLowerCase();
        if (el.type === "checkbox") {
          el.checked = !!data.byId[id];
          return;
        }
        if (tag !== "input" && tag !== "textarea" && tag !== "select") return;
        if (el.type === "file" || el.type === "radio") return;
        var v = data.byId[id];
        el.value = v === null || v === undefined ? "" : String(v);
      });

      if (data.radios) {
        Object.keys(data.radios).forEach(function (nm) {
          var val = data.radios[nm];
          Array.prototype.forEach.call(
            document.querySelectorAll('input[type="radio"][name="' + nm + '"]'),
            function (r) {
              r.checked = r.value === val;
            }
          );
        });
      }

      var latV = latInput ? parseFloat(String(latInput.value).replace(",", ".")) : NaN;
      var lonV = lonInput ? parseFloat(String(lonInput.value).replace(",", ".")) : NaN;
      if (!isNaN(latV) && !isNaN(lonV)) {
        setMapFromLatLon(latV, lonV);
      }
    } catch (_) {}
  }

  function scheduleDraftSave() {
    if (draftTimer) clearTimeout(draftTimer);
    draftTimer = window.setTimeout(saveFormDraftToStorageSync, 450);
  }

  document.addEventListener(
    "kitchenserv-solicitud-prefilled",
    applySolicitudFormDraftFromStorage
  );

  window.addEventListener("kitchenserv-solicitud-submit-ok", function () {
    try {
      localStorage.removeItem(SOLICITUD_FORM_DRAFT_KEY);
    } catch (_) {}
  });

  if (form) {
    form.addEventListener("input", scheduleDraftSave, true);
    form.addEventListener("change", scheduleDraftSave, true);
  }

  if (btnGeo) {
    btnGeo.addEventListener("click", function () {
      if (!navigator.geolocation) {
        showGeo("Tu navegador no permite geolocalización.");
        return;
      }
      btnGeo.disabled = true;
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          var lat = pos.coords.latitude;
          var lon = pos.coords.longitude;
          latInput.value = lat.toFixed(6);
          lonInput.value = lon.toFixed(6);
          setMapFromLatLon(lat, lon);
          showGeo("");
          btnGeo.disabled = false;
          saveFormDraftToStorageSync();
        },
        function () {
          showGeo("No se pudo obtener la ubicación. Ingresa coordenadas manualmente.");
          btnGeo.disabled = false;
        },
        { enableHighAccuracy: true, timeout: 15000 }
      );
    });
  }

  if (btnApplyCoords) {
    btnApplyCoords.addEventListener("click", function () {
      var lat = parseFloat(latInput.value.replace(",", "."));
      var lon = parseFloat(lonInput.value.replace(",", "."));
      if (isNaN(lat) || isNaN(lon)) {
        showGeo("Ingresa latitud y longitud numéricas válidas.");
        return;
      }
      setMapFromLatLon(lat, lon);
      showGeo("");
      saveFormDraftToStorageSync();
    });
  }

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getRadioValue(name) {
    var root = form || document;
    var el = root.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : "";
  }

  function getSelectText(id) {
    var sel = document.getElementById(id);
    if (!sel || sel.selectedIndex < 0) return "";
    return sel.options[sel.selectedIndex].text;
  }

  function readFileAsDataURL(file) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        resolve("");
        return;
      }
      var r = new FileReader();
      r.onload = function () {
        resolve(r.result);
      };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  async function readOptimizedImageDataUrl(file) {
    if (!file) return "";
    try {
      if (typeof window.KITCHENSERV_optimizeImageFile !== "function") {
        return await readFileAsDataURL(file);
      }
      var optimized = await window.KITCHENSERV_optimizeImageFile(file, {
        maxWidth: 1280,
        maxHeight: 1280,
        targetBytes: 180 * 1024,
        initialQuality: 0.7,
        minQuality: 0.45,
        qualityStep: 0.08,
      });
      if (
        window.KITCHENSERV_fileOrBlobToDataUrl &&
        typeof window.KITCHENSERV_fileOrBlobToDataUrl === "function"
      ) {
        return await window.KITCHENSERV_fileOrBlobToDataUrl(optimized.blob);
      }
      return await readFileAsDataURL(file);
    } catch (err) {
      console.warn("No se pudo optimizar imagen para PDF, se usa original:", err);
      return await readFileAsDataURL(file);
    }
  }

  function formatFechaSolicitud(yyyyMmDd) {
    if (!yyyyMmDd || !String(yyyyMmDd).trim()) {
      return escapeHtml(new Date().toLocaleDateString("es-MX"));
    }
    var p = String(yyyyMmDd).trim().split("-");
    if (p.length !== 3) return escapeHtml(String(yyyyMmDd));
    return escapeHtml(p[2] + "/" + p[1] + "/" + p[0]);
  }

  function buildFolioBorrador() {
    function pad2(n) {
      return n < 10 ? "0" + n : String(n);
    }
    var d = new Date();
    var suf = pad2(Math.floor(Math.random() * 99)) + String(Math.floor(Math.random() * 900 + 100));
    return "KS-" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + "-" + suf;
  }

  function tablaRefaccionesInicial(selValue) {
    var desc;
    var est;
    if (selValue === "colocadas") {
      desc = escapeHtml("Declaración inicial: indicación de refacciones colocadas / suministradas.");
      est = '<span style="font-size:15px;line-height:1;color:#572388">\u2713</span>';
    } else if (selValue === "cotizar") {
      desc = escapeHtml("Declaración inicial: componentes pendientes por cotización.");
      est =
        '<strong style="color:#7846aa;font-size:12px;text-transform:uppercase">' +
        escapeHtml("A cotizar") +
        "</strong>";
    } else {
      desc = escapeHtml("Sin refacciones indicadas en la solicitud (no aplica / ninguna).");
      est =
        '<span style="opacity:0.65">' +
        escapeHtml("\u2014") +
        "</span>";
    }
    function padRow() {
      return (
        '<tr style="height:16px;line-height:16px;"><td style="border-top:1px solid #cec3d3;padding:0"></td>' +
        '<td style="border-top:1px solid #cec3d3;padding:0"></td></tr>'
      );
    }
    return (
      "<tr><td>" +
      desc +
      "</td>" +
      '<td style="text-align:center;vertical-align:middle">' +
      est +
      "</td></tr>" +
      padRow()
    );
  }

  async function buildSolicitudDocumentData() {
    if (typeof KITCHENSERV_buildSolicitudPdfHtml !== "function") {
      throw new Error(
        "Plantilla PDF no cargada. Incluye js/solicitudPdfDesign.js antes de solicitud.js."
      );
    }

    var foto1 = document.getElementById("foto1").files[0];
    var foto2 = document.getElementById("foto2").files[0];
    var foto3El = document.getElementById("foto3");
    var foto3 =
      foto3El && foto3El.files && foto3El.files.length ? foto3El.files[0] : null;
    var placa = document.getElementById("foto-placa").files[0];

    var u1 = await readOptimizedImageDataUrl(foto1);
    var u2 = await readOptimizedImageDataUrl(foto2);
    var u3 = foto3 ? await readOptimizedImageDataUrl(foto3) : "";
    var up = await readOptimizedImageDataUrl(placa);

    var marca = (document.getElementById("marca") || {}).value || "";
    var modelo = (document.getElementById("modelo") || {}).value || "";
    var nomCliente = ((document.getElementById("nombre-cliente") || {}).value || "").trim();
    var ts = getRadioValue("tipo-servicio");
    var gar = getRadioValue("garantia");
    var selRef = document.getElementById("refacciones");

    return {
      folio: escapeHtml(buildFolioBorrador()),
      fechaDisplay: formatFechaSolicitud((document.getElementById("fecha") || {}).value),
      generatedAt: escapeHtml(new Date().toLocaleString("es-MX")),
      cliente: escapeHtml(nomCliente || "—"),
      ubicacion: escapeHtml((document.getElementById("ubicacion-texto") || {}).value || "—"),
      equipoLine: escapeHtml(
        [marca, modelo].filter(Boolean).join(" · ") ||
          "Equipamiento reportado por el cliente — ver marca / modelo."
      ),
      modelo: escapeHtml(modelo || "—"),
      distribuidor: escapeHtml((document.getElementById("distribuidor") || {}).value || "—"),
      marca: escapeHtml(marca || "—"),
      serie: escapeHtml((document.getElementById("serie") || {}).value || "—"),
      ordenRef: escapeHtml("Solicitud web (borrador; se asigna folio de servicio al confirmar recepción)"),
      diagnostico: escapeHtml(
        ((document.getElementById("falla") || {}).value || "").trim() || "—"
      ),
      amperaje: escapeHtml((document.getElementById("amperaje") || {}).value || "—"),
      voltaje: escapeHtml((document.getElementById("voltaje") || {}).value || "—"),
      presion: escapeHtml((document.getElementById("presion") || {}).value || "—"),
      tempAmbiente: escapeHtml((document.getElementById("temp-ambiente") || {}).value || "—"),
      tempCabina: escapeHtml((document.getElementById("temp-cabina") || {}).value || "—"),
      garantiaVigente: gar === "vigente",
      garantiaExpirada: gar === "expirada",
      tipoRevision: ts === "revision",
      tipoReparacion: ts === "reparacion",
      tipoMantenimiento: ts === "mantenimiento",
      tablaRefaccionesRows: tablaRefaccionesInicial(selRef ? selRef.value : ""),
      observaciones: escapeHtml(
        "Coordenadas: lat " +
          (latInput.value || "—") +
          ", lon " +
          (lonInput.value || "—") +
          ". Lista refacciones: " +
          (getSelectText("refacciones") || "—") +
          "."
      ),
      firmaClienteHint: escapeHtml(
        "Nombre conforme cliente: " +
          (nomCliente || "(indicado arriba)") +
          " · Tel · Firma · Fecha"
      ),
      titulo1: escapeHtml("Foto del equipo — Imagen 1"),
      titulo2: escapeHtml("Foto del equipo — Imagen 2"),
      titulo3: escapeHtml("Foto del equipo — Imagen 3 (opcional)"),
      titulo4: escapeHtml("Placa de especificaciones"),
      imgSrc1: u1,
      imgSrc2: u2,
      imgSrc3: u3,
      imgSrc4: up,
    };
  }

  function buildPrintBodyFromData(d) {
    return KITCHENSERV_buildSolicitudPdfHtml(d);
  }

  function validatePdfInputs() {
    var nombre = document.getElementById("nombre-cliente").value.trim();
    var f1 = document.getElementById("foto1").files[0];
    var f2 = document.getElementById("foto2").files[0];
    var placa = document.getElementById("foto-placa").files[0];
    if (!nombre) {
      showRemote("warn", "Indica el nombre del cliente o empresa.");
      return false;
    }
    if (!f1 || !f2 || !placa) {
      showRemote("warn", "Las fotos 1, 2 y la placa de especificaciones son obligatorias para generar el PDF.");
      return false;
    }
    return true;
  }

  if (btnPdf) {
    btnPdf.addEventListener("click", async function () {
      if (!validatePdfInputs()) return;
      if (typeof KITCHENSERV_buildSolicitudPdfHtml !== "function") {
        showRemote("error", "Plantilla PDF no cargada. Recarga la página.");
        return;
      }
      btnPdf.disabled = true;
      try {
        saveFormDraftToStorageSync();
        var docData = await buildSolicitudDocumentData();
        var previewStored = false;
        try {
          localStorage.setItem(SOLICITUD_DOC_PREVIEW_STORAGE_KEY, JSON.stringify(docData));
          previewStored = true;
        } catch (storeErr) {
          showRemote(
            "warn",
            "Las fotos son muy pesadas para guardar la vista previa en otra pestaña. Intenta imágenes más pequeñas. Puedes descargar el PDF desde la vista previa (pestaña que se abre al generarlo)."
          );
        }
        if (previewStored) {
          window.open("solicitud-documento-preview.html", "_blank");
        }

        try {
          window.KITCHENSERV_SOLICITUD_PDF_READY = true;
        } catch (readyOk) {}
      } catch (e) {
        try {
          window.KITCHENSERV_SOLICITUD_PDF_READY = false;
        } catch (readyErr) {}
        showRemote(
          "error",
          "No se pudo generar el PDF. Reduce el tamaño de las fotos o inténtalo con otro navegador."
        );
      } finally {
        btnPdf.disabled = false;
      }
    });
  }
  try {
    window.KITCHENSERV_buildSolicitudDocumentData = buildSolicitudDocumentData;
  } catch (exposePdfDataErr) {
    /* ignore */
  }
})();
