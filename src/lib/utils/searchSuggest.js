/**
 * Obtiene sugerencias de búsqueda en tiempo real usando el endpoint propio /api/suggest
 * (evitando errores CORS) con fallback directo a Wikipedia en español.
 *
 * @param {string} query
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<string[]>}
 */
export async function getSearchSuggestions(query, { signal } = {}) {
  const trimmed = typeof query === "string" ? query.trim() : "";
  if (trimmed.length < 2) return [];

  const q = encodeURIComponent(trimmed);

  // 1. Proxy propio en SvelteKit (DuckDuckGo -> es.wikipedia.org, sin CORS)
  try {
    const res = await fetch(`/api/suggest?q=${q}`, { signal });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.suggestions)) {
        return data.suggestions.slice(0, 6);
      }
    }
  } catch (err) {
    if (err?.name === "AbortError") return [];
  }

  // 2. Fallback cliente directo a Wikipedia en español (soporta CORS con origin=*)
  try {
    const res = await fetch(
      `https://es.wikipedia.org/w/api.php?action=opensearch&search=${q}&limit=6&namespace=0&format=json&origin=*`,
      { signal },
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && Array.isArray(data[1])) {
        return data[1].slice(0, 6);
      }
    }
  } catch (err) {
    if (err?.name === "AbortError") return [];
  }

  return [];
}
