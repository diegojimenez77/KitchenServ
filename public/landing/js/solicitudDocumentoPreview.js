/**
 * Vista previa de orden de solicitud + descarga PDF + enviar (delega en ventana/opener solicitud.html).
 */
document.addEventListener("DOMContentLoaded", function () {
  var MIN_ARCHIVE_PDF_BYTES = 20 * 1024;
  var btnVolver = document.getElementById("btn-preview-volver-solicitud");
  if (btnVolver) {
    btnVolver.addEventListener("click", function () {
      /** Siempre llegar a solicitud en esta pestaña (fiable).
       * Opcionalmente enfoca la pestaña madre antes; no depender solo de focus (muchos navegadores no cambian pestaña visible). */
      try {
        var o = window.opener;
        if (o && !o.closed) {
          try {
            if (o.document && o.document.getElementById("solicitud-form")) {
              o.focus();
            }
          } catch (_access) {
            /* Origen cruzado o política del navegador: seguir con navegación */
          }
        }
      } catch (_e) {
        /* ignore */
      }
      window.location.replace("solicitud.html");
    });
  }

  var KEY = "kitchenserv_solicitud_doc_v1";
  var mountWrap = document.getElementById("kitchenserv-print-snapshot-root");
  var inner = document.querySelector(".kitchenserv-print-inner");
  var errorEl = document.getElementById("preview-load-error");
  var btnDl = document.getElementById("btn-preview-download-pdf");
  var btnSend = document.getElementById("btn-preview-enviar-solicitud");
  var metaFolio = document.getElementById("preview-meta-folio");
  var sendFeedback = document.getElementById("preview-send-feedback");

  function sanitizeFilenameBase(s) {
    return (
      String(s || "KitchenServ-solicitud")
        .replace(/[^\w\-]+/g, "_")
        .replace(/_+/g, "_")
        .replace(/^_|_$/g, "")
        .slice(0, 80) || "KitchenServ-solicitud"
    );
  }

  function sanitizeFileStamp(d) {
    function pad2(n) {
      return n < 10 ? "0" + n : String(n);
    }
    var y = d.getFullYear();
    var m = pad2(d.getMonth() + 1);
    var day = pad2(d.getDate());
    var h = pad2(d.getHours());
    var min = pad2(d.getMinutes());
    return y + "-" + m + "-" + day + "_" + h + min;
  }

  function triggerPdfDownload(blob, filenameBase) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filenameBase + ".pdf";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 4000);
  }

  function setSendFeedback(text, kind) {
    if (!sendFeedback) return;
    sendFeedback.hidden = false;
    sendFeedback.textContent = text || "";
    sendFeedback.className =
      "preview-send-feedback no-print" +
      (kind === "warn"
        ? " preview-send-feedback--warn"
        : kind === "ok"
          ? " preview-send-feedback--ok"
          : "");
  }

  function clearSendFeedback() {
    if (!sendFeedback) return;
    sendFeedback.hidden = true;
    sendFeedback.textContent = "";
    sendFeedback.className = "preview-send-feedback no-print";
  }

  function getOpenerSolicitudContext() {
    try {
      var w = window.opener;
      if (!w || w.closed) return null;
      var doc = w.document;
      if (!doc || !doc.getElementById) return null;
      var form = doc.getElementById("solicitud-form");
      if (!form) return null;
      return { window: w, document: doc, form: form };
    } catch (e) {
      return null;
    }
  }

  function mirrorOpenerStatusOnce() {
    var ctx = getOpenerSolicitudContext();
    if (!ctx) return false;
    var st = ctx.document.getElementById("remote-save-status");
    if (!st || st.hidden || !String(st.textContent || "").trim()) return false;
    try {
      if (String(st.dataset && st.dataset.ksSolicitudBusy) === "1") return false;
    } catch (_) {
      /* ignore */
    }
    var msg = String(st.textContent || "").trim();
    var cls = st.className || "";
    if (cls.indexOf("registro-status--ok") !== -1) {
      if (cls.indexOf("registro-status--solicitud-enviada") !== -1) {
        var det = st.querySelector(".registro-status__sent-detail");
        var line =
          "Solicitud enviada" +
          (det && String(det.textContent || "").trim()
            ? ". " + String(det.textContent || "").trim()
            : "");
        setSendFeedback(line, "ok");
      } else {
        setSendFeedback(msg, "ok");
      }
    } else if (
      cls.indexOf("registro-status--error") !== -1 ||
      cls.indexOf("registro-status--warn") !== -1
    ) {
      setSendFeedback(msg, "warn");
    } else {
      setSendFeedback(msg, "");
    }
    return true;
  }

  function startOpenerStatusPoll(seconds) {
    var maxTicks = Math.ceil((seconds || 45) / 0.35);
    var tick = 0;
    clearSendFeedback();
    var id = window.setInterval(function () {
      tick++;
      if (tick >= maxTicks) {
        window.clearInterval(id);
        return;
      }
      try {
        if (mirrorOpenerStatusOnce()) {
          window.clearInterval(id);
        }
      } catch (e3) {}
    }, 350);
  }

  function requestSendFromOpener() {
    var ctx = getOpenerSolicitudContext();
    if (!ctx) {
      setSendFeedback(
        "Para enviar debe permanecer abierta la pestaña donde generaste el PDF (solicitud). Si la cerraste, vuelve a solicitud.",
        "warn"
      );
      return;
    }
    var pdfReady = !!ctx.window.KITCHENSERV_SOLICITUD_PDF_READY;
    if (!pdfReady) {
      setSendFeedback(
        "En la ventana original genera primero «Generar Documento PDF» y vuelve a intentar desde aquí.",
        "warn"
      );
      return;
    }

    var submitBtn = ctx.document.getElementById("btn-enviar");

    clearSendFeedback();
    setSendFeedback(
      "Preparando PDF para envio y archivo…",
      ""
    );

    var preparePdf = Promise.resolve(null);
    if (typeof KITCHENSERV_renderSolicitudToPdfBlob === "function") {
      preparePdf = KITCHENSERV_renderSolicitudToPdfBlob(mountWrap).then(function (blob) {
        if (!(blob instanceof Blob)) return null;
        if (blob.size < MIN_ARCHIVE_PDF_BYTES) {
          throw new Error(
            "El PDF generado en vista previa es demasiado pequeno (" +
              String(blob.size) +
              " bytes)."
          );
        }
        return blob;
      });
    }

    preparePdf
      .then(function (blob) {
        if (blob) {
          try {
            ctx.window.KITCHENSERV_LAST_PREVIEW_PDF_BLOB = blob;
          } catch (_) {
            /* ignore */
          }
        }
        setSendFeedback(
          "Enviando desde la solicitud abierta… (revisa el mensaje aqui abajo segun resultado).",
          ""
        );
        try {
          if (typeof ctx.form.requestSubmit === "function") {
            ctx.form.requestSubmit(submitBtn || undefined);
          } else if (submitBtn && submitBtn.click) {
            submitBtn.click();
          } else {
            var ev = new Event("submit", { cancelable: true, bubbles: true });
            ctx.form.dispatchEvent(ev);
          }
          try {
            ctx.window.focus();
          } catch (fe) {}
          startOpenerStatusPoll(48);
        } catch (err) {
          setSendFeedback(
            "No se pudo lanzar el envio. Manten abierta solicitud.html y permite ventanas relacionadas.",
            "warn"
          );
        }
      })
      .catch(function (prepErr) {
        console.warn("No se pudo reutilizar PDF de vista previa:", prepErr);
        setSendFeedback(
          "No se pudo preparar PDF valido desde vista previa; se enviara de todos modos y se intentara regenerar en solicitud.",
          "warn"
        );
        try {
          if (typeof ctx.form.requestSubmit === "function") {
            ctx.form.requestSubmit(submitBtn || undefined);
          } else if (submitBtn && submitBtn.click) {
            submitBtn.click();
          } else {
            var ev = new Event("submit", { cancelable: true, bubbles: true });
            ctx.form.dispatchEvent(ev);
          }
          startOpenerStatusPoll(48);
        } catch (err2) {
          setSendFeedback(
            "No se pudo lanzar el envio. Manten abierta solicitud.html y permite ventanas relacionadas.",
            "warn"
          );
        }
      });
  }

  function disableChromeActions() {
    if (btnDl) btnDl.disabled = true;
    if (btnSend) btnSend.disabled = true;
  }

  if (
    typeof KITCHENSERV_getPdfSnapshotStyles !== "function" ||
    typeof KITCHENSERV_buildSolicitudPdfHtml !== "function"
  ) {
    if (errorEl) {
      errorEl.hidden = false;
      errorEl.textContent =
        "No se cargaron las plantillas (solicitudPdfDesign.js). Recarga la página.";
    }
    disableChromeActions();
    return;
  }

  var styleTag = document.getElementById("ks-preview-pdf-styles");
  if (styleTag) {
    styleTag.textContent = KITCHENSERV_getPdfSnapshotStyles();
  }

  function peekDraftPayload() {
    var raw = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch (e) {
      raw = null;
    }
    if ((raw === null || raw === "") && typeof sessionStorage !== "undefined") {
      try {
        raw = sessionStorage.getItem(KEY);
      } catch (e2) {
        raw = null;
      }
    }
    return raw;
  }

  var raw = peekDraftPayload();

  if (!mountWrap || !inner) return;

  if (!raw || !raw.trim()) {
    if (errorEl) {
      errorEl.hidden = false;
      errorEl.innerHTML =
        "<p>No hay datos de solicitud en esta ventana.</p><p>Vuelve a <a href=\"solicitud.html\">solicitud</a> y pulsa «Generar documento PDF» de nuevo.</p>";
    }
    if (metaFolio) metaFolio.textContent = "";
    disableChromeActions();
    return;
  }

  var d;
  try {
    d = JSON.parse(raw);
  } catch (e) {
    if (errorEl) {
      errorEl.hidden = false;
      errorEl.textContent = "Los datos guardados están dañados. Genera el documento otra vez.";
    }
    disableChromeActions();
    return;
  }

  var html =
    typeof KITCHENSERV_buildSolicitudPdfHtml === "function"
      ? KITCHENSERV_buildSolicitudPdfHtml(d)
      : "";

  inner.innerHTML = html;
  mountWrap.hidden = false;
  if (errorEl) errorEl.hidden = true;

  if (metaFolio) {
    var folioTxt = "";
    try {
      var tmp = document.createElement("div");
      tmp.innerHTML = "<span>" + (d && d.folio ? d.folio : "") + "</span>";
      folioTxt = tmp.textContent || "";
    } catch (e2) {}
    metaFolio.textContent = folioTxt
      ? "Folio borrador · " + folioTxt.trim()
      : "Orden de servicio · borrador";
  }

  if (btnDl) {
    btnDl.disabled = false;
    btnDl.addEventListener("click", async function () {
      if (typeof KITCHENSERV_renderSolicitudToPdfBlob !== "function") {
        window.print();
        return;
      }
      btnDl.disabled = true;
      try {
        var blob = await KITCHENSERV_renderSolicitudToPdfBlob(mountWrap);
        var base = sanitizeFilenameBase("KitchenServ_" + sanitizeFileStamp(new Date()));
        try {
          if (d && d.folio)
            base = sanitizeFilenameBase("KitchenServ_" + String(d.folio).replace(/<[^>]*>/g, ""));
        } catch (e3) {}
        triggerPdfDownload(blob, base || "KitchenServ-solicitud");
      } catch (err) {
        console.error(err);
        window.print();
      } finally {
        btnDl.disabled = false;
      }
    });
  }

  if (btnSend) {
    var ctx0 = getOpenerSolicitudContext();
    var canSendViaOpener = !!ctx0;
    btnSend.disabled = false;
    if (!canSendViaOpener) {
      setSendFeedback(
        "Abre esta vista con «Generar documento PDF» desde solicitud manteniendo abierta esa pestaña para poder usar «Enviar solicitud».",
        "warn"
      );
    }
    btnSend.addEventListener("click", function () {
      requestSendFromOpener();
    });
  }
});
