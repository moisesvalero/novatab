import { writable } from "svelte/store";
import { sanitizeHttpUrl, isSafeHttpUrl, generateId } from "$lib/utils/url";
import {
  readStorageJson,
  writeStorage,
  removeStorage,
} from "$lib/utils/storage";

const STORAGE_NAME = "novatab_links";
export const MAX_LINKS = 200;

export const FALLBACK_FAVICON =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  );

export function getDefaultLinks() {
  return [
    { id: "1", title: "Google", url: "https://www.google.com" },
    { id: "2", title: "YouTube", url: "https://www.youtube.com" },
    { id: "3", title: "GitHub", url: "https://github.com" },
    { id: "4", title: "ChatGPT", url: "https://chatgpt.com" },
    { id: "5", title: "Reddit", url: "https://www.reddit.com" },
    { id: "6", title: "Twitter", url: "https://x.com" },
    { id: "7", title: "Netflix", url: "https://www.netflix.com" },
    { id: "8", title: "Amazon", url: "https://www.amazon.es" },
  ];
}

/**
 * Valida y limpia una lista de accesos directos (localStorage, JSON o Firestore),
 * descartando URLs inválidas o esquemas peligrosos como javascript:.
 * @param {unknown} raw
 */
export function normalizeLinks(raw) {
  if (!Array.isArray(raw)) return getDefaultLinks();

  const valid = [];
  const seenIds = new Set();

  for (const item of raw) {
    if (valid.length >= MAX_LINKS) break;
    if (!item || typeof item !== "object") continue;

    const safeUrl = isSafeHttpUrl(item.url)
      ? item.url.trim()
      : sanitizeHttpUrl(item.url);
    if (!safeUrl) continue;

    let id =
      typeof item.id === "string" && item.id.trim()
        ? item.id.trim()
        : generateId();
    if (seenIds.has(id)) {
      id = generateId();
    }
    seenIds.add(id);

    let title = typeof item.title === "string" ? item.title.trim() : "";
    if (!title) {
      try {
        title = new URL(safeUrl).hostname;
      } catch {
        title = safeUrl;
      }
    }

    valid.push({
      id,
      title: title.slice(0, 120),
      url: safeUrl,
    });
  }

  return valid;
}

function createLinksStore() {
  const saved = readStorageJson(STORAGE_NAME, null);
  const initial = Array.isArray(saved)
    ? normalizeLinks(saved)
    : getDefaultLinks();

  const { subscribe, set, update } = writable(initial);

  return {
    subscribe,
    addLink: (title, url) => {
      const safeUrl = sanitizeHttpUrl(url);
      if (!safeUrl) {
        return {
          ok: false,
          error: "Introduce una URL válida (por ejemplo, https://ejemplo.com).",
        };
      }

      let added = false;
      update((links) => {
        if (links.length >= MAX_LINKS) return links;
        const cleanTitle =
          (typeof title === "string" ? title.trim() : "") ||
          new URL(safeUrl).hostname;
        const newLink = {
          id: generateId(),
          title: cleanTitle.slice(0, 120),
          url: safeUrl,
        };
        const updated = [...links, newLink];
        writeStorage(STORAGE_NAME, updated);
        added = true;
        return updated;
      });

      if (!added) {
        return {
          ok: false,
          error: `Has alcanzado el límite máximo de ${MAX_LINKS} accesos directos.`,
        };
      }
      return { ok: true };
    },
    updateLink: (id, title, url) => {
      const safeUrl = sanitizeHttpUrl(url);
      if (!safeUrl) {
        return {
          ok: false,
          error: "Introduce una URL válida (por ejemplo, https://ejemplo.com).",
        };
      }

      const cleanTitle =
        (typeof title === "string" ? title.trim() : "") ||
        new URL(safeUrl).hostname;

      update((links) => {
        const updated = links.map((link) =>
          link.id === id
            ? {
                ...link,
                title: cleanTitle.slice(0, 120),
                url: safeUrl,
              }
            : link,
        );
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });

      return { ok: true };
    },
    removeLink: (id) => {
      update((links) => {
        const updated = links.filter((link) => link.id !== id);
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
    },
    reorderLinks: (sourceId, targetId) => {
      update((links) => {
        const fromIndex = links.findIndex((link) => link.id === sourceId);
        if (fromIndex === -1) return links;

        const toIndex =
          targetId === "__end__"
            ? links.length - 1
            : links.findIndex((link) => link.id === targetId);

        if (toIndex === -1 || fromIndex === toIndex) {
          return links;
        }

        const updated = [...links];
        const [movedItem] = updated.splice(fromIndex, 1);
        updated.splice(toIndex, 0, movedItem);
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
    },
    importLinks: (bookmarks, { replace = false } = {}) => {
      const result = {
        addedCount: 0,
        totalParsed: Array.isArray(bookmarks) ? bookmarks.length : 0,
        duplicatesSkipped: 0,
        truncatedCount: 0,
      };
      if (!Array.isArray(bookmarks)) return result;

      update((currentLinks) => {
        const baseLinks = replace ? [] : [...currentLinks];
        const existingUrls = new Set(
          baseLinks.map((l) => l.url.toLowerCase().replace(/\/$/, "")),
        );

        const newItems = [];

        for (const bm of bookmarks) {
          const safeUrl = isSafeHttpUrl(bm?.url)
            ? bm.url.trim()
            : sanitizeHttpUrl(bm?.url);
          if (!safeUrl) continue;

          const norm = safeUrl.toLowerCase().replace(/\/$/, "");
          if (existingUrls.has(norm)) {
            result.duplicatesSkipped++;
            continue;
          }

          if (baseLinks.length + newItems.length >= MAX_LINKS) {
            result.truncatedCount++;
            continue;
          }

          existingUrls.add(norm);
          newItems.push({
            id: generateId(),
            title: (
              (typeof bm?.title === "string" && bm.title.trim()) ||
              new URL(safeUrl).hostname
            ).slice(0, 120),
            url: safeUrl,
          });
          result.addedCount++;
        }

        const updated = [...baseLinks, ...newItems];
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
      return result;
    },
    set: (val) => {
      const normalized = normalizeLinks(val);
      writeStorage(STORAGE_NAME, normalized);
      set(normalized);
    },
    reset: () => {
      removeStorage(STORAGE_NAME);
      set(getDefaultLinks());
    },
  };
}

export const linksStore = createLinksStore();

/**
 * Devuelve la URL del favicon de Google para un dominio seguro o un SVG local de respaldo.
 * @param {string} siteUrl
 */
export function getFaviconUrl(siteUrl) {
  try {
    const parsed = new URL(siteUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return FALLBACK_FAVICON;
    }
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=128`;
  } catch {
    return FALLBACK_FAVICON;
  }
}
