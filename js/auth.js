import { API_BASE_URL } from "./config.js";

const API_URL = API_BASE_URL;

let csrfToken = null;

async function getCsrfToken() {
  const response = await fetch(`${API_URL}/session`, {
    credentials: "same-origin",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao iniciar sessão.");
  }

  csrfToken = data.csrf;
  return csrfToken;
}

// Cadastro de clientes
export async function registerUser({ name, email, phone, password }) {
  name = name.trim();
  email = email.trim().toLowerCase();

  if (name.length < 2) {
    throw new Error("Digite seu nome.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Digite um e-mail válido.");
  }

  if (password.length < 12) {
    throw new Error("A senha precisa ter pelo menos 12 caracteres.");
  }

  if (password.length > 256) {
    throw new Error("A senha deve ter no máximo 256 caracteres.");
  }

  await getCsrfToken();

  const response = await fetch(`${API_URL}/register`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
    body: JSON.stringify({
      name,
      email,
      phone: phone || "",
      password,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Não foi possível criar a conta.");
  }

  csrfToken = data.csrf || csrfToken;

  return data.user;
}

// Login
export async function loginUser(email, password) {
  await getCsrfToken();

  const response = await fetch(`${API_URL}/login`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Não foi possível entrar.");
  }

  csrfToken = data.csrf || csrfToken;

  return data.user;
}

// Consulta o usuário autenticado
export async function currentUser() {
  const response = await fetch(`${API_URL}/session`, {
    credentials: "same-origin",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao verificar sessão.");
  }

  csrfToken = data.csrf || csrfToken;

  return data.user || null;
}

// Logout
export async function logoutUser() {
  await getCsrfToken();

  const response = await fetch(`${API_URL}/logout`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Não foi possível sair da conta.");
  }

  csrfToken = data.csrf || null;

  return true;
}

// Registra um novo pedido
export async function createOrder(order) {
  await getCsrfToken();

  const response = await fetch(`${API_URL}/orders`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
    body: JSON.stringify(order),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Não foi possível registrar o pedido.");
  }

  return data;
}

// Consulta os pedidos com paginação
export async function fetchOrders(page = 1, scope = "mine") {
  const params = new URLSearchParams({
    page: String(page),
    scope
  });

  return settingsRequest(`/orders?${params}`);
}

// Atualiza o status e registra a conferência de maioridade
export async function updateOrderStatus(
  id,
  status,
  ageVerified = false
) {
  await getCsrfToken();

  const response = await fetch(
    `${API_URL}/orders/${id}/status`,
    {
      method: "PATCH",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
      },
      body: JSON.stringify({
        status,
        age_verified: ageVerified
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao atualizar status.");
  }

  return data;
}

// Consulta os produtos na área administrativa
export async function fetchProducts() {
  const response = await fetch(`${API_URL}/products/manage`, {
    credentials: "same-origin",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao consultar produtos.");
  }

  return data.products;
}

// Cadastra um produto
export async function createProduct(product) {
  await getCsrfToken();

  const response = await fetch(`${API_URL}/products`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
    body: JSON.stringify(product),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao cadastrar produto.");
  }

  return data;
}

// Atualiza um produto
export async function updateProduct(id, product) {
  await getCsrfToken();

  const response = await fetch(`${API_URL}/products/${id}`, {
    method: "PATCH",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
    body: JSON.stringify(product),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao atualizar produto.");
  }

  return data;
}

// Consulta os produtos disponíveis no cardápio
export async function fetchPublicProducts() {
  const response = await fetch(`${API_URL}/products`, {
    credentials: "same-origin",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao carregar cardápio.");
  }

  return data.products;
}

// Função auxiliar para requisições
async function settingsRequest(
  path,
  method = "GET",
  body = null
) {
  const headers = {
    Accept: "application/json"
  };

  if (method !== "GET") {
    headers["Content-Type"] = "application/json";
    headers["X-CSRF-Token"] = await getCsrfToken();
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers,
    ...(body !== null
      ? { body: JSON.stringify(body) }
      : {})
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Não foi possível concluir a operação."
    );
  }

  return data;
}

// Consulta as configurações do estabelecimento
export async function fetchBusiness() {
  const data = await settingsRequest("/settings");

  return data.business;
}

// Atualiza as configurações do estabelecimento
export async function updateBusiness(business) {
  return settingsRequest(
    "/settings",
    "PATCH",
    { business }
  );
}

// Consulta os bairros disponíveis
export async function fetchPublicAreas() {
  const data = await settingsRequest("/areas");

  return data.areas;
}

// Consulta os bairros na área administrativa
export async function fetchAdminAreas() {
  const data = await settingsRequest("/areas/manage");

  return data.areas;
}

// Cadastra um bairro
export async function createArea(area) {
  return settingsRequest(
    "/areas",
    "POST",
    area
  );
}

// Atualiza um bairro
export async function updateArea(id, area) {
  return settingsRequest(
    `/areas/${encodeURIComponent(id)}`,
    "PATCH",
    area
  );
}

// Consulta os relatórios financeiros
export async function fetchReports(from, to) {
  const params = new URLSearchParams({
    from,
    to
  });

  return settingsRequest(`/admin/reports?${params}`);
}

// Gera o endereço para exportação do relatório
export function reportExportURL(from, to) {
  const params = new URLSearchParams({
    from,
    to
  });

  return `${API_URL}/admin/reports/export?${params}`;
}

// Confirma o pagamento de um pedido
export async function confirmOrderPayment(id) {
  return settingsRequest(
    `/orders/${encodeURIComponent(id)}/payment`,
    "PATCH",
    {}
  );
}