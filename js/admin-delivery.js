import { normalizeArea, syncAreas } from "./storage.js";
import { fetchAdminAreas, createArea, updateArea } from "./auth.js";
import { slugify } from "./delivery.js";
import { $, escapeHTML, toast } from "./utils.js";

let bairros = [];

export async function renderDelivery() {
  try {
    const areas = await fetchAdminAreas();

    bairros = areas.map(normalizeArea);

    $("adminBairrosList").innerHTML = bairros.map(b => `
      <div class="admin-bairro-row" data-id="${escapeHTML(b.id)}">

        <input data-f="name"
          value="${escapeHTML(b.name)}"
          aria-label="Bairro">

        <input data-f="fee"
          type="number"
          min="0"
          step="0.01"
          value="${b.fee}"
          aria-label="Taxa (R$)">

        <input data-f="min"
          type="number"
          min="1"
          max="500"
          value="${b.min}"
          aria-label="Tempo mínimo">

        <input data-f="max"
          type="number"
          min="1"
          max="500"
          value="${b.max}"
          aria-label="Tempo máximo">

        <label class="check">
          <input data-f="active"
            type="checkbox"
            ${b.active ? "checked" : ""}>
          Ativo
        </label>

        <button class="btn" type="button" data-act="save">
          Salvar
        </button>

      </div>
    `).join("");

  } catch (error) {
    console.error(error);
    toast("Não foi possível carregar os bairros.");
  }
}

function validateArea(name, fee, min, max) {
  if (!name || name.length > 100) {
    throw new Error("Informe um nome de bairro válido.");
  }

  if (!Number.isFinite(fee) || fee < 0 || fee > 1000) {
    throw new Error("Informe uma taxa válida.");
  }

  if (
    !Number.isInteger(min) ||
    !Number.isInteger(max) ||
    min < 1 ||
    max < min ||
    max > 500
  ) {
    throw new Error("Informe prazos de entrega válidos.");
  }
}

export function initDelivery() {
  const list = $("adminBairrosList");

  list.addEventListener("click", async e => {
    const btn = e.target.closest('[data-act="save"]');

    if (!btn || btn.disabled) return;

    const row = btn.closest(".admin-bairro-row");
    const id = row.dataset.id;

    const name = row.querySelector('[data-f="name"]').value.trim();
    const feeInput = row.querySelector('[data-f="fee"]').value;
    const fee = Number(feeInput);
    const min = Number(row.querySelector('[data-f="min"]').value);
    const max = Number(row.querySelector('[data-f="max"]').value);
    const active = row.querySelector('[data-f="active"]').checked;

    try {
      if (feeInput === "") {
        throw new Error("Informe a taxa de entrega.");
      }

      validateArea(name, fee, min, max);

      btn.disabled = true;

      await updateArea(id, {
        name,
        fee_cents: Math.round(fee * 100),
        min_minutes: min,
        max_minutes: max,
        active
      });

      await renderDelivery();
      await syncAreas();

      toast("Bairro atualizado com sucesso!");

    } catch (error) {
      console.error(error);
      toast(error.message || "Erro ao atualizar bairro.");

    } finally {
      btn.disabled = false;
    }
  });

  $("addBairro").addEventListener("click", async () => {
    const btn = $("addBairro");

    if (btn.disabled) return;

    const name = $("newBairroName").value.trim();
    const feeInput = $("newBairroFee").value;
    const fee = Number(feeInput);
    const min = Number($("newBairroMin").value || 30);
    const max = Number($("newBairroMax").value || 50);

    try {
      if (feeInput === "") {
        throw new Error("Informe a taxa de entrega.");
      }

      validateArea(name, fee, min, max);

      let id = slugify(name).slice(0, 45);

      if (!id) {
        throw new Error("Informe um nome válido.");
      }

      if (bairros.some(b => b.id === id)) {
        id += `_${Date.now().toString(36)}`;
      }

      btn.disabled = true;

      await createArea({
        id,
        name,
        fee_cents: Math.round(fee * 100),
        min_minutes: min,
        max_minutes: max
      });

      for (const field of [
        "newBairroName",
        "newBairroFee",
        "newBairroMin",
        "newBairroMax"
      ]) {
        $(field).value = "";
      }

      await renderDelivery();
      await syncAreas();

      toast("Bairro cadastrado com sucesso!");

    } catch (error) {
      console.error(error);
      toast(error.message || "Erro ao cadastrar bairro.");

    } finally {
      btn.disabled = false;
    }
  });
}