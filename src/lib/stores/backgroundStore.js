import { writable } from "svelte/store";
import { isSafeHttpUrl } from "$lib/utils/url";
import {
  readStorageJson,
  writeStorage,
  removeStorage,
} from "$lib/utils/storage";

const STORAGE_NAME = "novatab_background";
const MAX_URL_LENGTH = 2048;

export const CURATED_BACKGROUNDS = [
  {
    id: "bg-1",
    url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2560&q=85",
    author: "Bailey Zindel",
    location: "Yosemite Valley",
    link: "https://unsplash.com/@baileyzindel",
  },
  {
    id: "bg-2",
    url: "https://images.unsplash.com/photo-1511884642898-4c92249e20b6?auto=format&fit=crop&w=2560&q=85",
    author: "Lukasz Szmigiel",
    location: "Bosque en la niebla",
    link: "https://unsplash.com/@szmigieldesign",
  },
  {
    id: "bg-3",
    url: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=2560&q=85",
    author: "v2osc",
    location: "Montañas y niebla",
    link: "https://unsplash.com/@v2osc",
  },
  {
    id: "bg-4",
    url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2560&q=85",
    author: "Kal视觉",
    location: "Picos alpinos",
    link: "https://unsplash.com/@kalvisual",
  },
  {
    id: "bg-5",
    url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2560&q=85",
    author: "Sean Oulashin",
    location: "Horizonte del océano",
    link: "https://unsplash.com/@oulashin",
  },
  {
    id: "bg-6",
    url: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2560&q=85",
    author: "Benjamin Voros",
    location: "Noche estrellada",
    link: "https://unsplash.com/@vorosbenjamin",
  },
  {
    id: "bg-7",
    url: "https://images.unsplash.com/photo-1472214103451-9374bd1c798e?auto=format&fit=crop&w=2560&q=85",
    author: "Sebastien Gabriel",
    location: "Prado verde y colinas",
    link: "https://unsplash.com/@sebastien",
  },
  {
    id: "bg-8",
    url: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=2560&q=85",
    author: "Pietro De Grandi",
    location: "Lago en las montañas",
    link: "https://unsplash.com/@pietro_de_grandi",
  },
];

export function getDailyIndex(total, date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const dateStr = `${year}-${month}-${day}`;

  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash << 5) - hash + dateStr.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % total;
}

/**
 * Genera src y srcset responsivo para fotos de Unsplash sin descargar 2560px en móviles.
 * @param {string} url
 */
export function getBackgroundImageSources(url) {
  if (!isSafeHttpUrl(url)) {
    return {
      src: CURATED_BACKGROUNDS[0].url,
      srcset: "",
    };
  }
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "images.unsplash.com") {
      const makeUrl = (width, quality) => {
        const clone = new URL(parsed.href);
        clone.searchParams.set("w", String(width));
        clone.searchParams.set("q", String(quality));
        return clone.href;
      };
      return {
        src: makeUrl(1920, 80),
        srcset: `${makeUrl(1280, 75)} 1280w, ${makeUrl(1920, 80)} 1920w, ${makeUrl(2560, 85)} 2560w`,
      };
    }
  } catch {
    // Usar URL tal cual si ya pasó isSafeHttpUrl
  }
  return { src: url, srcset: "" };
}

export function getDefaultBackground() {
  return {
    type: "image", // 'image' | 'solid' | 'gradient'
    currentIndex: getDailyIndex(CURATED_BACKGROUNDS.length),
    blur: 5, // 0 to 25px
    darkness: 30, // 0 to 80%
    customUrl: "",
    changeFrequency: "daily", // 'daily' | 'newtab' | 'manual'
    solidColor: "#0f172a",
    gradient: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #311042 100%)",
  };
}

