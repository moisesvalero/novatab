import { describe, expect, it } from "vitest";
import {
  normalizeBackground,
  getBackgroundImageSources,
  CURATED_BACKGROUNDS,
} from "$lib/stores/backgroundStore";

describe("backgroundStore", () => {
  it("preserva changeFrequency='newtab' sin sobreescribirlo a 'daily'", () => {
    const bg = normalizeBackground(
      {
        changeFrequency: "newtab",
        currentIndex: 3,
        blur: 10,
        darkness: 45,
      },
      { applyDailyIndex: true },
    );

    expect(bg.changeFrequency).toBe("newtab");
    expect(bg.currentIndex).toBe(3);
    expect(bg.blur).toBe(10);
    expect(bg.darkness).toBe(45);
  });

  it("rechaza customUrl insegura y acota blur/darkness a sus rangos válidos", () => {
    const bg = normalizeBackground({
      customUrl: "javascript:alert(1)",
      blur: 999,
      darkness: -20,
      solidColor: "red; background: url(evil)",
    });

    expect(bg.customUrl).toBe("");
    expect(bg.blur).toBe(25);
    expect(bg.darkness).toBe(0);
    expect(bg.solidColor).toBe("#0f172a");
  });

  it("genera srcset responsivo para imágenes de Unsplash", () => {
    const sources = getBackgroundImageSources(CURATED_BACKGROUNDS[0].url);
    expect(sources.src).toContain("w=1920");
    expect(sources.srcset).toContain("1280w");
    expect(sources.srcset).toContain("1920w");
    expect(sources.srcset).toContain("2560w");
  });
});
