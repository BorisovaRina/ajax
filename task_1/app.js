const API_URL = "https://dummyjson.com/recipes/search?q=";
const input = document.getElementById("searchInput");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");

let currentController = null;
let debounceTimer = null;

function setStatus(text, isError = false, onRetry = null) {
  statusEl.textContent = text;
  statusEl.className = isError ? "status error" : "status";

  if (onRetry) {
    const btn = document.createElement("button");
    btn.textContent = "Повторить";
    btn.addEventListener("click", onRetry);
    statusEl.appendChild(btn);
  }
}

function renderRecipes(recipes) {
  resultsEl.replaceChildren();

  if (recipes.length === 0) {
    setStatus("Ничего не найдено");
    return;
  }

  setStatus(`Найдено рецептов: ${recipes.length}`);
  const fragment = document.createDocumentFragment();

  for (const item of recipes) {
    const card = document.createElement("div");
    card.className = "card";

    const title = document.createElement("strong");
    title.textContent = item.name;

    const meta = document.createElement("div");
    meta.textContent = `Кухня: ${item.cuisine} | Время подготовки: ${item.prepTimeMinutes} мин.`;

    card.append(title, meta);
    fragment.appendChild(card);
  }

  resultsEl.appendChild(fragment);
}

async function fetchRecipes(query) {
  if (currentController) {
    currentController.abort();
  }

  const controller = new AbortController();
  currentController = controller;
  const timeoutId = setTimeout(() => controller.abort("timeout"), 5000);

  resultsEl.replaceChildren();
  setStatus("Загрузка...");

  try {
    const url = `${API_URL}${encodeURIComponent(query)}`;
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`Ошибка сервера: HTTP ${response.status}`);
    }

    const data = await response.json();
    renderRecipes(data.recipes || []);
  } catch (err) {
    if (err.name === "AbortError") {
      if (controller.signal.reason === "timeout") {
        setStatus("Превышено время ожидания (5 сек).", true, () =>
          fetchRecipes(query),
        );
      }
      return;
    }

    const message = err.message.startsWith("Ошибка сервера")
      ? err.message
      : "Сетевая ошибка. Проверьте подключение.";

    setStatus(message, true, () => fetchRecipes(query));
  } finally {
    clearTimeout(timeoutId);
  }
}

input.addEventListener("input", (e) => {
  const query = e.target.value.trim();
  clearTimeout(debounceTimer);

  if (!query) {
    if (currentController) currentController.abort();
    resultsEl.replaceChildren();
    setStatus("Введите запрос для поиска");
    return;
  }

  debounceTimer = setTimeout(() => fetchRecipes(query), 400);
});
