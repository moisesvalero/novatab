import { writable } from "svelte/store";
import { SEARCH_ENGINES } from "$lib/constants/searchEngines";
import {
  readStorageJson,
  writeStorage,
  removeStorage,
} from "$lib/utils/storage";

const STORAGE_NAME = "novatab_settings";
const MAX_TEXT_LENGTH = 100;

const DEFAULT_WIDGETS = Object.freeze({
  clock: true,
  greetings: true,
  weather: true,
  search: true,
  quickLinks: true,
  quotes: true,
  pomodoro: false,
  notes: false,
});

export function getDefaultSettings() {
  return {
    clockType: "digital", // 'digital' | 'analog'
    clockFormat: "24h", // '24h' | '12h'
    showSeconds: false,
    showDate: true,
    userName: "",
    tabTitle: "NovaTab",
    searchEngine: "google",
    searchInNewTab: false,
    weatherUnit: "celsius", // 'celsius' | 'fahrenheit'
    widgets: { ...DEFAULT_WIDGETS },
  };
}

/**
 * Normaliza y valida un objeto de ajustes (desde localStorage, JSON o Firestore)
 * haciendo merge profundo con defaults para no perder claves nuevas ni corromper tipos.
 * @param {unknown} raw
 */
export function normalizeSettings(raw) {
  const defaults = getDefaultSettings();
  if (!raw || typeof raw !== "object") {
    return defaults;
  }

  /** @type {Record<string, any>} */
  const data = raw;
  const rawWidgets =
    data.widgets && typeof data.widgets === "object" ? data.widgets : {};

  const widgets = { ...defaults.widgets };
  for (const key of Object.keys(DEFAULT_WIDGETS)) {
    if (typeof rawWidgets[key] === "boolean") {
      widgets[key] = rawWidgets[key];
    }
  }

  return {
    clockType:
      data.clockType === "analog" || data.clockType === "digital"
        ? data.clockType
        : defaults.clockType,
    clockFormat:
      data.clockFormat === "12h" || data.clockFormat === "24h"
        ? data.clockFormat
        : defaults.clockFormat,
    showSeconds:
      typeof data.showSeconds === "boolean"
        ? data.showSeconds
        : defaults.showSeconds,
    showDate:
      typeof data.showDate === "boolean" ? data.showDate : defaults.showDate,
    userName:
      typeof data.userName === "string"
        ? data.userName.slice(0, MAX_TEXT_LENGTH)
        : defaults.userName,
    tabTitle:
      typeof data.tabTitle === "string"
        ? data.tabTitle.slice(0, MAX_TEXT_LENGTH)
        : defaults.tabTitle,
    searchEngine:
      typeof data.searchEngine === "string" &&
      Object.hasOwn(SEARCH_ENGINES, data.searchEngine)
        ? data.searchEngine
        : defaults.searchEngine,
    searchInNewTab:
      typeof data.searchInNewTab === "boolean"
        ? data.searchInNewTab
        : defaults.searchInNewTab,
    weatherUnit:
      data.weatherUnit === "fahrenheit" || data.weatherUnit === "celsius"
        ? data.weatherUnit
        : defaults.weatherUnit,
    widgets,
  };
}

function createSettingsStore() {
  const saved = readStorageJson(STORAGE_NAME, null);
  const initial = normalizeSettings(saved);

  const { subscribe, set, update } = writable(initial);

  return {
    subscribe,
    set: (value) => {
      const normalized = normalizeSettings(value);
      writeStorage(STORAGE_NAME, normalized);
      set(normalized);
    },
    update: (fn) => {
      update((current) => {
        const updated = normalizeSettings(fn(current));
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
    },
    patch: (partial) => {
      update((current) => {
        const updated = normalizeSettings({ ...current, ...partial });
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
    },
    toggleWidget: (widgetKey) => {
      if (!Object.hasOwn(DEFAULT_WIDGETS, widgetKey)) return;
      update((current) => {
        const updated = {
          ...current,
          widgets: {
            ...current.widgets,
            [widgetKey]: !current.widgets[widgetKey],
          },
        };
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
    },
    reset: () => {
      removeStorage(STORAGE_NAME);
      set(getDefaultSettings());
    },
  };
}

export const settingsStore = createSettingsStore();
