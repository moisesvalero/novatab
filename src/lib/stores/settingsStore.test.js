import { describe, expect, it } from "vitest";
import { get } from "svelte/store";
import {
  getDefaultSettings,
  normalizeSettings,
  settingsStore,
} from "$lib/stores/settingsStore";

describe("settingsStore", () => {
  it("getDefaultSettings devuelve copias independientes sin mutar la plantilla", () => {
    const a = getDefaultSettings();
    const b = getDefaultSettings();
    a.userName = "Test";
    a.widgets.notes = true;

    expect(b.userName).toBe("");
    expect(b.widgets.notes).toBe(false);
  });

  it("normalizeSettings hace merge profundo de widgets y sanea tipos inválidos", () => {
    const normalized = normalizeSettings({
      clockType: "invalid",
      clockFormat: "12h",
      searchEngine: "nonexistent",
      weatherUnit: "fahrenheit",
      userName: "a".repeat(200),
      widgets: {
        pomodoro: true,
        // Faltan otras claves como notes, clock, etc.
      },
    });

    expect(normalized.clockType).toBe("digital");
    expect(normalized.clockFormat).toBe("12h");
    expect(normalized.searchEngine).toBe("google");
    expect(normalized.weatherUnit).toBe("fahrenheit");
    expect(normalized.userName.length).toBe(100);
    expect(normalized.widgets.pomodoro).toBe(true);
    expect(normalized.widgets.clock).toBe(true);
    expect(normalized.widgets.notes).toBe(false);
  });

  it("patch y reset restauran correctamente todos los campos", () => {
    settingsStore.patch({ userName: "Moisés", clockFormat: "12h" });
    expect(get(settingsStore).userName).toBe("Moisés");
    expect(get(settingsStore).clockFormat).toBe("12h");

    settingsStore.reset();
    expect(get(settingsStore).userName).toBe("");
    expect(get(settingsStore).clockFormat).toBe("24h");
  });
});
