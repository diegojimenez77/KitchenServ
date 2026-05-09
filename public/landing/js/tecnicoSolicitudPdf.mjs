/**
 * Orden tipo solicitud desde fila `services` + evidencias Storage (URLs públicas).
 * Compatible con plantilla global KITCHENSERV_buildSolicitudPdfHtml / render blob.
 */

export function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatFechaSolicitud(fechaISO) {
  if (!fechaISO || !String(fechaISO).trim()) return "—";
  const p = String(fechaISO).trim().slice(0, 10).split("-");
  if (p.length !== 3) return escapeHtml(String(fechaISO));
  return escapeHtml(`${p[2]}/${p[1]}/${p[0]}`);
}

function tablaRefaccionesHtml(selValue) {
  let desc;
  let est;
  if (selValue === "colocadas") {
    desc = escapeHtml("Declaración inicial: indicación de refacciones colocadas / suministradas.");
    est =
      '<span style="font-size:15px;line-height:1;color:#572388">\u2713</span>';
  } else if (selValue === "cotizar") {
    desc = escapeHtml("Declaración inicial: componentes pendientes por cotización.");
    est =
      '<strong style="color:#7846aa;font-size:12px;text-transform:uppercase">' +
      escapeHtml("A cotizar") +
      "</strong>";
  } else {
    desc = escapeHtml(
      selValue ? `Refacciones (valor: ${selValue}).` : "Sin refacciones indicadas (no aplica / ninguna)."
    );
    est = '<span style="opacity:0.65">\u2014</span>';
  }
  return (
    `<tr><td>${desc}</td><td style="text-align:center;vertical-align:middle">${est}</td></tr>` +
    '<tr style="height:16px;line-height:16px;"><td style="border-top:1px solid #cec3d3;padding:0"></td><td style="border-top:1px solid #cec3d3;padding:0"></td></tr>'
  );
}

function pickRelation(row) {
  if (row == null) return null;
  return Array.isArray(row) ? row[0] || null : row;
}

function mapEvidencePhotos(evidences) {
  const list = [...(evidences || [])].sort(function (a, b) {
    const ta = a.uploaded_at ? new Date(a.uploaded_at).getTime() : 0;
    const tb = b.uploaded_at ? new Date(b.uploaded_at).getTime() : 0;
    return ta - tb;
  });
  const placaRows = list.filter(function (e) {
    return e.type === "placa";
  });
  const placaUrl =
    placaRows.length > 0
      ? placaRows[placaRows.length - 1].file_url
      : "";

  const solicitudImgs = list
    .filter(function (e) {
      return e.type === "general" || e.type === "before";
    })
    .map(function (e) {
      return e.file_url;
    })
    .slice(0, 3);

  const techAfter = list
    .filter(function (e) {
      return e.type === "after";
    })
    .map(function (e) {
      return e.file_url;
    });

  const slots = solicitudImgs.slice();
  while (slots.length < 3) {
    const next = techAfter.shift();
    if (!next) break;
    slots.push(next);
  }

  return {
    imgSrc1: slots[0] || "",
    imgSrc2: slots[1] || "",
    imgSrc3: slots[2] || "",
    imgSrc4: placaUrl,
  };
}

/**
 * @param {{ id: string; failure_description?: string; description?: string; form_extras?: object;
 *   clients?: object; equipment?: object; client_locations?: object; created_at?: string }} svc
 * @param {Array<{ file_url: string; type: string; uploaded_at?: string }>} evidences
 */
export function buildSolicitudPdfDataFromService(svc, evidences) {
  const fx = svc && svc.form_extras && typeof svc.form_extras === "object" ? svc.form_extras : {};
  const client = pickRelation(svc.clients);
  const eq = pickRelation(svc.equipment);
  const loc = pickRelation(svc.client_locations);

  const nomCliente =
    client && client.name ? String(client.name).trim() : "";
  const marca = eq && eq.brand ? String(eq.brand) : "";
  const modelo = eq && eq.model ? String(eq.model) : "";
  const serie = eq && eq.serial_number ? String(eq.serial_number) : "";

  const ubic =
    fx.ubicacion && String(fx.ubicacion).trim()
      ? String(fx.ubicacion).trim()
      : loc && loc.address
        ? String(loc.address || "").trim()
        : "—";

  const ts = fx.tipo_servicio ? String(fx.tipo_servicio) : "";
  const gar = fx.garantia ? String(fx.garantia) : "";

  const lat = loc && loc.latitude != null ? String(loc.latitude) : "";
  const lon = loc && loc.longitude != null ? String(loc.longitude) : "";
  const refSel = fx.refacciones ? String(fx.refacciones) : "";

  const falla =
    (svc.failure_description && String(svc.failure_description).trim()) ||
    (svc.description && String(svc.description).trim()) ||
    "";

  const photos = mapEvidencePhotos(evidences || []);

  const folioSrv = escapeHtml(`KS-${String(svc.id).replace(/-/g, "").slice(0, 12).toUpperCase()}`);
  const genAt =
    svc.created_at
      ? new Date(svc.created_at).toLocaleString("es-MX")
      : new Date().toLocaleString("es-MX");

  return {
    folio: folioSrv,
    fechaDisplay: fx.fecha ? formatFechaSolicitud(fx.fecha) : formatFechaSolicitud(svc.created_at),
    generatedAt: escapeHtml(genAt),
    cliente: escapeHtml(nomCliente || "—"),
    ubicacion: escapeHtml(ubic || "—"),
    equipoLine: escapeHtml(
      [marca, modelo].filter(Boolean).join(" · ") ||
        "Equipamiento reportado en la solicitud."
    ),
    modelo: escapeHtml(modelo || "—"),
    distribuidor: escapeHtml(fx.distribuidor ? String(fx.distribuidor) : "—"),
    marca: escapeHtml(marca || "—"),
    serie: escapeHtml(serie || "—"),
    ordenRef: escapeHtml(`Servicio interno UUID: ${svc.id}`),
    diagnostico: escapeHtml(falla || "—"),
    amperaje: escapeHtml(fx.amperaje != null ? String(fx.amperaje) : "—"),
    voltaje: escapeHtml(fx.voltaje != null ? String(fx.voltaje) : "—"),
    presion: escapeHtml(fx.presion != null ? String(fx.presion) : "—"),
    tempAmbiente: escapeHtml(fx.temp_ambiente != null ? String(fx.temp_ambiente) : "—"),
    tempCabina: escapeHtml(fx.temp_cabina != null ? String(fx.temp_cabina) : "—"),
    garantiaVigente: gar === "vigente",
    garantiaExpirada: gar === "expirada",
    tipoRevision: ts === "revision",
    tipoReparacion: ts === "reparacion",
    tipoMantenimiento: ts === "mantenimiento",
    tablaRefaccionesRows: tablaRefaccionesHtml(refSel),
    observaciones: escapeHtml(
      "Coordenadas: lat " +
        (lat || "—") +
        ", lon " +
        (lon || "—") +
        ". Lista refacciones (código): " +
        (refSel || "—") +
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
    imgSrc1: photos.imgSrc1,
    imgSrc2: photos.imgSrc2,
    imgSrc3: photos.imgSrc3,
    imgSrc4: photos.imgSrc4,
  };
}
