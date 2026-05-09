import { getSupabase } from "./supabaseClient.js";

const selectAdmin =
  `id,status_id,assigned_to,created_at,failure_description,description,client_id,location_id,equipment_id,solicitud_pdf_url,
   service_status(name),
   clients(id,name,email,phone),
   equipment(id,brand,model,serial_number)`;

export async function getServicesForAdmin(statusName) {
  const sb = getSupabase();
  let q = sb.from("services").select(selectAdmin).order("created_at", { ascending: false });
  if (statusName) {
    const { data: st } = await sb.from("service_status").select("id").eq("name", statusName).maybeSingle();
    if (st?.id) q = q.eq("status_id", st.id);
  }
  return q;
}

const selectTechDetail =
  `id,status_id,assigned_to,created_at,failure_description,description,priority,scheduled_date,
   form_extras,solicitud_pdf_url,client_id,location_id,equipment_id,
   service_status(name),
   clients(id,name,email,phone),
   equipment(id,brand,model,serial_number),
   client_locations(id,address,latitude,longitude)`;

export async function getServicesForTechnician() {
  const sb = getSupabase();
  return sb.from("services").select(selectTechDetail).order("scheduled_date", { ascending: true }).order("created_at", {
    ascending: false,
  });
}

export async function getServiceByIdForAdmin(serviceId) {
  const sb = getSupabase();
  return sb.from("services").select(selectTechDetail).eq("id", serviceId).maybeSingle();
}

export async function getEmployeeWithProfile(employeeId) {
  if (!employeeId) return { data: null, error: null };
  const sb = getSupabase();
  return sb.from("employees").select("id,profiles(full_name,email)").eq("id", employeeId).maybeSingle();
}

const selectFinancePicker =
  "id,created_at,service_status(name),clients(name),equipment(brand,model,serial_number)";

export async function listServicesFinancePicker(limit = 300) {
  const sb = getSupabase();
  return sb.from("services").select(selectFinancePicker).order("created_at", { ascending: false }).limit(limit);
}

/** Servicios del cliente autenticado (RLS restringe filas). */
export async function listMyServicesAsClient() {
  const sb = getSupabase();
  return sb
    .from("services")
    .select(
      "id,created_at,failure_description,solicitud_pdf_url,service_status(name),equipment(brand,model,serial_number)"
    )
    .order("created_at", { ascending: false });
}

export async function listEmployees(activeOnly = true) {
  const sb = getSupabase();
  let q = sb.from("employees").select("id,hire_date,is_active,profile_id,profiles(full_name,email)");
  if (activeOnly) q = q.eq("is_active", true);
  return q;
}

export async function assignTechnician(serviceId, employeeId) {
  const sb = getSupabase();
  const { data: st, error: e1 } = await sb.from("service_status").select("id").eq("name", "asignado").maybeSingle();
  if (e1) throw e1;
  if (!st?.id) throw new Error("Estado 'asignado' no existe");
  return sb
    .from("services")
    .update({ assigned_to: employeeId, status_id: st.id })
    .eq("id", serviceId)
    .select(selectAdmin)
    .maybeSingle();
}

export async function updateServiceStatus(serviceId, statusName) {
  const sb = getSupabase();
  const { data: st, error: e1 } = await sb.from("service_status").select("id").eq("name", statusName).maybeSingle();
  if (e1) throw e1;
  if (!st?.id) throw new Error(`Estado ${statusName} no existe`);
  return sb.from("services").update({ status_id: st.id }).eq("id", serviceId).select(selectAdmin).maybeSingle();
}

function isSubmitGuestServiceArityMismatch(err) {
  if (!err) return false;
  const msg = String(err.message || err.details || "");
  const code = err.code;
  if (code === "42883" || code === "PGRST202") return true;
  if (/submit_guest_service/i.test(msg) && /does not exist|no existe|not find/i.test(msg)) return true;
  return false;
}

export async function submitGuestService(payload) {
  const sb = getSupabase();
  const baseArgs = {
    p_client_name: payload.clientName,
    p_client_phone: payload.clientPhone || "",
    p_client_email: payload.clientEmail || "",
    p_address: payload.address || "",
    p_latitude: payload.latitude,
    p_longitude: payload.longitude,
    p_brand: payload.brand || "",
    p_model: payload.model || "",
    p_serial: payload.serial || "",
    p_failure: payload.failure || "",
    p_form_extras: payload.formExtras || {},
  };
  const withLinked =
    payload.existingClientId != null && String(payload.existingClientId).trim() !== ""
      ? { ...baseArgs, p_existing_client_id: String(payload.existingClientId).trim() }
      : baseArgs;

  let { data, error } = await sb.rpc("submit_guest_service", withLinked);
  if (error && withLinked !== baseArgs && isSubmitGuestServiceArityMismatch(error)) {
    ({ data, error } = await sb.rpc("submit_guest_service", baseArgs));
  }
  if (error) return { data: null, guestToken: null, error };
  if (Array.isArray(data) && data.length && typeof data[0] === "object") {
    const row = data[0];
    const sid = row.service_id ?? row.serviceId;
    const tok = row.guest_token ?? row.guestToken;
    if (sid) return { data: sid, guestToken: tok ?? null, error: null };
  }
  if (data != null && typeof data === "object" && !Array.isArray(data)) {
    const row = data;
    const sid = row.service_id ?? row.serviceId;
    const tok = row.guest_token ?? row.guestToken;
    if (sid) return { data: sid, guestToken: tok ?? null, error: null };
  }
  if (typeof data === "string") {
    const trimmed = String(data).trim();
    if (trimmed.startsWith("{")) {
      try {
        const row = JSON.parse(trimmed);
        if (row && typeof row === "object" && !Array.isArray(row)) {
          const sid = row.service_id ?? row.serviceId;
          const tok = row.guest_token ?? row.guestToken;
          if (sid) return { data: sid, guestToken: tok ?? null, error: null };
        }
      } catch (_) {
        /* seguir fallback */
      }
    }
    /* Antes se devolvía guestToken null y abortaba todo el envío */
    return { data: trimmed, guestToken: null, error: null };
  }
  return { data: null, guestToken: null, error: new Error("Respuesta inesperada de submit_guest_service") };
}

export async function addEvidenceUrl(serviceId, fileUrl, type, guestToken) {
  const sb = getSupabase();
  const args = {
    p_service_id: serviceId,
    p_file_url: fileUrl,
    p_type: type,
    p_guest_token: guestToken != null ? guestToken : null,
  };
  const { error } = await sb.rpc("add_service_evidence_url", args);
  if (error) throw error;
}

export async function listEvidences(serviceId) {
  const sb = getSupabase();
  return sb.from("service_evidences").select("*").eq("service_id", serviceId).order("uploaded_at");
}

export async function guestSetSolicitudPdfUrl(serviceId, guestToken, publicUrl) {
  const sb = getSupabase();
  return sb.rpc("guest_set_solicitud_pdf_url", {
    p_service_id: serviceId,
    p_guest_token: guestToken,
    p_pdf_public_url: publicUrl,
  });
}

export async function createEmployee(row) {
  const sb = getSupabase();
  return sb.from("employees").insert(row).select("*").single();
}

export async function updateEmployee(id, patch) {
  const sb = getSupabase();
  return sb.from("employees").update(patch).eq("id", id).select("*").single();
}
