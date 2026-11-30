import { mountShell } from "./layout.js";
import { currentUser, fetchOrders } from "./auth.js";
import { $, escapeHTML, money, formatDateTime } from "./utils.js";

const STATUS_LABELS = {
  received: "Pedido recebido",
  preparing: "Em preparação",
  ready: "Pedido pronto",
  completed: "Concluído",
  cancelled: "Cancelado",
};

function renderOrder(order) {
  const status = STATUS_LABELS[order.status] || "Desconhecido";

  return `
    <article class="customer-order-card">

      <header class="customer-order-header">

        <div>
          <h3>Pedido #${escapeHTML(String(order.id))}</h3>

          <small>
            ${formatDateTime(order.created_at)}
          </small>
        </div>

        <span class="customer-status ${escapeHTML(order.status)}">
          ${status}
        </span>

      </header>

      <div class="customer-order-items">

        ${order.items.map(item => `
          <div class="customer-order-line">

            <span>
              ${Number(item.quantity)}×
              ${escapeHTML(item.product_name)}
            </span>

            <strong>
              ${money(
                Number(item.unit_price_cents) *
                Number(item.quantity) / 100
              )}
            </strong>

          </div>
        `).join("")}

      </div>

      <div class="customer-order-details">

        <p>
          <b>Pagamento:</b>
          ${order.payment === "pix" ? "Pix" : "Dinheiro"}
        </p>

        <p>
          <b>Recebimento:</b>
          ${order.fulfillment === "pickup"
            ? "Retirada no estabelecimento"
            : "Entrega"}
        </p>

        ${order.address ? `
          <p>
            <b>Endereço:</b>
            ${escapeHTML(order.address)}
          </p>
        ` : ""}

        ${order.notes ? `
          <p>
            <b>Observações:</b>
            ${escapeHTML(order.notes)}
          </p>
        ` : ""}

      </div>

      <div class="customer-order-totals">

        <div class="customer-order-line">
          <span>Subtotal</span>
          <strong>
            ${money(Number(order.subtotal_cents) / 100)}
          </strong>
        </div>

        <div class="customer-order-line">
          <span>Taxa de entrega</span>
          <strong>
            ${money(Number(order.fee_cents) / 100)}
          </strong>
        </div>

        <div class="customer-order-line customer-order-total">
          <span>Total</span>
          <strong>
            ${money(Number(order.total_cents) / 100)}
          </strong>
        </div>

      </div>

    </article>
  `;
}
let currentPage = 1;
let totalPages = 1;

function updatePagination() {
  $("myOrdersPagination").hidden = totalPages <= 1;

  $("myOrdersPage").textContent =
    `Página ${currentPage} de ${totalPages}`;

  $("myOrdersPrevious").disabled = currentPage <= 1;

  $("myOrdersNext").disabled = currentPage >= totalPages;
}

async function loadOrders(page = currentPage) {
  const button = $("refreshMyOrders");
  const list = $("myOrdersList");
  const message = $("ordersMessage");

  if (button.disabled) return;

  button.disabled = true;

  $("myOrdersPrevious").disabled = true;
  $("myOrdersNext").disabled = true;
  $("myOrdersPagination").hidden = true;

  list.innerHTML = "";

  message.hidden = false;
  message.textContent = "Carregando pedidos...";

  $("ordersLogin").hidden = true;

  try {
    const user = await currentUser();

    if (!user) {
      message.hidden = true;
      $("ordersLogin").hidden = false;
      return;
    }

    const data = await fetchOrders(page, "mine");

    currentPage = Number(data.page);
    totalPages = Number(data.pages);

    const myOrders = data.orders;

    if (!myOrders.length) {
      message.textContent =
        "Você ainda não possui pedidos.";

      return;
    }

    list.innerHTML = myOrders
      .map(renderOrder)
      .join("");

    message.hidden = true;

    updatePagination();

  } catch (error) {
    console.error(error);

    message.textContent =
      "Não foi possível carregar os pedidos. Tente novamente.";

  } finally {
    button.disabled = false;
  }
}

mountShell();

$("refreshMyOrders").addEventListener("click", () => {
  loadOrders(currentPage);
});

$("myOrdersPrevious").addEventListener("click", () => {
  if (currentPage > 1) {
    loadOrders(currentPage - 1);
  }
});

$("myOrdersNext").addEventListener("click", () => {
  if (currentPage < totalPages) {
    loadOrders(currentPage + 1);
  }
});

loadOrders(1);

window.addEventListener("pageshow", event => {
  if (event.persisted) {
    loadOrders(currentPage);
  }
});