import { PAYMENT_METHODS } from "./config.js";

import {
  getState,
  getSavedBairro,
  saveBairro,
  syncProducts,
  syncBusiness,
  syncAreas
} from "./storage.js";

import {
  getCartRows,
  cartSubtotal,
  clearCart,
  closeCart,
  renderCart
} from "./cart.js";

import {
  findBairro,
  bairroOptionsHTML
} from "./delivery.js";

import { currentUser, createOrder } from "./auth.js";

import {
  isOpenNow,
  nextOpeningText
} from "./business.js";

import {
  $,
  money,
  escapeHTML,
  digits,
  maskPhone,
  bindPhoneMask,
  toast
} from "./utils.js";

// Categorias que exigem confirmação de maioridade
const alcoholCategories = new Set([
  "Cervejas",
  "Vinhos Finos",
  "Vinhos Regionais",
  "Espumantes",
  "Espumantes Regionais"
]);

function containsAlcohol(rows) {
  return rows.some(row =>
    alcoholCategories.has(row.cat)
  );
}

let displayedRows = "";
let displayedFee = null;

function showError(message) {
  const el = $("checkoutError");

  el.textContent = message || "";
  el.hidden = !message;
}

function isPickup() {
  return $("checkoutFulfillment").value === "pickup";
}

function cartSnapshot() {
  return JSON.stringify(
    getCartRows().map(item => ({
      id: item.id,
      price: item.price,
      qty: item.qty,
      cat: item.cat
    }))
  );
}

// Atualiza os valores do pedido
function updateTotals() {
  const subtotal = cartSubtotal();
  const pickup = isPickup();

  const bairro = pickup
    ? null
    : findBairro($("checkoutBairro").value);

  const fee = pickup ? 0 : bairro?.fee ?? null;

  $("checkoutSubtotal").textContent = money(subtotal);

  $("checkoutFeeLabel").textContent =
    pickup ? "Retirada" : "Entrega";

  $("checkoutFee").textContent =
    fee === null
      ? "Escolha o bairro"
      : fee === 0
        ? "Grátis"
        : money(fee);

  $("checkoutEta").textContent = bairro
    ? `(${bairro.min}–${bairro.max} min)`
    : "";

  $("checkoutTotal").textContent =
    money(subtotal + (fee || 0));

  displayedFee = fee;
}

// Alterna entre entrega e retirada
function updateFulfillment() {
  const pickup = isPickup();

  $("bairroWrap").hidden = pickup;
  $("streetWrap").hidden = pickup;
  $("complementWrap").hidden = pickup;

  $("bairroWrap").style.display = pickup ? "none" : "";
  $("streetWrap").style.display = pickup ? "none" : "";
  $("complementWrap").style.display = pickup ? "none" : "";

  $("checkoutBairro").required = !pickup;
  $("checkoutStreet").required = !pickup;

  $("checkoutBairro").disabled = pickup;
  $("checkoutStreet").disabled = pickup;
  $("checkoutComplement").disabled = pickup;

  $("pickupNotice").hidden = !pickup;

  showError("");
  updateTotals();
}

// Abre a finalização do pedido
async function openCheckout() {
  try {
    await Promise.all([
      syncProducts(),
      syncBusiness(),
      syncAreas()
    ]);

    renderCart();

    const rows = getCartRows();

    if (!rows.length) {
      return toast("Seu carrinho está vazio.");
    }

    $("checkoutSummary").innerHTML = rows.map(r => `
      <div class="summary-line">
        <span>${r.qty}× ${escapeHTML(r.name)}</span>
        <b>${money(r.price * r.qty)}</b>
      </div>
    `).join("");

    displayedRows = cartSnapshot();

    // Exibe a declaração apenas quando necessária
    $("checkoutAgeNotice").hidden = !containsAlcohol(rows);
    $("checkoutAgeDeclared").checked = false;

    const user = await currentUser();

    if (user) {
      if (!$("checkoutName").value) {
        $("checkoutName").value = user.name;
      }

      if (!$("checkoutPhone").value) {
        $("checkoutPhone").value =
          maskPhone(user.phone || "");
      }
    }

    const savedBairro = getSavedBairro();

    $("checkoutBairro").innerHTML = bairroOptionsHTML(
      findBairro(savedBairro) ? savedBairro : ""
    );

    $("checkoutFulfillment").value = "delivery";

    $("paymentMethod").innerHTML = PAYMENT_METHODS
      .map(m => `<option>${escapeHTML(m)}</option>`)
      .join("");

    $("changeWrap").hidden =
      $("paymentMethod").value !== "Dinheiro";

    const notice = $("closedNotice");

    notice.hidden = isOpenNow();

    if (!notice.hidden) {
      notice.textContent =
        `Estamos fechados no momento. Você pode enviar o pedido e ele será atendido quando abrirmos (${nextOpeningText()}).`;
    }

    $("checkoutForm").hidden = false;
    $("checkoutDone").hidden = true;

    updateFulfillment();

    closeCart();

    $("checkoutModal").hidden = false;

  } catch (error) {
    console.error(error);

    toast(
      "Não foi possível atualizar as informações do pedido."
    );
  }
}

