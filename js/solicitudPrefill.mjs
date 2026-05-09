import { getSession } from "./api/auth.js";
import { isSupabaseConfigured } from "./api/supabaseClient.js";
import { fetchMyLinkedClient } from "./api/clients.js";

async function run() {
  const sessionRow = document.querySelector(".form-session");
  const strong = sessionRow?.querySelector("strong");
  if (!sessionRow || !strong) return;

  if (!isSupabaseConfigured()) {
    strong.textContent = "invitado";
    return;
  }

  const {
    data: { session },
  } = await getSession();
  if (!session?.user) {
    strong.textContent = "invitado";
    return;
  }

  strong.textContent = session.user.email || "cliente";

  const { data: clientRow } = await fetchMyLinkedClient();
  if (!clientRow) return;

  const linkedId = document.getElementById("linked-client-id");
  if (linkedId && clientRow.id) linkedId.value = String(clientRow.id);

  const nameInput = document.getElementById("nombre-cliente");
  if (nameInput && clientRow.name) nameInput.value = clientRow.name;

  const phoneInput = document.getElementById("telefono-cliente");
  if (phoneInput && clientRow.phone && !phoneInput.value.trim()) {
    phoneInput.value = clientRow.phone;
  }

  const emailInput = document.getElementById("email-cliente");
  if (emailInput && clientRow.email && !emailInput.value.trim()) {
    emailInput.value = clientRow.email;
  }

  const ubic = document.getElementById("ubicacion-texto");
  /* Ubicaciones múltiples: no sobrescribir si el usuario ya escribió */
  if (ubic && !ubic.value.trim() && session.user.user_metadata?.default_address) {
    ubic.value = session.user.user_metadata.default_address;
  }
}

run().finally(() => {
  try {
    document.dispatchEvent(new CustomEvent("kitchenserv-solicitud-prefilled"));
  } catch (_) {
    /* ignore */
  }
});
