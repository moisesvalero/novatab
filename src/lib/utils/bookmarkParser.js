import { isSafeHttpUrl } from "$lib/utils/url";

/**
 * Parsea un archivo HTML de marcadores exportado desde navegadores
 * (Chrome, Firefox, Brave, Safari, Edge) en formato estándar Netscape Bookmark.
 *
 * @param {string} htmlContent - Contenido HTML del archivo de marcadores
 * @returns {{ bookmarks: Array<{ title: string, url: string }>, totalParsed: number }}
 */
export function parseBookmarksHtml(htmlContent) {
  if (!htmlContent || typeof htmlContent !== "string") {
    return { bookmarks: [], totalParsed: 0 };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, "text/html");
  const anchors = doc.querySelectorAll("a[href]");

  const bookmarks = [];
  const seenUrls = new Set();

  for (const a of anchors) {
    const url = (a.getAttribute("href") || "").trim();

    if (!isSafeHttpUrl(url)) {
      continue;
    }

    let title = (a.textContent || "").trim();
    if (!title) {
      try {
        title = new URL(url).hostname;
      } catch {
        title = url;
      }
    }

    const normalized = url.toLowerCase().replace(/\/$/, "");
    if (!seenUrls.has(normalized)) {
      seenUrls.add(normalized);
      bookmarks.push({
        title: title.slice(0, 120),
        url,
      });
    }
  }

  return {
    bookmarks,
    totalParsed: bookmarks.length,
  };
}