function closeCheckout() {
  $("checkoutModal").hidden = true;
}

// Monta a mensagem para o WhatsApp
function buildWhatsAppText(order) {
  const lines = [
    `*Novo pedido #${order.id}* — ${getState().business.name}`,
    "",

    ...order.items.map(i =>
      `${i.qty}× ${i.name} — ${money(i.price * i.qty)}`
    ),

    "",
    `Subtotal: ${money(order.subtotal)}`,

    order.fulfillment === "pickup"
      ? "Retirada no estabelecimento"
      : `Entrega (${order.bairro}): ${money(order.fee)}`,

    `*Total: ${money(order.total)}*`,
    "",

    `Cliente: ${order.customer.name} — ${order.customer.phone}`,

    order.fulfillment === "pickup"
      ? "Recebimento: retirada no local"
      : `Endereço: ${order.address}`,

    `Pagamento: ${order.payment}${order.change
      ? ` (troco para ${money(order.change)})`
      : ""}`
  ];

  if (order.notes) {
    lines.push(`Obs.: ${order.notes}`);
  }

  if (order.containsAlcohol) {
    lines.push("");
    lines.push("*ATENÇÃO: Pedido contém bebidas alcoólicas.*");
    lines.push(
      "Obrigatória a conferência de documento oficial com foto no recebimento."
    );
  }

  return lines.join("\n");
}

