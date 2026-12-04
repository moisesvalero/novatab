import { afterEach, describe, expect, it, vi } from "vitest";
import {
  WEATHER_CODES,
  formatTemperature,
  fetchWeatherData,
} from "$lib/utils/weather";

describe("WEATHER_CODES", () => {
  it("incluye chubascos (80-82), granizo (96/99) y precipitación helada", () => {
    expect(WEATHER_CODES[80].icon).toBe("CloudRain");
    expect(WEATHER_CODES[82].icon).toBe("CloudRain");
    expect(WEATHER_CODES[96].icon).toBe("CloudLightning");
    expect(WEATHER_CODES[99].icon).toBe("CloudLightning");
    expect(WEATHER_CODES[56].icon).toBe("CloudDrizzle");
    expect(WEATHER_CODES[66].icon).toBe("CloudRain");
  });
});

describe("formatTemperature", () => {
  it("formatea Celsius y convierte correctamente a Fahrenheit incluyendo 0°C", () => {
    expect(formatTemperature(0, "celsius")).toBe("0°C");
    expect(formatTemperature(0, "fahrenheit")).toBe("32°F");
    expect(formatTemperature(25, "fahrenheit")).toBe("77°F");
    expect(formatTemperature(-5, "celsius")).toBe("-5°C");
  });
});

describe("fetchWeatherData", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("preserva 0°C en tempMin y tempMax en lugar de devolver null", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          timezone: "Europe/Madrid",
          current_weather: {
            temperature: 0.2,
            windspeed: 12,
            weathercode: 81,
          },
          daily: {
            temperature_2m_max: [0],
            temperature_2m_min: [0],
          },
        }),
      }),
    );

    const result = await fetchWeatherData(40.4, -3.7);
    expect(result).toEqual({
      temp: 0,
      windspeed: 12,
      code: 81,
      desc: "Chubascos moderados",
      icon: "CloudRain",
      timezone: "Europe/Madrid",
      tempMax: 0,
      tempMin: 0,
    });
  });

  it("devuelve null ante error HTTP sin lanzar excepción", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 503 }),
    );
    const result = await fetchWeatherData(40.4, -3.7);
    expect(result).toBeNull();
  });
});
