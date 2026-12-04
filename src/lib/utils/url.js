import { buildSearchUrl } from "$lib/constants/searchEngines";

const COMMON_TLDS = new Set([
  "com",
  "es",
  "org",
  "net",
  "io",
  "dev",
  "app",
  "ai",
  "co",
  "eu",
  "uk",
  "de",
  "fr",
  "it",
  "pt",
  "nl",
  "be",
  "ch",
  "at",
  "se",
  "no",
  "fi",
  "dk",
  "pl",
  "cz",
  "ie",
  "us",
  "ca",
  "mx",
  "ar",
  "cl",
  "pe",
  "br",
  "au",
  "nz",
  "jp",
  "kr",
  "in",
  "cn",
  "edu",
  "gov",
  "mil",
  "info",
  "biz",
  "me",
  "tv",
  "gg",
  "xyz",
  "tech",
  "cloud",
  "site",
  "online",
  "store",
  "blog",
  "news",
  "cat",
  "gal",
  "eus",
  "so",
  "to",
  "ly",
  "fm",
  "wiki",
  "page",
  "design",
  "studio",
  "agency",
  "pro",
]);

const CODE_OR_FILE_EXTENSIONS = new Set([
  "js",
  "mjs",
  "cjs",
  "ts",
  "mts",
  "jsx",
  "tsx",
  "css",
  "scss",
  "html",
  "htm",
  "svelte",
  "vue",
  "json",
  "xml",
  "yml",
  "yaml",
  "md",
  "txt",
  "pdf",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "svg",
  "gif",
  "py",
  "rb",
  "php",
  "java",
  "rs",
  "go",
  "cpp",
  "sql",
  "env",
  "lock",
  "zip",
  "tar",
  "gz",
  "exe",
  "dmg",
]);

/**
 * Valida y normaliza una URL HTTP(S) introducida por el usuario.
 * Rechaza protocolos peligrosos (javascript:, data:, file:, etc.) y URLs malformadas.
 * @param {string} rawUrl
 * @returns {string | null}
 */
export function sanitizeHttpUrl(rawUrl) {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  // Rechaza esquemas explícitos no HTTP(S) (p. ej. javascript:, data:, mailto:, chrome:)
  if (
    /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed) &&
    !/^https?:\/\//i.test(trimmed)
  ) {
    return null;
  }

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (
      !parsed.hostname ||
      (!parsed.hostname.includes(".") && parsed.hostname !== "localhost")
    ) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Comprueba si una cadena ya es una URL http:// o https:// válida y segura.
 * @param {unknown} url
 * @returns {boolean}
 */
export function isSafeHttpUrl(url) {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed) || /\s/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

/**
 * Determina si una consulta de la barra de búsqueda debe navegarse como URL directa
 * o buscarse en el motor configurado.
 * Evita falsos positivos como "node.js", "1.5", "v2.0" o "index.html".
 * @param {string} rawQuery
 * @param {string} engineId
 * @returns {string}
 */
export function resolveSearchOrUrl(rawQuery, engineId) {
  const q = (rawQuery || "").trim();
  if (!q) return "";

  if (!/\s/.test(q)) {
    // 1. URL explícita con protocolo http(s)://
    if (/^https?:\/\//i.test(q)) {
      try {
        const parsed = new URL(q);
        if (parsed.hostname) return parsed.href;
      } catch {
        // Cae al buscador si está malformada
      }
    }

    // 2. localhost con o sin puerto/ruta
    if (/^localhost(?::\d{1,5})?(?:[/?#].*)?$/i.test(q)) {
      try {
        return new URL(`http://${q}`).href;
      } catch {
        // Cae al buscador
      }
    }

    // 3. Dominio sin protocolo (ej. github.com, example.es:8080/ruta?x=1#top)
    const domainMatch = q.match(
      /^([a-zA-Z0-9-]+\.)+([a-zA-Z]{2,24})(:\d{1,5})?([/?#].*)?$/,
    );
    if (domainMatch) {
      const tld = domainMatch[2].toLowerCase();
      const hasExplicitPathOrPort = Boolean(domainMatch[3] || domainMatch[4]);
      const isKnownTld = COMMON_TLDS.has(tld);
      const isCodeExtension = CODE_OR_FILE_EXTENSIONS.has(tld);

      if (
        (isKnownTld && !isCodeExtension) ||
        (hasExplicitPathOrPort && !isCodeExtension)
      ) {
        try {
          return new URL(`https://${q}`).href;
        } catch {
          // Cae al buscador
        }
      }
    }
  }

  return buildSearchUrl(engineId, q);
}

/**
 * Genera un identificador único con fallback seguro fuera de contextos crypto.randomUUID.
 * @returns {string}
 */
export function generateId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
