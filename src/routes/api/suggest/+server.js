import { json } from "@sveltejs/kit";

const MAX_QUERY_LENGTH = 120;
const MAX_SUGGESTIONS = 6;
const UPSTREAM_TIMEOUT_MS = 3000;

/** @type {import("./$types").RequestHandler} */
export async function GET({ url, fetch }) {
  const rawQuery = url.searchParams.get("q") || "";
  const query = rawQuery.trim().slice(0, MAX_QUERY_LENGTH);

  if (query.length < 2) {
    return json(
      { suggestions: [] },
      { headers: { "Cache-Control": "public, max-age=300" } },
    );
  }

  const encoded = encodeURIComponent(query);

  // 1. DuckDuckGo Autocomplete server-side (sin bloqueos CORS en cliente)
  try {
    const ddgRes = await fetch(
      `https://duckduckgo.com/ac/?q=${encoded}&type=list`,
      {
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        headers: {
          Accept: "application/json",
          "Accept-Language": "es-ES,es;q=0.9",
        },
      },
    );
    if (ddgRes.ok) {
      const data = await ddgRes.json();
      if (Array.isArray(data) && Array.isArray(data[1])) {
        const suggestions = data[1]
          .filter((item) => typeof item === "string" && item.trim())
          .slice(0, MAX_SUGGESTIONS);
        return json(
          { suggestions },
          {
            headers: {
              "Cache-Control": "public, max-age=300, s-maxage=300",
            },
          },
        );
      }
    }
  } catch {
    // Fallback a Wikipedia en español
  }

  // 2. Fallback a Wikipedia en español
  try {
    const wikiRes = await fetch(
      `https://es.wikipedia.org/w/api.php?action=opensearch&search=${encoded}&limit=${MAX_SUGGESTIONS}&namespace=0&format=json`,
      {
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        headers: { Accept: "application/json" },
      },
    );
    if (wikiRes.ok) {
      const data = await wikiRes.json();
      if (Array.isArray(data) && Array.isArray(data[1])) {
        const suggestions = data[1]
          .filter((item) => typeof item === "string" && item.trim())
          .slice(0, MAX_SUGGESTIONS);
        return json(
          { suggestions },
          {
            headers: {
              "Cache-Control": "public, max-age=300, s-maxage=300",
            },
          },
        );
      }
    }
  } catch {
    // Sin sugerencias disponibles
  }

  return json(
    { suggestions: [] },
    { headers: { "Cache-Control": "public, max-age=60" } },
  );
}
