const BASE_URL = "https://dummyjson.com";

const categoriesEl = document.getElementById("categories");
const form = document.getElementById("productForm");
const titleInput = document.getElementById("titleInput");
const priceInput = document.getElementById("priceInput");
const submitBtn = document.getElementById("submitBtn");
const statusEl = document.getElementById("status");
const listEl = document.getElementById("list");

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP ошибка: ${response.status}`);
  }

  return response.status === 204 ? null : response.json();
}

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.className = isError ? "status error" : "status";
}

function createProductElement(product) {
  const row = document.createElement("div");
  row.className = "item";

  const info = document.createElement("div");
  info.className = "item-info";

  const titleEl = document.createElement("strong");
  titleEl.textContent = product.title;

  let currentPrice = Number(product.price);
  const priceEl = document.createElement("span");
  priceEl.className = "price";
  priceEl.textContent = `Цена: $${currentPrice}`;

  info.append(titleEl, priceEl);

  const actions = document.createElement("div");
  actions.className = "item-actions";

  // UPDATE (PATCH) цены с оптимистичным обновлением и откатом
  const editBtn = document.createElement("button");
  editBtn.textContent = "Изменить цену";
  editBtn.addEventListener("click", async () => {
    const raw = prompt(`Новая цена для "${product.title}":`, currentPrice);
    if (raw === null) return;

    const nextPrice = Number(raw.trim());
    if (!Number.isFinite(nextPrice) || nextPrice < 0) {
      setStatus("Укажите корректную неотрицательную цену.", true);
      return;
    }

    const prevPrice = currentPrice;
    currentPrice = nextPrice;
    priceEl.textContent = `Цена: $${currentPrice}`;
    editBtn.disabled = true;

    try {
      await apiRequest(`/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ price: nextPrice }),
      });
      setStatus(`Цена товара #${product.id} обновлена`);
    } catch (err) {
      currentPrice = prevPrice;
      priceEl.textContent = `Цена: $${prevPrice}`;
      setStatus(`Не удалось обновить цену: ${err.message}`, true);
    } finally {
      editBtn.disabled = false;
    }
  });

  // DELETE с пессимистичным обновлением
  const delBtn = document.createElement("button");
  delBtn.textContent = "Удалить";
  delBtn.addEventListener("click", async () => {
    delBtn.disabled = true;
    try {
      await apiRequest(`/products/${product.id}`, { method: "DELETE" });
      row.remove();
      setStatus(`Товар #${product.id} удален`);
    } catch (err) {
      delBtn.disabled = false;
      setStatus(`Не удалось удалить товар: ${err.message}`, true);
    }
  });

  actions.append(editBtn, delBtn);
  row.append(info, actions);
  return row;
}

// CREATE (POST) с защитой от двойной отправки
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  const price = Number(priceInput.value);

  if (!title || !Number.isFinite(price) || price < 0) return;

  submitBtn.disabled = true;
  setStatus("Сохранение товара...");

  try {
    const created = await apiRequest("/products/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, price }),
    });

    listEl.prepend(createProductElement(created));
    form.reset();
    setStatus(`Товар "${created.title}" добавлен`);
  } catch (err) {
    setStatus(`Ошибка создания: ${err.message}`, true);
  } finally {
    submitBtn.disabled = false;
  }
});

// Параллельная загрузка независимых блоков
async function init() {
  const [categoriesRes, productsRes] = await Promise.allSettled([
    apiRequest("/products/categories"),
    apiRequest("/products?limit=8"),
  ]);

  if (categoriesRes.status === "fulfilled") {
    const categories = Array.isArray(categoriesRes.value)
      ? categoriesRes.value.map((c) => (typeof c === "string" ? c : c.name))
      : [];
    categoriesEl.textContent = `Категории (${categories.length}): ${categories.join(", ")}`;
  } else {
    categoriesEl.textContent = "Категории временно недоступны";
  }

  if (productsRes.status === "fulfilled") {
    const products = productsRes.value.products || [];
    listEl.replaceChildren();
    const fragment = document.createDocumentFragment();
    products.forEach((product) =>
      fragment.appendChild(createProductElement(product)),
    );
    listEl.appendChild(fragment);
    setStatus(`Загружено товаров: ${products.length}`);
  } else {
    setStatus(`Ошибка загрузки списка: ${productsRes.reason.message}`, true);
  }
}

init();