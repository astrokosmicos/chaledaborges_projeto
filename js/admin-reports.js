import { fetchReports, reportExportURL } from "./auth.js";
import { $, money, escapeHTML } from "./utils.js";

const STATUS_LABELS = {
  received: "Recebidos",
  preparing: "Em preparação",
  ready: "Prontos",
  completed: "Concluídos",
  cancelled: "Cancelados"
};

function today() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

function setPeriod(month = false) {
  const date = today();

  $("reportFrom").value = month
    ? date.slice(0, 7) + "-01"
    : date;

  $("reportTo").value = date;
}

function showError(message) {
  $("reportError").textContent = message;
  $("reportError").hidden = !message;
}

function getPeriod() {
  const from = $("reportFrom").value;
  const to = $("reportTo").value;

  if (!from || !to || from > to) {
    throw new Error("Selecione um período válido.");
  }

  return { from, to };
}

export async function renderReports() {
  showError("");

  $("loadReport").disabled = true;
  $("exportReport").disabled = true;

  $("reportRevenue").textContent = "—";
  $("reportCompleted").textContent = "—";
  $("reportAverage").textContent = "—";
  $("reportTotal").textContent = "—";
  $("reportStatus").textContent = "";
  $("reportProducts").textContent = "";

  try {
    const { from, to } = getPeriod();

    const data = await fetchReports(from, to);

    const summary = data.summary;

    $("reportRevenue").textContent =
      money(Number(summary.revenue_cents) / 100);

    $("reportCompleted").textContent =
      summary.total_orders;

    $("reportAverage").textContent =
      money(Number(summary.average_cents) / 100);

    $("reportTotal").textContent =
      data.by_status.reduce(
        (total, item) => total + Number(item.total),
        0
      );

    $("reportStatus").innerHTML = data.by_status.length
      ? data.by_status.map(item => `
          <div class="report-row">
            <span>
              ${escapeHTML(STATUS_LABELS[item.status] || item.status)}
            </span>
            <strong>${Number(item.total)}</strong>
          </div>
        `).join("")
      : `<p>Nenhum pedido neste período.</p>`;

    $("reportProducts").innerHTML = data.top_products.length
      ? data.top_products.map(item => `
          <div class="report-row">
            <span>${escapeHTML(item.product_name)}</span>
            <strong>
              ${Number(item.quantity)} un. ·
              ${money(Number(item.revenue_cents) / 100)}
            </strong>
          </div>
        `).join("")
      : `<p>Nenhuma venda concluída neste período.</p>`;

    $("exportReport").disabled = false;

  } catch (error) {
    showError(error.message);

  } finally {
    $("loadReport").disabled = false;
  }
}

export function initReports() {
  setPeriod(true);

  $("loadReport").addEventListener("click", renderReports);

  $("reportToday").addEventListener("click", () => {
    setPeriod();
    renderReports();
  });

  $("reportMonth").addEventListener("click", () => {
    setPeriod(true);
    renderReports();
  });

  $("exportReport").addEventListener("click", () => {
    try {
      const { from, to } = getPeriod();

      window.location.href = reportExportURL(from, to);

    } catch (error) {
      showError(error.message);
    }
  });
}