const isBrowser = () => typeof window !== "undefined";

/**
 * Lee y parsea un valor JSON desde localStorage con tolerancia a errores.
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
export function readStorageJson(key, fallback) {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`[NovaTab] Error leyendo "${key}" de localStorage:`, error);
    return fallback;
  }
}

/**
 * Lee una cadena de texto desde localStorage con tolerancia a errores.
 * @param {string} key
 * @param {string} [fallback=""]
 * @returns {string}
 */
export function readStorageString(key, fallback = "") {
  if (!isBrowser()) return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value !== null ? value : fallback;
  } catch (error) {
    console.warn(`[NovaTab] Error leyendo "${key}" de localStorage:`, error);
    return fallback;
  }
}

/**
 * Guarda un valor (JSON o string) en localStorage de forma segura.
 * @param {string} key
 * @param {unknown} value
 * @returns {boolean}
 */
export function writeStorage(key, value) {
  if (!isBrowser()) return false;
  try {
    const serialized =
      typeof value === "string" ? value : JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    return true;
  } catch (error) {
    console.warn(`[NovaTab] Error guardando "${key}" en localStorage:`, error);
    return false;
  }
}

/**
 * Elimina una clave de localStorage de forma segura.
 * @param {string} key
 * @returns {boolean}
 */
export function removeStorage(key) {
  if (!isBrowser()) return false;
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.warn(`[NovaTab] Error eliminando "${key}" de localStorage:`, error);
    return false;
  }
}
