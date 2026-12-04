import { describe, expect, it } from "vitest";
import {
  sanitizeHttpUrl,
  isSafeHttpUrl,
  resolveSearchOrUrl,
} from "$lib/utils/url";

describe("sanitizeHttpUrl", () => {
  it("normaliza dominios sin protocolo añadiendo https://", () => {
    expect(sanitizeHttpUrl("github.com")).toBe("https://github.com/");
    expect(sanitizeHttpUrl("  youtube.com/watch?v=1  ")).toBe(
      "https://youtube.com/watch?v=1",
    );
  });

  it("acepta URLs http y https válidas con puertos, query y hash", () => {
    expect(sanitizeHttpUrl("https://ejemplo.es:8080/api?a=1#top")).toBe(
      "https://ejemplo.es:8080/api?a=1#top",
    );
    expect(sanitizeHttpUrl("http://localhost:5173/test")).toBe(
      "http://localhost:5173/test",
    );
  });

  it("rechaza protocolos peligrosos y cadenas con espacios o malformadas", () => {
    expect(sanitizeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeHttpUrl("JAVASCRIPT:void(0)")).toBeNull();
    expect(
      sanitizeHttpUrl("data:text/html,<script>alert(1)</script>"),
    ).toBeNull();
    expect(sanitizeHttpUrl("file:///etc/passwd")).toBeNull();
    expect(sanitizeHttpUrl("hola mundo")).toBeNull();
    expect(sanitizeHttpUrl("solo-palabra")).toBeNull();
    expect(sanitizeHttpUrl("")).toBeNull();
  });
});

describe("isSafeHttpUrl", () => {
  it("solo acepta esquemas http y https explícitos y válidos", () => {
    expect(isSafeHttpUrl("https://start.moisesvalero.es")).toBe(true);
    expect(isSafeHttpUrl("http://localhost:3000")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("github.com")).toBe(false);
    expect(isSafeHttpUrl(null)).toBe(false);
  });
});

describe("resolveSearchOrUrl", () => {
  it("navega directamente para URLs explícitas, localhost y dominios conocidos", () => {
    expect(resolveSearchOrUrl("https://google.com?q=test", "google")).toBe(
      "https://google.com/?q=test",
    );
    expect(resolveSearchOrUrl("localhost:5173", "google")).toBe(
      "http://localhost:5173/",
    );
    expect(
      resolveSearchOrUrl("github.com/moisesvalero/novatab", "google"),
    ).toBe("https://github.com/moisesvalero/novatab");
    expect(resolveSearchOrUrl("example.es:8080/api#v1", "google")).toBe(
      "https://example.es:8080/api#v1",
    );
  });

  it("envía al buscador consultas que antes daban falsos positivos de URL", () => {
    expect(resolveSearchOrUrl("node.js", "google")).toBe(
      "https://www.google.com/search?q=node.js",
    );
    expect(resolveSearchOrUrl("1.5", "google")).toBe(
      "https://www.google.com/search?q=1.5",
    );
    expect(resolveSearchOrUrl("v2.0", "google")).toBe(
      "https://www.google.com/search?q=v2.0",
    );
    expect(resolveSearchOrUrl("index.html", "duckduckgo")).toBe(
      "https://duckduckgo.com/?q=index.html",
    );
    expect(resolveSearchOrUrl("App.svelte", "brave")).toBe(
      "https://search.brave.com/search?q=App.svelte",
    );
  });
});
