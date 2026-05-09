/**
 * Render orden de solicitud → PDF blob (html2pdf + html2canvas).
 * Estilos: `KITCHENSERV_SOLICITUD_PDF_CSS` en solicitudPdfDesign.js
 *
 * Fuente puede ser:
 * - HTMLElement: el mismo nodo visible (ej. vista previa) para un PDF igual a pantalla.
 * - string: HTML interno dentro de montaje `#kitchenserv-print-snapshot-root` (p. ej. solicitud.html).
 */
(function (global) {
  var PRINT_ROOT_ID = "kitchenserv-print-snapshot-root";

  function rootShellCssRules() {
    return (
      "#" +
      PRINT_ROOT_ID +
      "{max-width:720px;width:720px;margin:0 auto;background:transparent;-webkit-print-color-adjust:exact;print-color-adjust:exact;overflow-x:hidden;box-sizing:border-box}" +
      "#" +
      PRINT_ROOT_ID +
      " .kitchenserv-print-inner{margin:0;padding:8px;background:#f8f9fa;-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box;max-width:100%}"
    );
  }

  function getSnapshotStylesCss() {
    return [
      "@media print{#" +
        PRINT_ROOT_ID +
        "{position:static!important;left:auto!important;top:auto!important} #" +
        PRINT_ROOT_ID +
        " *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important}}",
      "#" +
        PRINT_ROOT_ID +
        ",#" +
        PRINT_ROOT_ID +
        " *{box-sizing:border-box}",
      rootShellCssRules(),
      typeof global.KITCHENSERV_SOLICITUD_PDF_CSS !== "undefined"
        ? global.KITCHENSERV_SOLICITUD_PDF_CSS
        : "",
    ].join("");
  }

  global.KITCHENSERV_getPdfSnapshotStyles = getSnapshotStylesCss;

  function waitForContainerImages(container) {
    var list = container.querySelectorAll("img");
    return Promise.all(
      Array.from(list).map(function (img) {
        function decoded() {
          if (typeof img.decode === "function") {
            return img.decode().catch(function () {});
          }
          return Promise.resolve();
        }
        if (img.complete && img.naturalWidth > 0) return decoded();
        return new Promise(function (resolve) {
          function finish() {
            decoded().then(resolve, resolve);
          }
          img.addEventListener("load", finish, { once: true });
          img.addEventListener("error", finish, { once: true });
        });
      })
    );
  }

  function buildHtml2PdfOptions(captureRoot) {
    var w = Math.ceil(
      Math.max(
        captureRoot.scrollWidth || 0,
        captureRoot.offsetWidth || 0,
        captureRoot.clientWidth || 0,
        720
      )
    );
    var h = Math.ceil(Math.max(captureRoot.scrollHeight || 0, captureRoot.offsetHeight || 0, 280));
    var dpr =
      typeof global.devicePixelRatio === "number" && global.devicePixelRatio > 1
        ? Math.min(global.devicePixelRatio, 2.25)
        : 2;

    return {
      margin: [10, 10, 10, 10],
      filename: "KitchenServ-solicitud.pdf",
      image: { type: "jpeg", quality: 0.96 },
      html2canvas: {
        scale: dpr,
        useCORS: true,
        allowTaint: true,
        logging: false,
        letterRendering: true,
        windowWidth: w,
        windowHeight: h,
        backgroundColor: "#f8f9fa",
        foreignObjectRendering: false,
      },
      pagebreak: {
        mode: ["css", "legacy"],
        before: ".ks-page-evidencias",
        avoid: [".avoid-pdf-split"],
      },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait", compress: true },
    };
  }

  /**
   * @param {string|HTMLElement} source – HTML interno del documento, o elemento raíz a capturar (vista previa).
   */
  global.KITCHENSERV_renderSolicitudToPdfBlob = async function (source) {
    if (typeof html2pdf === "undefined") {
      throw new Error("html2pdf no está cargado.");
    }

    var clonedShell = null;
    var captureRoot;

    if (typeof source === "string") {
      clonedShell = document.createElement("div");
      clonedShell.id = PRINT_ROOT_ID;
      clonedShell.className = "preview-doc-mount-wrap";
      clonedShell.setAttribute("aria-hidden", "true");
      clonedShell.setAttribute("tabindex", "-1");
      clonedShell.style.cssText = [
        "position:absolute",
        "left:0",
        "top:0",
        "width:720px",
        "max-width:720px",
        "margin:0",
        "padding:0",
        "overflow:visible",
        "z-index:-9999",
        "pointer-events:none",
      ].join(";");

      var styleEl = document.createElement("style");
      styleEl.setAttribute("data-kitchenserv-pdf-print", "");
      styleEl.appendChild(document.createTextNode(getSnapshotStylesCss()));

      var inner = document.createElement("div");
      inner.className = "kitchenserv-print-inner";
      inner.innerHTML = source;

      clonedShell.appendChild(styleEl);
      clonedShell.appendChild(inner);
      document.body.appendChild(clonedShell);
      void clonedShell.offsetHeight;
      void inner.offsetHeight;
      captureRoot = clonedShell;
    } else if (source && source.nodeType === 1) {
      captureRoot = source;
    } else {
      throw new Error("Fuente PDF no válida: usa string HTML o un elemento raíz.");
    }

    try {
      await waitForContainerImages(captureRoot);
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready.catch(function () {});
      }
      await new Promise(function (resolve) {
        setTimeout(resolve, 300);
      });

      var opt = buildHtml2PdfOptions(captureRoot);
      return await html2pdf().set(opt).from(captureRoot).outputPdf("blob");
    } finally {
      if (clonedShell && clonedShell.parentNode) {
        clonedShell.parentNode.removeChild(clonedShell);
      }
    }
  };
})(typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : this);
