import { beforeEach, describe, expect, it } from "vitest";
import { get } from "svelte/store";
import {
  linksStore,
  normalizeLinks,
  getFaviconUrl,
  FALLBACK_FAVICON,
  MAX_LINKS,
} from "$lib/stores/linksStore";

describe("linksStore", () => {
  beforeEach(() => {
    linksStore.reset();
  });

  it("filtra URLs con protocolo javascript: al normalizar datos externos", () => {
    const clean = normalizeLinks([
      { id: "1", title: "Malicioso", url: "javascript:alert(1)" },
      { id: "2", title: "Seguro", url: "https://svelte.dev" },
    ]);

    expect(clean).toHaveLength(1);
    expect(clean[0].url).toBe("https://svelte.dev");
  });

  it("addLink rechaza URLs inválidas sin lanzar excepción", () => {
    const res = linksStore.addLink("   ", "url invalida con espacios");
    expect(res.ok).toBe(false);
    expect(res.error).toBeTruthy();
  });

  it("addLink y updateLink añaden y actualizan enlaces válidos correctamente", () => {
    const addRes = linksStore.addLink("Svelte", "svelte.dev");
    expect(addRes.ok).toBe(true);

    const added = get(linksStore).find((l) => l.title === "Svelte");
    expect(added?.url).toBe("https://svelte.dev/");

    const updRes = linksStore.updateLink(
      added.id,
      "SvelteKit",
      "kit.svelte.dev",
    );
    expect(updRes.ok).toBe(true);
    const updated = get(linksStore).find((l) => l.id === added.id);
    expect(updated?.title).toBe("SvelteKit");
    expect(updated?.url).toBe("https://kit.svelte.dev/");
  });

  it("importLinks evita duplicados y respeta el límite MAX_LINKS", () => {
    const many = Array.from({ length: MAX_LINKS + 20 }, (_, i) => ({
      title: `Site ${i}`,
      url: `https://site-${i}.example.com`,
    }));

    const result = linksStore.importLinks(many, { replace: true });
    expect(result.addedCount).toBe(MAX_LINKS);
    expect(result.truncatedCount).toBe(20);
    expect(get(linksStore)).toHaveLength(MAX_LINKS);
  });

  it("getFaviconUrl devuelve SVG local de respaldo si la URL no es válida", () => {
    expect(getFaviconUrl("javascript:alert(1)")).toBe(FALLBACK_FAVICON);
    expect(getFaviconUrl("not-a-url")).toBe(FALLBACK_FAVICON);
    expect(getFaviconUrl("https://github.com")).toContain("domain=github.com");
  });
});
