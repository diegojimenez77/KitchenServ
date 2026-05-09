import { listInventoryItems, listServiceParts, registerServicePartWithStock } from "./api/inventory.js";

function pickRelation(row) {
  if (row == null) return null;
  return Array.isArray(row) ? row[0] || null : row;
}

async function refreshPartsList(ul, serviceId) {
  ul.replaceChildren();
  const { data, error } = await listServiceParts(serviceId);
  if (error) {
    const li = document.createElement("li");
    li.textContent = "No se pudieron cargar refacciones.";
    ul.appendChild(li);
    return;
  }
  for (const row of data || []) {
    const it = pickRelation(row.inventory_items);
    const li = document.createElement("li");
    const name = it && it.name ? it.name : "Artículo";
    const sku = it && it.sku ? " · " + it.sku : "";
    li.textContent =
      name +
      sku +
      " · cant. " +
      String(row.quantity ?? "") +
      (row.price_at_time != null ? " · $" + String(row.price_at_time) : "");
    ul.appendChild(li);
  }
  if (!(data || []).length) {
    const li = document.createElement("li");
    li.textContent = "Sin refacciones registradas aún.";
    ul.appendChild(li);
  }
}

/**
 * @param {HTMLElement} container
 * @param {{ id: string }} svc
 * @param {(type: string, msg: string) => void} showMsg
 */
export async function mountServicePartsSection(container, svc, showMsg) {
  const h = document.createElement("h4");
  h.className = "heading-md tec-sec-title";
  h.style.marginTop = "1rem";
  h.textContent = "Refacciones (inventario)";
  container.appendChild(h);

  const ul = document.createElement("ul");
  ul.className = "evidence-list";
  container.appendChild(ul);
  await refreshPartsList(ul, svc.id);

  const row = document.createElement("div");
  row.className = "form-grid form-grid--2";
  row.style.marginTop = "0.75rem";

  const f1 = document.createElement("div");
  f1.className = "field";
  const l1 = document.createElement("label");
  l1.setAttribute("for", "svc-part-item-" + String(svc.id).slice(0, 8));
  l1.textContent = "Artículo";
  const sel = document.createElement("select");
  sel.id = "svc-part-item-" + String(svc.id).slice(0, 8);
  sel.className = "field";
  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = "— Elegir —";
  sel.appendChild(ph);
  const { data: items, error: ie } = await listInventoryItems();
  if (ie) showMsg("warn", ie.message || "No se cargó inventario.");
  for (const it of items || []) {
    const o = document.createElement("option");
    o.value = it.id;
    o.textContent = (it.name || "—") + " (stock " + String(it.stock ?? "0") + ")";
    sel.appendChild(o);
  }
  f1.appendChild(l1);
  f1.appendChild(sel);

  const f2 = document.createElement("div");
  f2.className = "field";
  const l2 = document.createElement("label");
  l2.setAttribute("for", "svc-part-qty-" + String(svc.id).slice(0, 8));
  l2.textContent = "Cantidad";
  const inp = document.createElement("input");
  inp.id = "svc-part-qty-" + String(svc.id).slice(0, 8);
  inp.type = "number";
  inp.min = "0";
  inp.step = "any";
  inp.value = "1";
  f2.appendChild(l2);
  f2.appendChild(inp);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn btn--secondary";
  btn.textContent = "Registrar refacción y descontar stock";
  btn.style.marginTop = "0.5rem";
  btn.addEventListener("click", async function () {
    const itemId = sel.value;
    const qty = parseFloat(inp.value);
    if (!itemId || !(qty > 0)) {
      showMsg("warn", "Elige artículo y cantidad válida.");
      return;
    }
    btn.disabled = true;
    try {
      const { error } = await registerServicePartWithStock(svc.id, itemId, qty);
      if (error) throw error;
      showMsg("ok", "Refacción registrada y stock actualizado.");
      inp.value = "1";
      await refreshPartsList(ul, svc.id);
    } catch (e) {
      showMsg("error", (e && e.message) || "No se pudo registrar (¿stock suficiente?)");
    } finally {
      btn.disabled = false;
    }
  });

  row.appendChild(f1);
  row.appendChild(f2);
  container.appendChild(row);
  container.appendChild(btn);
}
