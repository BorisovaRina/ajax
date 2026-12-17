const BASE_URL = "https://dummyjson.com/recipes";
const cache = new Map();

export async function fetchRecipesPage({
  query = "",
  page = 1,
  limit = 6,
  signal,
} = {}) {
  const skip = (page - 1) * limit;
  const cacheKey = `${query}|${page}|${limit}`;

  if (cache.has(cacheKey)) {
    return { ...cache.get(cacheKey), fromCache: true };
  }

  const endpoint = query
    ? `${BASE_URL}/search?q=${encodeURIComponent(query)}&limit=${limit}&skip=${skip}`
    : `${BASE_URL}?limit=${limit}&skip=${skip}`;

  const response = await fetch(endpoint, { signal });

  if (!response.ok) {
    throw new Error(`Ошибка сервера: HTTP ${response.status}`);
  }

  const data = await response.json();
  const result = {
    items: data.recipes || [],
    total: data.total || 0,
  };

  cache.set(cacheKey, result);
  return { ...result, fromCache: false };
}