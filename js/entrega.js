import { mountShell } from "./layout.js";
import { findBairro, bairroOptionsHTML } from "./delivery.js";
import { getSavedBairro, saveBairro, syncAreas } from "./storage.js";
import { $, money, escapeHTML } from "./utils.js";

mountShell();

const select = $("bairroSelect");
const button = $("calcDeliveryBtn");
const result = $("deliveryResult");

function showResult() {
  const bairro = findBairro(select.value);

  if (!bairro) {
    result.innerHTML = `
      <span>⌖</span>
      <div>
        <strong>Selecione seu bairro</strong>
        <small>Vamos estimar prazo e taxa de entrega.</small>
      </div>
    `;

    return;
  }

  saveBairro(bairro.id);

  result.innerHTML = `
    <span>⌖</span>
    <div>
      <strong>
        Entrega estimada: ${bairro.min}–${bairro.max} min
      </strong>

      <small>
        Taxa de entrega:
        ${bairro.fee === 0 ? "grátis" : money(bairro.fee)}
        · ${escapeHTML(bairro.name)}
      </small>
    </div>
  `;
}

async function loadAreas() {
  try {
    const areas = await syncAreas();

    if (!areas.length) {
      select.innerHTML = `
        <option value="">Nenhum bairro disponível</option>
      `;

      result.textContent = "Não há bairros disponíveis para entrega.";

      return;
    }

    const savedBairro = getSavedBairro();

    select.innerHTML = bairroOptionsHTML(
      findBairro(savedBairro) ? savedBairro : ""
    );

    select.disabled = false;
    button.disabled = false;

    showResult();

  } catch (error) {
    console.error(error);

    select.innerHTML = `
      <option value="">Erro ao carregar bairros</option>
    `;

    result.textContent =
      "Não foi possível consultar as entregas. Atualize a página.";
  }
}

async function calculateDelivery() {
  const selectedId = select.value;

  button.disabled = true;
  select.disabled = true;

  try {
    await syncAreas();

    select.innerHTML = bairroOptionsHTML(
      findBairro(selectedId) ? selectedId : ""
    );

    showResult();

  } catch (error) {
    console.error(error);

    result.textContent =
      "Não foi possível atualizar a taxa de entrega.";

  } finally {
    button.disabled = false;
    select.disabled = false;
  }
}

button.addEventListener("click", calculateDelivery);

select.addEventListener("change", showResult);

loadAreas();