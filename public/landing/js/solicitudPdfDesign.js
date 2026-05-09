/**
 * Layout PDF tipo "Orden de servicio KitchenServ"
 * Diseño fuente: Design/Solicitud PDF/stitch_kitchenserv_repair_services (1)/code.html
 * Anchura optimizada (~720px) para A4 portrait con márgenes; pág.1 orden, pág.2 fotos.
 */
(function (global) {
  var ROOT = "#kitchenserv-print-snapshot-root ";

  global.KITCHENSERV_SOLICITUD_PDF_CSS = [
    ROOT +
      ".ks-pdf{font-family:'Segoe UI',Inter,system-ui,-apple-system,sans-serif;color:#191c1d;background:#fff;font-size:11px;line-height:1.3;max-width:100%;overflow-x:hidden}",
    ROOT +
      ".ks-print-wrap{position:relative;background:#fff;max-width:720px;margin:0 auto;padding:8px 12px 6px;border:1px solid #cec3d3;overflow:hidden;box-sizing:border-box}",
    ROOT +
      ".ks-print-wrap.ks-page-one{display:flex;flex-direction:column;min-height:0;page-break-after:always;break-after:page;-webkit-region-break-after:always;box-sizing:border-box}",
    ROOT +
      ".ks-print-wrap.ks-page-one > :not(.ks-sign-grid){flex-shrink:0}",
    ROOT +
      ".ks-print-wrap::before{content:'';position:absolute;top:0;right:0;width:5px;height:100%;background:linear-gradient(180deg,#7846aa 0%,#2e0052 42%,#4b0082 100%);pointer-events:none}",
    ROOT +
      ".ks-topbar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #4b0082;padding-bottom:6px;margin-bottom:8px;gap:6px}",
    ROOT +
      ".ks-brand-name{font-family:'Segoe UI','Space Grotesk',sans-serif;font-size:16px;font-weight:700;color:#2e0052;margin:0;line-height:1.1}",
    ROOT +
      ".ks-brand-sub{font-size:8px;font-weight:700;color:#7846aa;text-transform:uppercase;letter-spacing:0.12em;margin:2px 0 0}",
    ROOT +
      ".ks-doc-title{font-family:'Segoe UI','Space Grotesk',sans-serif;font-size:16px;font-weight:700;color:#2e0052;text-transform:uppercase;margin:0;text-align:right}",
    ROOT +
      ".ks-meta-right{text-align:right;margin-top:2px;font-size:9px;color:#4c4451;line-height:1.35}",
    ROOT + ".ks-meta-right strong{color:#2e0052}",
    ROOT +
      ".ks-block-grid{display:grid;grid-template-columns:1fr 1fr;border:1px solid #cec3d3;margin-bottom:8px;box-sizing:border-box}",
    ROOT + ".ks-block-col{border-right:1px solid #cec3d3}",
    ROOT + ".ks-block-col:last-child{border-right:none}",
    ROOT +
      ".ks-row{display:flex;align-items:stretch;border-bottom:1px solid #cec3d3;min-height:24px;box-sizing:border-box}",
    ROOT + ".ks-row:last-child{border-bottom:none}",
    ROOT +
      ".ks-lab{width:88px;flex-shrink:0;background:#e7e8e9;padding:3px 5px;font-size:8px;font-weight:700;color:#2e0052;text-transform:uppercase;border-right:1px solid #cec3d3;display:flex;align-items:center;box-sizing:border-box}",
    ROOT +
      ".ks-val{padding:3px 5px;flex:1;display:flex;align-items:center;font-size:11px;word-break:break-word;box-sizing:border-box}",
    ROOT +
      ".ks-diag-h{background:#4b0082;color:#fff;font-size:8px;font-weight:700;text-transform:uppercase;padding:3px 6px;margin-bottom:0;line-height:1.2}",
    ROOT +
      ".ks-diag-body{border:1px solid #4b0082;border-top:none;background:#fff;min-height:86px;max-height:140px;padding:8px;margin-bottom:8px;color:#191c1d;font-size:10px;line-height:1.3;white-space:pre-wrap;word-wrap:break-word;overflow:hidden;box-sizing:border-box}",
    ROOT +
      ".ks-spec3{display:grid;grid-template-columns:1fr 1fr 1fr;border:1px solid #cec3d3;margin-bottom:8px;text-align:center;box-sizing:border-box}",
    ROOT + ".ks-spec3-cell{border-right:1px solid #cec3d3}",
    ROOT + ".ks-spec3-cell:last-child{border-right:none}",
    ROOT +
      ".ks-spec3-h{background:#e7e8e9;font-size:8px;font-weight:700;color:#2e0052;padding:3px;border-bottom:1px solid #cec3d3;text-transform:uppercase;line-height:1.2}",
    ROOT + ".ks-spec3-v{padding:4px;font-size:10px;font-weight:600}",
    ROOT +
      ".ks-dual{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;box-sizing:border-box}",
    ROOT +
      "@media print{#kitchenserv-print-snapshot-root .ks-dual{grid-template-columns:1fr 1fr}}",
    ROOT +
      ".ks-temp-grid{display:grid;grid-template-columns:1fr 1fr;border:1px solid #cec3d3;box-sizing:border-box}",
    ROOT +
      ".ks-temp-l{background:#e7e8e9;padding:3px 5px;font-size:8px;font-weight:700;color:#2e0052;border-right:1px solid #cec3d3;border-bottom:1px solid #cec3d3;display:flex;align-items:center;box-sizing:border-box}",
    ROOT +
      ".ks-temp-v{padding:3px 5px;font-size:10px;border-bottom:1px solid #cec3d3;box-sizing:border-box}",
    ROOT + ".ks-temp-grid div:nth-last-child(-n + 2){border-bottom:none}",
    ROOT +
      ".ks-choice-box{border:1px solid #cec3d3;display:flex;flex-direction:column;box-sizing:border-box}",
    ROOT +
      ".ks-choice-row{display:flex;border-bottom:1px solid #cec3d3;align-items:center;min-height:26px;box-sizing:border-box}",
    ROOT + ".ks-choice-row:last-child{border-bottom:none}",
    ROOT +
      ".ks-choice-l{width:88px;background:#e7e8e9;padding:3px 5px;font-size:8px;font-weight:700;color:#2e0052;border-right:1px solid #cec3d3;flex-shrink:0;box-sizing:border-box}",
    ROOT +
      ".ks-choice-r{padding:3px 6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:9px;font-weight:700}",
    ROOT + ".ks-chk{display:inline-flex;align-items:center;gap:3px}",
    ROOT +
      ".ks-dot{width:12px;height:12px;border:2px solid #2e0052;border-radius:2px;display:inline-flex;align-items:center;justify-content:center;font-size:8px;line-height:1;color:#fff;font-weight:bold}",
    ROOT + ".ks-dot--on{background:#2e0052;border-color:#2e0052;color:#fff}",
    ROOT + ".ks-dot--off{background:#fff;color:transparent}",
    ROOT +
      ".ks-table-wrap{border:1px solid #cec3d3;margin-bottom:16px;overflow:hidden;box-sizing:border-box}",
    ROOT +
      ".ks-table{width:100%;border-collapse:collapse;font-size:10px;text-align:left;table-layout:fixed}",
    ROOT +
      ".ks-table thead{background:#4b0082;color:#fff;font-size:8px;font-weight:700;text-transform:uppercase;line-height:1.2}",
    ROOT +
      ".ks-table thead th{padding:8px 12px;border-right:1px solid rgba(255,255,255,0.2);word-wrap:break-word}",
    ROOT + ".ks-table thead th:last-child{border-right:none}",
    ROOT +
      ".ks-table tbody td{border-top:1px solid #cec3d3;padding:8px 12px;border-right:1px solid #cec3d3;word-wrap:break-word;vertical-align:top;min-height:40px}",
    ROOT + ".ks-table tbody td:last-child{border-right:none}",
    ROOT + ".ks-table tbody tr:nth-child(even) td{background:#f9fafb}",
    ROOT +
      ".ks-obs-head{background:#e7e8e9;color:#2e0052;font-size:8px;font-weight:700;text-transform:uppercase;padding:6px 12px;border:1px solid #cec3d3;border-bottom:none;line-height:1.2}",
    ROOT +
      ".ks-obs-body{border:1px solid #cec3d3;padding:10px;font-size:10px;line-height:1.3;color:#191c1d;min-height:56px;max-height:88px;margin-bottom:16px;overflow:hidden;box-sizing:border-box}",
    ROOT +
      ".ks-sign-grid{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr;gap:6px;margin:0 0 6px;flex:0 1 auto;min-height:134px;max-height:252px;align-items:stretch;page-break-inside:avoid;box-sizing:border-box}",
    ROOT +
      ".ks-sign-grid > div{display:flex;flex-direction:column;min-height:0;height:100%;max-height:100%}",
    ROOT +
      ".ks-sign-box{border:1px solid #cec3d3;flex:1;min-height:67px;max-height:120px;background:#fafafa;display:flex;align-items:flex-end;justify-content:center;padding:5px;color:#cfcfcf;font-size:8px;text-align:center;box-sizing:border-box;overflow:hidden}",
    ROOT + ".ks-sign-cap{flex-shrink:0;border-top:2px solid #4b0082;padding-top:6px;margin-top:4px}",
    ROOT +
      ".ks-sign-cap p{margin:2px 0 0;font-size:8px;font-weight:700;color:#2e0052;text-transform:uppercase;letter-spacing:0.05em}",
    ROOT +
      ".ks-sign-cap .hint{font-size:8px;font-weight:400;color:#4c4451;line-height:1.25;margin-top:2px;text-transform:none;letter-spacing:0}",
    ROOT +
      ".ks-footer{border-top:1px solid #cec3d3;padding-top:8px;text-align:center;page-break-inside:avoid;flex-shrink:0}",
    ROOT +
      ".ks-footer-row{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-bottom:4px;font-size:9px;font-weight:600;color:#191c1d}",
    ROOT +
      ".ks-footer-note{font-size:8px;line-height:1.25;color:#7d7483;max-width:100%;margin:0 auto;font-weight:500}",
    /* Página 2: evidencias (imágenes reducidas, sin deformar) */
    ROOT +
      ".ks-page-evidencias{break-before:page;page-break-before:always;-webkit-region-break-before:always;padding:10px 12px;margin:0 auto;background:#fff;max-width:720px;border:1px solid #cec3d3;box-sizing:border-box;page-break-inside:auto}",
    ROOT +
      ".ks-ev-h{font-family:'Segoe UI','Space Grotesk',sans-serif;font-size:14px;font-weight:700;color:#2e0052;margin:0 0 4px;text-transform:uppercase}",
    ROOT + ".ks-ev-sub{font-size:9px;color:#4c4451;margin:0 0 10px;line-height:1.3}",
    ROOT +
      ".ks-ev-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;box-sizing:border-box}",
    ROOT +
      ".ks-ev-slot{border:1px solid #7846aa;border-radius:3px;background:linear-gradient(180deg,#f3f4f6 0%,#fff 40%);overflow:hidden;display:flex;flex-direction:column;min-height:0;box-sizing:border-box}",
    ROOT +
      ".ks-ev-cap{background:#ede9fe;color:#572388;font-size:8px;font-weight:700;text-transform:uppercase;padding:4px 6px;border-bottom:1px solid #cec3d3;line-height:1.2}",
    ROOT +
      ".ks-ev-img-wrap{width:100%;max-width:100%;height:148px;max-height:148px;min-height:102px;display:flex;align-items:center;justify-content:center;padding:6px;background:#fff;box-sizing:border-box;overflow:hidden}",
    ROOT +
      ".ks-ev-img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;margin:0 auto;object-fit:contain;image-rendering:auto}",
    ROOT + ".ks-ev-empty{padding:20px;color:#9ca3af;font-size:9px;font-weight:700;text-align:center}",
  ].join("");

  function chk(on, label) {
    return (
      '<span class="ks-chk"><span class="ks-dot ' +
      (on ? "ks-dot--on" : "ks-dot--off") +
      '">' +
      (on ? "✓" : "") +
      "</span> " +
      label +
      "</span>"
    );
  }

  /**
   * d: datos ya escapados con escapeHtml (except imgSrc* = data URLs crudos).
   */
  global.KITCHENSERV_buildSolicitudPdfHtml = function (d) {
    return (
      '<div class="ks-pdf">' +
      '<section class="ks-print-wrap ks-page-one">' +
      '<header class="ks-topbar">' +
      '<div><h1 class="ks-brand-name">KitchenServ</h1>' +
      '<p class="ks-brand-sub">Aura Precision Industrial</p></div>' +
      '<div><h2 class="ks-doc-title">Orden de servicio</h2>' +
      '<div class="ks-meta-right">' +
      "<span>Folio: <strong>" +
      d.folio +
      "</strong></span><br/>" +
      "<span>Fecha: <strong>" +
      d.fechaDisplay +
      "</strong></span><br/>" +
      "<span style=\"opacity:0.88\">Generación: <strong>" +
      d.generatedAt +
      "</strong></span>" +
      "</div></div></header>" +
      '<div class="ks-block-grid">' +
      '<div class="ks-block-col">' +
      ksRow("Cliente:", d.cliente) +
      ksRow("Ubicación:", d.ubicacion) +
      ksRow("Equipo:", d.equipoLine) +
      ksRow("Modelo:", d.modelo) +
      "</div>" +
      '<div class="ks-block-col">' +
      ksRow("Distribuidor:", d.distribuidor) +
      ksRow("Marca:", d.marca) +
      ksRow("Serie:", d.serie) +
      ksRow("Orden:", d.ordenRef) +
      "</div>" +
      "</div>" +
      '<div class="ks-diag-h">Diagnóstico técnico (falla reportada)</div>' +
      '<div class="ks-diag-body">' +
      (d.diagnostico || "—") +
      "</div>" +
      '<div class="ks-spec3">' +
      '<div class="ks-spec3-cell"><div class="ks-spec3-h">Amperaje</div><div class="ks-spec3-v">' +
      (d.amperaje || "—") +
      "</div></div>" +
      '<div class="ks-spec3-cell"><div class="ks-spec3-h">Voltaje</div><div class="ks-spec3-v">' +
      (d.voltaje || "—") +
      "</div></div>" +
      '<div class="ks-spec3-cell"><div class="ks-spec3-h">Presión</div><div class="ks-spec3-v">' +
      (d.presion || "—") +
      "</div></div>" +
      "</div>" +
      '<div class="ks-dual">' +
      '<div class="ks-temp-grid">' +
      '<div class="ks-temp-l">Temp. ambiente</div>' +
      '<div class="ks-temp-v">' +
      (d.tempAmbiente || "—") +
      "</div>" +
      '<div class="ks-temp-l">Temp. cabina</div>' +
      '<div class="ks-temp-v">' +
      (d.tempCabina || "—") +
      "</div>" +
      "</div>" +
      '<div class="ks-choice-box">' +
      '<div class="ks-choice-row"><div class="ks-choice-l">Garantía</div><div class="ks-choice-r">' +
      chk(d.garantiaVigente, "Vigente") +
      chk(d.garantiaExpirada, "Expirada / no") +
      "</div></div>" +
      '<div class="ks-choice-row"><div class="ks-choice-l">Servicio</div><div class="ks-choice-r">' +
      chk(d.tipoRevision, "Revisión") +
      chk(d.tipoReparacion, "Reparación") +
      chk(d.tipoMantenimiento, "Mantenimiento") +
      "</div></div>" +
      "</div>" +
      "</div>" +
      '<div class="ks-table-wrap"><table class="ks-table">' +
      "<thead><tr>" +
      "<th>Descripción de refacciones</th>" +
      '<th class="ks-th-c" style="width:92px;text-align:center">Estado inicial</th>' +
      "</tr></thead>" +
      "<tbody>" +
      (d.tablaRefaccionesRows || "") +
      "</tbody></table></div>" +
      '<div class="ks-obs-head">Observaciones / GPS</div>' +
      '<div class="ks-obs-body">' +
      (d.observaciones || "—") +
      "</div>" +
      '<div class="ks-sign-grid">' +
      '<div><div class="ks-sign-box" aria-hidden="true">Firma técnico</div><div class="ks-sign-cap"><p>Firma del técnico</p><p class="hint">KitchenServ · Nombre · Fecha · Cédula (si aplica)</p></div></div>' +
      '<div><div class="ks-sign-box" aria-hidden="true">Firma cliente</div><div class="ks-sign-cap"><p>Firma del cliente</p><p class="hint">' +
      (d.firmaClienteHint || "") +
      "</p></div></div>" +
      "</div>" +
      '<footer class="ks-footer"><div class="ks-footer-row">' +
      "<span>servicios@kitchenserv.com.mx</span><span>|</span>" +
      "<span>www.kitchenserv.com.mx</span>" +
      "</div>" +
      '<p class="ks-footer-note">KitchenServ Industrial Reliability. Esta orden documenta datos de la solicitud recibida. Las evidencias fotográficas se incluyen en la página siguiente.</p>' +
      "</footer>" +
      "</section>" +
      '<section class="ks-page-evidencias">' +
      '<h3 class="ks-ev-h">Evidencias fotográficas</h3>' +
      '<p class="ks-ev-sub">Folio <strong>' +
      d.folio +
      "</strong></p>" +
      '<div class="ks-ev-grid">' +
      evSlot(d.titulo1, d.imgSrc1) +
      evSlot(d.titulo2, d.imgSrc2) +
      "</div>" +
      '<div class="ks-ev-grid">' +
      evSlot(d.titulo3, d.imgSrc3) +
      evSlot(d.titulo4, d.imgSrc4) +
      "</div>" +
      "</section>" +
      "</div>"
    );
  };

  function ksRow(label, content) {
    return (
      '<div class="ks-row"><div class="ks-lab">' +
      label +
      '</div><div class="ks-val">' +
      (content || "—") +
      "</div></div>"
    );
  }

  function evSlot(title, imgSrc) {
    var inner;
    if (imgSrc && String(imgSrc).length > 20) {
      inner =
        '<div class="ks-ev-img-wrap"><img class="ks-ev-img" src="' +
        imgSrc +
        '" alt="' +
        (title || "Foto").replace(/"/g, "") +
        '"/></div>';
    } else {
      inner =
        '<div class="ks-ev-img-wrap ks-ev-empty">Sin archivo / opcional vacío</div>';
    }
    return (
      '<div class="ks-ev-slot"><div class="ks-ev-cap">' +
      title +
      "</div>" +
      inner +
      "</div>"
    );
  }
})(typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : this);