function clampNumber(value, min, max, fallback) {
  if (typeof value !== "number" || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/**
 * Normaliza la configuración de fondo validando rangos y URLs seguras.
 * @param {unknown} raw
 * @param {{ applyDailyIndex?: boolean }} [options]
 */
export function normalizeBackground(raw, { applyDailyIndex = true } = {}) {
  const defaults = getDefaultBackground();
  if (!raw || typeof raw !== "object") {
    return defaults;
  }

  /** @type {Record<string, any>} */
  const data = raw;
  const validFreqs = new Set(["daily", "newtab", "manual"]);
  const changeFrequency = validFreqs.has(data.changeFrequency)
    ? data.changeFrequency
    : defaults.changeFrequency;

  const validTypes = new Set(["image", "solid", "gradient"]);
  const type = validTypes.has(data.type) ? data.type : defaults.type;

  let currentIndex = clampNumber(
    data.currentIndex,
    0,
    CURATED_BACKGROUNDS.length - 1,
    defaults.currentIndex,
  );

  if (applyDailyIndex && changeFrequency === "daily") {
    currentIndex = getDailyIndex(CURATED_BACKGROUNDS.length);
  }

  const customUrl =
    typeof data.customUrl === "string" &&
    data.customUrl.length <= MAX_URL_LENGTH &&
    isSafeHttpUrl(data.customUrl)
      ? data.customUrl.trim()
      : "";

  const solidColor =
    typeof data.solidColor === "string" &&
    /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(data.solidColor.trim())
      ? data.solidColor.trim()
      : defaults.solidColor;

  const gradient =
    typeof data.gradient === "string" &&
    /^linear-gradient\([^;{}]+\)$/i.test(data.gradient.trim())
      ? data.gradient.trim()
      : defaults.gradient;

  return {
    type,
    currentIndex,
    blur: clampNumber(data.blur, 0, 25, defaults.blur),
    darkness: clampNumber(data.darkness, 0, 80, defaults.darkness),
    customUrl,
    changeFrequency,
    solidColor,
    gradient,
  };
}

function createBackgroundStore() {
  const isBrowser = typeof window !== "undefined";
  let initial = getDefaultBackground();

  if (isBrowser) {
    const saved = readStorageJson(STORAGE_NAME, null);
    if (saved) {
      initial = normalizeBackground(saved, { applyDailyIndex: true });
      // Si el usuario eligió rotar en cada pestaña nueva, avanzar al siguiente fondo
      if (initial.changeFrequency === "newtab" && !initial.customUrl) {
        initial = {
          ...initial,
          currentIndex: (initial.currentIndex + 1) % CURATED_BACKGROUNDS.length,
        };
        writeStorage(STORAGE_NAME, initial);
      }
    }
  }

  const { subscribe, set, update } = writable(initial);

  return {
    subscribe,
    nextBackground: () => {
      update((current) => {
        const nextIdx = (current.currentIndex + 1) % CURATED_BACKGROUNDS.length;
        const updated = {
          ...current,
          type: "image",
          currentIndex: nextIdx,
          customUrl: "",
        };
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
    },
    setFrequency: (freq) => {
      update((current) => {
        const valid = ["daily", "newtab", "manual"].includes(freq)
          ? freq
          : "daily";
        const newIdx =
          valid === "daily"
            ? getDailyIndex(CURATED_BACKGROUNDS.length)
            : current.currentIndex;
        const updated = {
          ...current,
          changeFrequency: valid,
          currentIndex: newIdx,
        };
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
    },
    setBlur: (val) => {
      update((current) => {
        const updated = {
          ...current,
          blur: clampNumber(val, 0, 25, current.blur),
        };
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
    },
    setDarkness: (val) => {
      update((current) => {
        const updated = {
          ...current,
          darkness: clampNumber(val, 0, 80, current.darkness),
        };
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
    },
    setCustomUrl: (url) => {
      const safe =
        typeof url === "string" &&
        url.length <= MAX_URL_LENGTH &&
        isSafeHttpUrl(url)
          ? url.trim()
          : "";
      update((current) => {
        const updated = { ...current, type: "image", customUrl: safe };
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
    },
    setMode: (type) => {
      if (!["image", "solid", "gradient"].includes(type)) return;
      update((current) => {
        const updated = { ...current, type };
        writeStorage(STORAGE_NAME, updated);
        return updated;
      });
    },
    set: (val) => {
      const normalized = normalizeBackground(val, { applyDailyIndex: true });
      writeStorage(STORAGE_NAME, normalized);
      set(normalized);
    },
    reset: () => {
      removeStorage(STORAGE_NAME);
      set(getDefaultBackground());
    },
  };
}

export const backgroundStore = createBackgroundStore();
