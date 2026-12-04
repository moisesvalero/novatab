import { get, writable } from "svelte/store";
import {
  fetchWeatherData,
  reverseGeocode,
  detectLocationByIp,
} from "$lib/utils/weather";
import {
  readStorageJson,
  writeStorage,
  removeStorage,
} from "$lib/utils/storage";

const WEATHER_CACHE_NAME = "novatab_weather_cache";
const CACHE_TTL = 30 * 60 * 1000; // 30 minutos
const MAX_LOC_TEXT_LENGTH = 120;

export const DEFAULT_LOCATION = Object.freeze({
  lat: 40.4168,
  lon: -3.7038,
  city: "Madrid",
  country: "España",
  mode: "default", // 'default' | 'auto' | 'manual'
});

export function isValidLocation(loc) {
  return Boolean(
    loc &&
    typeof loc === "object" &&
    typeof loc.lat === "number" &&
    Number.isFinite(loc.lat) &&
    loc.lat >= -90 &&
    loc.lat <= 90 &&
    typeof loc.lon === "number" &&
    Number.isFinite(loc.lon) &&
    loc.lon >= -180 &&
    loc.lon <= 180 &&
    typeof loc.city === "string" &&
    loc.city.trim().length > 0,
  );
}

function sanitizeLocation(loc, fallbackMode = "default") {
  return {
    lat: loc.lat,
    lon: loc.lon,
    city: loc.city.trim().slice(0, MAX_LOC_TEXT_LENGTH),
    country:
      typeof loc.country === "string"
        ? loc.country.trim().slice(0, MAX_LOC_TEXT_LENGTH)
        : "",
    mode: ["default", "auto", "manual"].includes(loc.mode)
      ? loc.mode
      : fallbackMode,
  };
}

