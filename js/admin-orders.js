import {
  fetchOrders,
  updateOrderStatus,
  confirmOrderPayment
} from "./auth.js";

import { whatsappLink } from "./checkout.js";

import {
  $,
  escapeHTML,
  money,
  formatDateTime,
  toast
} from "./utils.js";

const STATUS_LABELS = {
  received: "Recebido",
  preparing: "Em preparação",
  ready: "Pronto",
  completed: "Concluído",
  cancelled: "Cancelado"
};

const ALLOWED_STATUS = {
  received: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [],
  cancelled: []
};

let currentPage = 1;
let totalPages = 1;
let loadingOrders = false;
let updatingOrder = false;

// Atualiza a paginação dos pedidos
function updatePagination() {
  $("adminOrdersPagination").hidden = totalPages <= 1;

  $("adminOrdersPage").textContent =
    `Página ${currentPage} de ${totalPages}`;

  $("adminOrdersPrevious").disabled =
    currentPage <= 1;

  $("adminOrdersNext").disabled =
    currentPage >= totalPages;
}

// Carrega os pedidos cadastrados
export async function renderOrders(page = currentPage) {
  if (loadingOrders || updatingOrder) return;

  loadingOrders = true;

  $("refreshOrders").disabled = true;
  $("adminOrdersPrevious").disabled = true;
  $("adminOrdersNext").disabled = true;

  try {
    const data = await fetchOrders(page, "all");

    const orders = data.orders;

    currentPage = Number(data.page);
    totalPages = Number(data.pages);

    $("ordersCount").textContent = data.total;

    $("adminOrdersList").innerHTML = orders.length
      ? orders.map(o => {

        const allowed =
          ALLOWED_STATUS[o.status] || [];

        const paid =
          o.payment_status === "confirmed";

        const hasAlcohol =
          Number(o.contains_alcohol) === 1;

        return `
          <article class="order-card"
            data-id="${Number(o.id)}"
            data-alcohol="${hasAlcohol ? "1" : "0"}"
            data-age-verified="${o.age_verified_at ? "1" : "0"}">

            <header>
              <div>
                <strong>#${Number(o.id)}</strong>
                <small>${formatDateTime(o.created_at)}</small>
              </div>

              <select data-act="status"
                aria-label="Status do pedido"
                ${allowed.length === 0 ? "disabled" : ""}>

                <option value="${escapeHTML(o.status)}" selected>
                  ${escapeHTML(STATUS_LABELS[o.status] || o.status)}
                </option>

                ${allowed.map(s => `
                  <option value="${s}">
                    ${STATUS_LABELS[s]}
                  </option>
                `).join("")}

              </select>
            </header>

            <p>
              <b>${escapeHTML(o.customer_name)}</b>
              · ${escapeHTML(o.customer_phone)}
              <br>

              ${o.fulfillment === "pickup"
                ? "Retirada no local"
                : escapeHTML(o.address || "")}
            </p>

            ${hasAlcohol ? `
              <div class="age-notice">

                <strong>
                  Pedido contém bebidas alcoólicas
                </strong>

                ${o.status === "cancelled" ? `
                  <p>Pedido cancelado.</p>
                ` : `
                  <p>
                    Confira um documento oficial com foto
                    antes de entregar as bebidas.
                  </p>

                  ${o.age_declared_at ? `
                    <p>
                      Cliente declarou ter 18 anos ou mais.
                    </p>
                  ` : ""}

                  ${o.age_verified_at ? `
                    <p class="payment-confirmed">
                      Maioridade conferida e registrada.
                    </p>

                    <small>
                      Conferência:
                      ${formatDateTime(o.age_verified_at)}
                    </small>

                  ` : o.status === "ready" ? `

                    <label class="age-check">
                      <input type="checkbox" data-act="age">

                      Documento conferido e maioridade
                      comprovada.
                    </label>

                    <small>
                      Confirme somente após conferir
                      presencialmente o documento.
                    </small>

                  ` : `
                    <p>
                      Conferência de documento pendente.
                    </p>
                  `}
                `}

              </div>
            ` : ""}

            <ul>
              ${o.items.map(i => `
                <li>
                  ${Number(i.quantity)}×
                  ${escapeHTML(i.product_name)}
                </li>
              `).join("")}
            </ul>

            ${o.notes ? `
              <p class="order-notes">
                Obs.: ${escapeHTML(o.notes)}
              </p>
            ` : ""}

            <p>
              Forma de pagamento:

              <strong>
                ${o.payment === "pix"
                  ? "Pix"
                  : "Dinheiro"}
              </strong>
            </p>

            <p class="${paid
              ? "payment-confirmed"
              : "payment-pending"}">

              ${paid
                ? "Pagamento confirmado"
                : "Pagamento não confirmado"}

            </p>

            ${o.payment_status === "pending" &&
              o.status !== "cancelled" ? `

                <button class="primary-btn"
                  data-act="payment"
                  type="button">

                  Confirmar pagamento

                </button>

            ` : ""}

            <footer>

              <span>
                ${o.change_for_cents
                  ? `Troco p/ ${money(o.change_for_cents / 100)} · `
                  : ""}

                ${o.fulfillment === "pickup"
                  ? "Retirada grátis"
                  : `Entrega ${money(o.fee_cents / 100)}`}
              </span>

              <strong>
                ${money(o.total_cents / 100)}
              </strong>

              <a class="ghost-btn"
                target="_blank"
                rel="noopener"
                href="${escapeHTML(whatsappLink(
                  o.customer_phone,
                  `Olá, ${o.customer_name}! Sobre o seu pedido #${o.id}...`
                ))}">

                Chamar cliente

              </a>

            </footer>

          </article>
        `;

      }).join("")

      : `
        <div class="empty-state">
          Nenhum pedido registrado.
        </div>
      `;

    updatePagination();

  } catch (error) {

    $("ordersCount").textContent = "—";

    $("adminOrdersPagination").hidden = true;

    $("adminOrdersList").innerHTML = `
      <div class="empty-state">
        ${escapeHTML(error.message)}
      </div>
    `;

  } finally {

    loadingOrders = false;

    $("refreshOrders").disabled = false;

  }
}

// Bloqueia ações durante uma atualização
function lockOrderActions() {
  updatingOrder = true;

  $("refreshOrders").disabled = true;
  $("adminOrdersPrevious").disabled = true;
  $("adminOrdersNext").disabled = true;

  $("adminOrdersList")
    .querySelectorAll("select, button, input")
    .forEach(element => {
      element.disabled = true;
    });
}

// Inicializa os eventos dos pedidos
export function initOrders() {

  // Alteração do status
  $("adminOrdersList").addEventListener(
    "change",
    async e => {

      if (e.target.dataset.act !== "status") return;

      if (loadingOrders || updatingOrder) return;

      const card = e.target.closest(".order-card");

      const id = card.dataset.id;

      const status = e.target.value;

      const hasAlcohol =
        card.dataset.alcohol === "1";

      const alreadyVerified =
        card.dataset.ageVerified === "1";

      const ageVerified =
        card.querySelector('[data-act="age"]')
          ?.checked === true;

      // Impede a conclusão sem conferir o documento
      if (
        status === "completed" &&
        hasAlcohol &&
        !alreadyVerified &&
        !ageVerified
      ) {
        toast(
          "Confira o documento e confirme a maioridade antes de concluir."
        );

        e.target.value = "ready";

        return;
      }

      lockOrderActions();

      try {

        await updateOrderStatus(
          id,
          status,
          status === "completed" && ageVerified
        );

        toast("Status atualizado");

      } catch (error) {

        toast(error.message);

      } finally {

        updatingOrder = false;

        await renderOrders(currentPage);

      }
    }
  );

  // Confirmação do pagamento
  $("adminOrdersList").addEventListener(
    "click",
    async e => {

      const button =
        e.target.closest('[data-act="payment"]');

      if (!button) return;

      if (loadingOrders || updatingOrder) return;

      const id =
        button.closest(".order-card").dataset.id;

      if (!window.confirm(
        `Confirma que recebeu o pagamento do pedido #${id}?`
      )) return;

      lockOrderActions();

      try {

        await confirmOrderPayment(id);

        toast("Pagamento confirmado!");

      } catch (error) {

        toast(error.message);

      } finally {

        updatingOrder = false;

        await renderOrders(currentPage);

      }
    }
  );

  // Atualiza a lista de pedidos
  $("refreshOrders").addEventListener(
    "click",
    () => {
      renderOrders(1);
    }
  );

  // Página anterior
  $("adminOrdersPrevious").addEventListener(
    "click",
    () => {
      if (currentPage > 1) {
        renderOrders(currentPage - 1);
      }
    }
  );

  // Próxima página
  $("adminOrdersNext").addEventListener(
    "click",
    () => {
      if (currentPage < totalPages) {
        renderOrders(currentPage + 1);
      }
    }
  );
}