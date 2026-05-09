import { getSupabase } from "./supabaseClient.js";

const BUCKET = "service-evidence";

/** Sube archivo y devuelve URL pública (bucket público). */
export async function uploadServiceEvidence(serviceId, file, subName) {
  const sb = getSupabase();
  const safeName =
    subName ||
    String(file?.name || "foto.jpg")
      .replace(/[^\w.-]+/g, "_")
      .slice(0, 80);
  const path = `${serviceId}/${Date.now()}-${safeName}`;
  const body = await file.arrayBuffer();
  const { error } = await sb.storage.from(BUCKET).upload(path, body, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });
  if (error) throw error;

  const { data } = sb.storage.from(BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) throw new Error("No se obtuvo URL pública");
  return data.publicUrl;
}

/** Sube el PDF definitivo de la orden (misma ruta permite sustituir con upsert). */
export async function uploadSolicitudPdfBlob(serviceId, pdfBlob) {
  const sb = getSupabase();
  const stamp = Date.now();
  const path = `${serviceId}/${stamp}-orden-solicitud.pdf`;
  const body =
    pdfBlob instanceof Blob ? await pdfBlob.arrayBuffer() : pdfBlob;
  const { error } = await sb.storage.from(BUCKET).upload(path, body, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (error) throw error;

  const { data } = sb.storage.from(BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) throw new Error("No se obtuvo URL pública del PDF");
  return data.publicUrl;
}
