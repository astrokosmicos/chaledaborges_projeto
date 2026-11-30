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

export async function renderOrders() {
  try {
    const orders = await fetchOrders();

    $("ordersCount").textContent = orders.length;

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
              ${escapeHTML(o.address || "Retirada no local")}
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

                Entrega ${money(o.fee_cents / 100)}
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

  } catch (error) {
    $("ordersCount").textContent = "—";

    $("adminOrdersList").innerHTML = `
      <div class="empty-state">
        ${escapeHTML(error.message)}
      </div>
    `;
  }
}

export function initOrders() {

  $("adminOrdersList").addEventListener("change", async e => {

    if (e.target.dataset.act !== "status") return;

    const id = e.target.closest(".order-card").dataset.id;
    const status = e.target.value;

    e.target.disabled = true;

    try {
      await updateOrderStatus(id, status);
      toast("Status atualizado");

    } catch (error) {
      toast(error.message);

    } finally {
      await renderOrders();
    }
  });

  $("adminOrdersList").addEventListener("click", async e => {

    const button = e.target.closest('[data-act="payment"]');

    if (!button) return;

    const id = button.closest(".order-card").dataset.id;

    if (!window.confirm(
      `Confirma que recebeu o pagamento do pedido #${id}?`
    )) return;

    button.disabled = true;

    try {
      await confirmOrderPayment(id);
      toast("Pagamento confirmado!");

    } catch (error) {
      toast(error.message);

    } finally {
      await renderOrders();
    }
  });

  $("refreshOrders").addEventListener("click", renderOrders);
}