import { beforeEach, describe, expect, it, vi } from "vitest";
import { get } from "svelte/store";

let resolveWeatherFetch;

vi.mock("$lib/utils/weather", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    fetchWeatherData: vi.fn(
      () =>
        new Promise((resolve) => {
          resolveWeatherFetch = resolve;
        }),
    ),
  };
});

const { weatherStore, isValidLocation } =
  await import("$lib/stores/weatherStore");

describe("weatherStore", () => {
  beforeEach(() => {
    weatherStore.reset();
    resolveWeatherFetch = null;
  });

  it("isValidLocation valida finitud, rangos de lat/lon y nombre de ciudad", () => {
    expect(
      isValidLocation({ lat: 40.4168, lon: -3.7038, city: "Madrid" }),
    ).toBe(true);
    expect(isValidLocation({ lat: Number.NaN, lon: 0, city: "Madrid" })).toBe(
      false,
    );
    expect(
      isValidLocation({
        lat: Number.POSITIVE_INFINITY,
        lon: 0,
        city: "Madrid",
      }),
    ).toBe(false);
    expect(isValidLocation({ lat: 95, lon: 0, city: "Madrid" })).toBe(false);
    expect(isValidLocation({ lat: 0, lon: -190, city: "Madrid" })).toBe(false);
    expect(isValidLocation({ lat: 40, lon: -3, city: "   " })).toBe(false);
  });

  it("applyRemoteLocation actualiza location de forma síncrona antes de resolver el fetch y trunca a 120 chars", async () => {
    const longCity = "A".repeat(150);
    const pending = weatherStore.applyRemoteLocation({
      lat: 41.3874,
      lon: 2.1686,
      city: longCity,
      country: "B".repeat(150),
      mode: "manual",
    });

    // Debe haberse actualizado de forma síncrona ANTES de resolver fetchWeatherData
    const stateBeforeFetch = get(weatherStore);
    expect(stateBeforeFetch.location.city).toHaveLength(120);
    expect(stateBeforeFetch.location.country).toHaveLength(120);
    expect(stateBeforeFetch.location.mode).toBe("manual");

    resolveWeatherFetch({
      temp: 19,
      windspeed: 10,
      code: 0,
      desc: "Cielo despejado",
      icon: "Sun",
      timezone: "Europe/Madrid",
      tempMax: 21,
      tempMin: 14,
    });
    await pending;

    expect(get(weatherStore).weather?.temp).toBe(19);
  });
});