export function whatsappLink(number, text) {
  let n = digits(number);

  if (n.length === 10 || n.length === 11) {
    n = `55${n}`;
  }

  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

// Evita o envio repetido pelo botão
async function placeOrder(e) {
  e.preventDefault();

  const button = $("placeOrderBtn");

  if (button.disabled) return;

  button.disabled = true;

  const fields = Array.from(
    $("checkoutForm").querySelectorAll(
      "input, select, textarea"
    )
  ).filter(field => !field.disabled);

  fields.forEach(field => {
    field.disabled = true;
  });

  try {
    showError("");

    await submitOrder();

  } catch (error) {
    console.error(error);

    showError(
      error.message || "Erro ao finalizar pedido."
    );

  } finally {
    fields.forEach(field => {
      field.disabled = false;
    });

    button.disabled = false;
  }
}

// Valida e envia o pedido ao backend
async function submitOrder() {
  const pickup = isPickup();

  const selectedAreaId = pickup
    ? ""
    : $("checkoutBairro").value;

  const previousFee = displayedFee;
  const previousRows = displayedRows;

  try {
    await Promise.all([
      syncProducts(),
      syncBusiness(),
      syncAreas()
    ]);

    renderCart();

  } catch (error) {
    console.error(error);

    return showError(
      "Não foi possível conferir os valores do pedido. Tente novamente."
    );
  }

  const bairro = pickup
    ? null
    : findBairro(selectedAreaId);

  $("checkoutBairro").innerHTML = bairroOptionsHTML(
    bairro ? selectedAreaId : ""
  );

  const rows = getCartRows();

  if (previousRows !== cartSnapshot()) {
    closeCheckout();

    return toast(
      "O cardápio foi atualizado. Confira seu carrinho antes de continuar."
    );
  }

  updateTotals();

  if (!pickup && selectedAreaId && !bairro) {
    return showError(
      "Este bairro não está mais disponível para entrega."
    );
  }

  if (!pickup && bairro && previousFee !== bairro.fee) {
    return showError(
      "A taxa de entrega foi atualizada. Confira o novo total antes de confirmar."
    );
  }

  if (!rows.length) {
    return showError("Seu carrinho está vazio.");
  }

  // Confirmação obrigatória de maioridade
  const hasAlcohol = containsAlcohol(rows);

  const ageDeclared =
    $("checkoutAgeDeclared").checked;

  if (hasAlcohol && !ageDeclared) {
    return showError(
      "Confirme a maioridade e a apresentação obrigatória do documento."
    );
  }

  const name = $("checkoutName").value.trim();
  const phone = $("checkoutPhone").value.trim();
  const street = $("checkoutStreet").value.trim();
  const complement = $("checkoutComplement").value.trim();

  if (!name) {
    return showError("Informe seu nome.");
  }

  if (digits(phone).length < 10) {
    return showError("Informe um telefone com DDD.");
  }

  if (!pickup && !bairro) {
    return showError("Escolha o bairro de entrega.");
  }

  if (!pickup && !street) {
    return showError("Informe a rua e o número.");
  }

  const method = $("paymentMethod").value;

  const apiPayment =
    method === "Pix" ? "pix" : "cash";

  const subtotal = cartSubtotal();

  const fee = pickup ? 0 : bairro.fee;

  const changeText = $("checkoutChange").value.trim();

  const change = method === "Dinheiro" && changeText
    ? Number(changeText.replace(",", "."))
    : 0;

  if (!Number.isFinite(change) || change < 0) {
    return showError("Informe um valor de troco válido.");
  }

  if (change > 0 && change < subtotal + fee) {
    return showError(
      "O valor informado para troco é menor que o total."
    );
  }

  const user = await currentUser();

  if (!user) {
    return showError(
      "Faça login para finalizar seu pedido."
    );
  }

  const order = {
    fulfillment: pickup ? "pickup" : "delivery",

    customer: {
      name,
      phone
    },

    bairro: pickup ? null : bairro.name,

    address: pickup
      ? null
      : [street, complement, bairro.name]
          .filter(Boolean)
          .join(" — "),

    items: rows.map(r => ({
      id: r.id,
      name: r.name,
      price: r.price,
      qty: r.qty
    })),

    subtotal,
    fee,
    total: subtotal + fee,
    payment: method,
    change,
    notes: $("checkoutNotes").value.trim(),

    containsAlcohol: hasAlcohol
  };

  // Dados enviados para a API
  const apiOrder = {
    fulfillment: order.fulfillment,
    customer_name: name,
    customer_phone: phone,
    payment: apiPayment,
    notes: order.notes,

    age_declared: hasAlcohol && ageDeclared,

    items: rows.map(item => ({
      product_id: Number(item.id),
      quantity: Number(item.qty)
    }))
  };

  if (!pickup) {
    apiOrder.area_id = bairro.id;
    apiOrder.address = order.address;
  }

  if (apiPayment === "cash" && change > 0) {
    apiOrder.change_for_cents =
      Math.round(change * 100);
  }

  const result = await createOrder(apiOrder);

  order.id = result.id;

  order.total = result.total_cents / 100;

  if (!pickup) {
    saveBairro(bairro.id);
  }

  clearCart();

  const number = getState().business.whatsapp;

  const receivingText = pickup
    ? "Retirada no estabelecimento."
    : `Entrega estimada em ${bairro.min}–${bairro.max} min.`;

  $("checkoutForm").hidden = true;

  const done = $("checkoutDone");

  done.hidden = false;

  done.innerHTML = `
    <span class="eyebrow">
      pedido #${Number(order.id)}
    </span>

    <h2>Pedido registrado!</h2>

    <p>
      Total de <b>${money(order.total)}</b> ·
      ${receivingText}
    </p>

    ${hasAlcohol
      ? `
        <div class="age-notice">
          <strong>Apresentação obrigatória de documento</strong>

          <p>
            Seu pedido contém bebidas alcoólicas.
            Apresente um documento oficial com foto
            na entrega ou retirada.
          </p>
        </div>
      `
      : ""
    }

    ${number
      ? `
        <p>
          Seu pedido foi registrado.
          Se desejar, entre em contato pelo WhatsApp:
        </p>

        <a class="primary-btn full"
          target="_blank"
          rel="noopener"
          href="${escapeHTML(
            whatsappLink(number, buildWhatsAppText(order))
          )}">
          Enviar pelo WhatsApp
        </a>
      `
      : `
        <p class="mini-note">
          O WhatsApp do estabelecimento
          ainda não foi configurado.
        </p>
      `
    }

    <a class="primary-btn full" href="pedidos.html">
      Acompanhar meu pedido
    </a>

    <button class="ghost-btn full"
      type="button"
      data-close="checkoutModal">
      Fechar
    </button>
  `;
}

// Inicializa os eventos do checkout
export function initCheckout() {
  $("checkoutBtn").addEventListener(
    "click",
    openCheckout
  );

  $("checkoutForm").addEventListener(
    "submit",
    placeOrder
  );

  $("checkoutFulfillment").addEventListener(
    "change",
    updateFulfillment
  );

  $("checkoutBairro").addEventListener(
    "change",
    updateTotals
  );

  $("paymentMethod").addEventListener("change", () => {
    $("changeWrap").hidden =
      $("paymentMethod").value !== "Dinheiro";
  });

  $("checkoutAgeDeclared").addEventListener(
    "change",
    () => showError("")
  );

  bindPhoneMask($("checkoutPhone"));

  $("checkoutModal").addEventListener("click", e => {
    if (
      e.target === $("checkoutModal") ||
      e.target.closest('[data-close="checkoutModal"]')
    ) {
      closeCheckout();
    }
  });
}