function createWeatherStore() {
  const isBrowser = typeof window !== "undefined";

  const initial = {
    weather: null,
    location: { ...DEFAULT_LOCATION },
    loading: false,
    isLocating: false,
    lastUpdated: null,
    permission: "unknown",
    error: null,
  };

  if (isBrowser) {
    const parsed = readStorageJson(WEATHER_CACHE_NAME, null);
    if (parsed && typeof parsed === "object") {
      if (isValidLocation(parsed.location)) {
        initial.location = sanitizeLocation(parsed.location, "default");
      }
      if (parsed.weather && typeof parsed.weather === "object") {
        initial.weather = parsed.weather;
      }
      if (typeof parsed.lastUpdated === "number") {
        initial.lastUpdated = parsed.lastUpdated;
      }
    }
  }

  const { subscribe, set, update } = writable(initial);

  function saveCache(data) {
    writeStorage(WEATHER_CACHE_NAME, {
      location: data.location,
      weather: data.weather,
      lastUpdated: data.lastUpdated,
    });
  }

  let initialized = false;
  let requestSeq = 0;
  let refreshInterval = null;

  const store = {
    subscribe,

    init: async () => {
      if (!isBrowser || initialized) return;
      initialized = true;

      let permState = "unknown";
      if (navigator.permissions?.query) {
        try {
          const status = await navigator.permissions.query({
            name: "geolocation",
          });
          permState = status.state;
          update((s) => ({ ...s, permission: status.state }));
          status.onchange = () => {
            update((s) => ({ ...s, permission: status.state }));
          };
        } catch {
          // Navegador sin consulta pasiva de permisos de geolocalización
        }
      }

      const currentState = get(store);

      // Programar refresco automático cada 30 min mientras la pestaña permanezca abierta
      if (!refreshInterval) {
        refreshInterval = setInterval(() => {
          store.refresh();
        }, CACHE_TTL);
      }

      // Solo auto-detectar si el usuario todavía está en la ubicación por defecto
      if (currentState.location?.mode === "default") {
        if (permState === "granted" && navigator.geolocation) {
          store.requestGeolocation();
          return;
        }

        const seq = ++requestSeq;
        const ipLocation = await detectLocationByIp();
        if (seq !== requestSeq) return;

        if (ipLocation && isValidLocation({ ...ipLocation, mode: "auto" })) {
          const weather = await fetchWeatherData(
            ipLocation.lat,
            ipLocation.lon,
          );
          if (seq !== requestSeq) return;

          const now = weather ? Date.now() : null;
          update((s) => {
            const next = {
              ...s,
              location: sanitizeLocation(
                { ...ipLocation, mode: "auto" },
                "auto",
              ),
              weather: weather ?? s.weather,
              lastUpdated: now ?? s.lastUpdated,
              error: weather ? null : "No se pudo obtener el clima actual.",
            };
            saveCache(next);
            return next;
          });
          return;
        }
      }

      const isStale =
        !currentState.weather ||
        !currentState.lastUpdated ||
        Date.now() - currentState.lastUpdated > CACHE_TTL;

      if (isStale) {
        await store.refresh();
      }
    },

    requestGeolocation: async () => {
      if (!isBrowser) return;

      const seq = ++requestSeq;
      update((s) => ({ ...s, isLocating: true, error: null }));

      const applyIpFallback = async () => {
        try {
          const ipLocation = await detectLocationByIp();
          if (seq !== requestSeq) return true;
          if (ipLocation && isValidLocation({ ...ipLocation, mode: "auto" })) {
            const weather = await fetchWeatherData(
              ipLocation.lat,
              ipLocation.lon,
            );
            if (seq !== requestSeq) return true;

            const now = weather ? Date.now() : null;
            update((s) => {
              const next = {
                ...s,
                isLocating: false,
                location: sanitizeLocation(
                  { ...ipLocation, mode: "auto" },
                  "auto",
                ),
                weather: weather ?? null,
                lastUpdated: now,
                error: weather
                  ? null
                  : "No se pudo obtener la previsión del tiempo.",
              };
              saveCache(next);
              return next;
            });
            return true;
          }
        } catch (e) {
          console.warn("Fallback por IP falló:", e);
        }
        return false;
      };

      if (!navigator.geolocation) {
        const ok = await applyIpFallback();
        if (seq !== requestSeq) return;
        if (!ok) {
          update((s) => ({
            ...s,
            isLocating: false,
            error: "No se pudo determinar la ubicación actual.",
          }));
        }
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          if (seq !== requestSeq) return;
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;

          const [weather, geoInfo] = await Promise.all([
            fetchWeatherData(lat, lon),
            reverseGeocode(lat, lon),
          ]);
          if (seq !== requestSeq) return;

          const newLocation = sanitizeLocation(
            {
              lat,
              lon,
              city: geoInfo?.city || "Ubicación actual",
              country: geoInfo?.country || "",
              mode: "auto",
            },
            "auto",
          );

          const now = weather ? Date.now() : null;
          update((s) => {
            const next = {
              ...s,
              isLocating: false,
              location: newLocation,
              weather: weather ?? null,
              lastUpdated: now,
              permission: "granted",
              error: weather
                ? null
                : "Ubicación detectada, pero no se pudo obtener el clima.",
            };
            saveCache(next);
            return next;
          });
        },
        async (err) => {
          if (seq !== requestSeq) return;
          console.warn(
            "Geolocalización por navegador falló, intentando por IP...",
            err,
          );
          const ok = await applyIpFallback();
          if (seq !== requestSeq) return;
          if (!ok) {
            update((s) => ({
              ...s,
              isLocating: false,
              permission: err.code === 1 ? "denied" : s.permission,
              error:
                err.code === 1
                  ? "Permiso de ubicación denegado."
                  : "No se pudo determinar la ubicación actual.",
            }));
          }
        },
        {
          enableHighAccuracy: false,
          timeout: 6000,
          maximumAge: 1000 * 60 * 30,
        },
      );
    },

    setCity: async ({ name, country, latitude, longitude }) => {
      const candidate = {
        lat: latitude,
        lon: longitude,
        city: name,
        country: country || "",
        mode: "manual",
      };
      if (!isValidLocation(candidate)) return;

      const seq = ++requestSeq;
      update((s) => ({ ...s, loading: true, isLocating: false, error: null }));

      const newLocation = sanitizeLocation(candidate, "manual");
      const weather = await fetchWeatherData(latitude, longitude);
      if (seq !== requestSeq) return;

      const now = weather ? Date.now() : null;

      update((s) => {
        const next = {
          ...s,
          loading: false,
          location: newLocation,
          weather: weather ?? null,
          lastUpdated: now,
          error: weather
            ? null
            : "No se pudo actualizar el clima para esta ciudad.",
        };
        saveCache(next);
        return next;
      });
    },

    /**
     * Aplica de forma síncrona una ubicación sincronizada desde la nube/respaldo
     * (evitando ecos de escritura en syncService) y refresca el clima en segundo plano.
     */
    applyRemoteLocation: async (remoteLocation) => {
      if (!isValidLocation(remoteLocation)) return;
      const normalizedLoc = sanitizeLocation(remoteLocation, "manual");
      const current = get(store);
      const sameLocation =
        Math.abs((current.location?.lat ?? 0) - normalizedLoc.lat) < 0.001 &&
        Math.abs((current.location?.lon ?? 0) - normalizedLoc.lon) < 0.001 &&
        current.location?.city === normalizedLoc.city &&
        current.location?.mode === normalizedLoc.mode;

      if (sameLocation && current.weather) return;

      // Actualización síncrona de location antes del fetch para integrarse limpiamente con syncService
      update((s) => {
        const next = {
          ...s,
          location: normalizedLoc,
          error: null,
        };
        saveCache(next);
        return next;
      });

      const seq = ++requestSeq;
      const weather = await fetchWeatherData(
        normalizedLoc.lat,
        normalizedLoc.lon,
      );
      if (seq !== requestSeq) return;

      if (weather) {
        update((s) => {
          const next = {
            ...s,
            weather,
            lastUpdated: Date.now(),
            error: null,
          };
          saveCache(next);
          return next;
        });
      }
    },

    refresh: async () => {
      const currentState = get(store);
      const seq = ++requestSeq;
      update((s) => ({ ...s, loading: true }));

      const lat = currentState.location?.lat ?? DEFAULT_LOCATION.lat;
      const lon = currentState.location?.lon ?? DEFAULT_LOCATION.lon;

      const weather = await fetchWeatherData(lat, lon);
      if (seq !== requestSeq) return;

      update((s) => {
        const next = {
          ...s,
          loading: false,
          weather: weather ?? s.weather,
          lastUpdated: weather ? Date.now() : s.lastUpdated,
          error: weather
            ? null
            : "No se pudo actualizar el clima en este momento.",
        };
        saveCache(next);
        return next;
      });
    },

    reset: () => {
      requestSeq++;
      removeStorage(WEATHER_CACHE_NAME);
      initialized = false;
      if (refreshInterval) {
        clearInterval(refreshInterval);
        refreshInterval = null;
      }
      set({
        weather: null,
        location: { ...DEFAULT_LOCATION },
        loading: false,
        isLocating: false,
        lastUpdated: null,
        permission: "unknown",
        error: null,
      });
    },
  };

  return store;
}

export const weatherStore = createWeatherStore();
