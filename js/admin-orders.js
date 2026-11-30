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

function updatePagination() {
  $("adminOrdersPagination").hidden = totalPages <= 1;

  $("adminOrdersPage").textContent =
    `Página ${currentPage} de ${totalPages}`;

  $("adminOrdersPrevious").disabled = currentPage <= 1;

  $("adminOrdersNext").disabled = currentPage >= totalPages;
}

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

        const allowed = ALLOWED_STATUS[o.status] || [];

        const paid = o.payment_status === "confirmed";

        return `
          <article class="order-card" data-id="${Number(o.id)}">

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
                ${o.payment === "pix" ? "Pix" : "Dinheiro"}
              </strong>
            </p>

            <p class="${paid ? "payment-confirmed" : "payment-pending"}">
              ${paid
                ? "Pagamento confirmado"
                : "Pagamento não confirmado"}
            </p>

            ${o.payment_status === "pending" &&
              o.status !== "cancelled" ? `
                <button class="primary-btn"
                  data-act="payment" type="button">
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

              <strong>${money(o.total_cents / 100)}</strong>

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

      : `<div class="empty-state">
          Nenhum pedido registrado.
        </div>`;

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

function lockOrderActions() {
  updatingOrder = true;

  $("refreshOrders").disabled = true;
  $("adminOrdersPrevious").disabled = true;
  $("adminOrdersNext").disabled = true;

  $("adminOrdersList")
    .querySelectorAll("select, button")
    .forEach(element => {
      element.disabled = true;
    });
}

export function initOrders() {

  $("adminOrdersList").addEventListener("change", async e => {

    if (e.target.dataset.act !== "status") return;

    if (loadingOrders || updatingOrder) return;

    const id = e.target.closest(".order-card").dataset.id;
    const status = e.target.value;

    lockOrderActions();

    try {
      await updateOrderStatus(id, status);

      toast("Status atualizado");

    } catch (error) {
      toast(error.message);

    } finally {
      updatingOrder = false;

      await renderOrders(currentPage);
    }
  });

  $("adminOrdersList").addEventListener("click", async e => {

    const button = e.target.closest('[data-act="payment"]');

    if (!button) return;

    if (loadingOrders || updatingOrder) return;

    const id = button.closest(".order-card").dataset.id;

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
  });

  $("refreshOrders").addEventListener("click", () => {
    renderOrders(1);
  });

  $("adminOrdersPrevious").addEventListener("click", () => {
    if (currentPage > 1) {
      renderOrders(currentPage - 1);
    }
  });

  $("adminOrdersNext").addEventListener("click", () => {
    if (currentPage < totalPages) {
      renderOrders(currentPage + 1);
    }
  });
}