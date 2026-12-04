import { get, writable } from "svelte/store";
import { getFirebaseServices } from "./config";
import { authStore } from "./authStore";
import { settingsStore } from "$lib/stores/settingsStore";
import { linksStore } from "$lib/stores/linksStore";
import { backgroundStore } from "$lib/stores/backgroundStore";
import { notesStore } from "$lib/stores/notesStore";
import { weatherStore } from "$lib/stores/weatherStore";

const SYNC_DEBOUNCE_MS = 800;
const SYNC_TIMEOUT_MS = 6000;

export const syncStatus = writable({
  status: "idle", // 'idle' | 'syncing' | 'synced' | 'offline' | 'error'
  lastSyncedAt: null,
  error: null,
});

/**
 * Sanitiza recursivamente objetos y arrays eliminando claves con valor `undefined`
 * (rechazadas por el SDK de Firestore).
 */
export function sanitizeForFirestore(val) {
  if (val === undefined) return null;
  if (val === null || typeof val !== "object") return val;
  if (Array.isArray(val)) {
    return val.map(sanitizeForFirestore);
  }
  const clean = {};
  for (const [k, v] of Object.entries(val)) {
    if (v !== undefined) {
      clean[k] = sanitizeForFirestore(v);
    }
  }
  return clean;
}

function buildPayloadSnapshot() {
  const weatherLoc = get(weatherStore).location;
  const payload = {
    settings: get(settingsStore),
    links: get(linksStore),
    background: get(backgroundStore),
    notes: get(notesStore),
  };

  if (weatherLoc && weatherLoc.mode !== "default") {
    payload.weatherLocation = {
      lat: weatherLoc.lat,
      lon: weatherLoc.lon,
      city: weatherLoc.city,
      country: weatherLoc.country || "",
      mode: weatherLoc.mode,
    };
  }

  return sanitizeForFirestore(payload);
}

function fingerprintPayload(data) {
  if (!data || typeof data !== "object") return "";
  return JSON.stringify({
    settings: data.settings ?? null,
    links: data.links ?? null,
    background: data.background ?? null,
    notes: data.notes ?? "",
    weatherLocation: data.weatherLocation ?? null,
  });
}

function subscribeAfterInitial(store, callback) {
  let isFirstEmission = true;
  return store.subscribe((value) => {
    if (isFirstEmission) {
      isFirstEmission = false;
      return;
    }
    callback(value);
  });
}

function createSyncService() {
  const isBrowser = typeof window !== "undefined";

  let initialized = false;
  let activeUid = null;
  let hasHydratedFromCloud = false;
  let isDeletingCloudData = false;
  let unsubscribeFirestore = null;
  let storeUnsubscribers = [];
  let isApplyingRemoteChange = false;
  let syncDebounceTimer = null;
  let safetySyncTimeout = null;
  let lastLocalFingerprint = "";
  let hasUnsyncedLocalEdit = false;

  function init() {
    if (!isBrowser || initialized) {
      return () => {};
    }
    initialized = true;

    // Solo inicializa Auth si el usuario ya tenía sesión/cloud habilitado
    authStore.initIfNeeded();

    const unsubAuth = authStore.subscribe(($auth) => {
      if (isDeletingCloudData) return;
      const nextUid = $auth.user?.uid ?? null;
      if (nextUid === activeUid) return;

      if (nextUid) {
        activeUid = nextUid;
        startSync(nextUid);
      } else {
        activeUid = null;
        stopSync();
      }
    });

    const triggerLocalSave = () => {
      // No subir cambios locales si estamos aplicando datos remotos, borrando en nube
      // o antes de recibir el primer snapshot de hidratación desde Firestore.
      if (
        isApplyingRemoteChange ||
        isDeletingCloudData ||
        !hasHydratedFromCloud
      ) {
        return;
      }
      const uid = activeUid;
      if (!uid) return;

      hasUnsyncedLocalEdit = true;
      clearTimeout(syncDebounceTimer);
      syncStatus.update((s) => ({ ...s, status: "syncing", error: null }));

      syncDebounceTimer = setTimeout(async () => {
        if (activeUid !== uid || isDeletingCloudData) return;
        try {
          await pushLocalToCloud(uid);
          hasUnsyncedLocalEdit = false;
          syncStatus.set({
            status: "synced",
            lastSyncedAt: new Date(),
            error: null,
          });
        } catch (err) {
          console.error("Error pushing data to Firestore:", err);
          syncStatus.set({
            status: "error",
            lastSyncedAt: null,
            error: "Error al guardar los cambios en la nube.",
          });
        }
      }, SYNC_DEBOUNCE_MS);
    };

    let lastWeatherLocKey = "";
    const unsubWeather = weatherStore.subscribe(($w) => {
      if (!$w.location || $w.location.mode === "default") return;
      const key = `${$w.location.city}|${$w.location.lat}|${$w.location.lon}|${$w.location.mode}`;
      if (key === lastWeatherLocKey) return;
      lastWeatherLocKey = key;
      if (!hasHydratedFromCloud || isApplyingRemoteChange) return;
      triggerLocalSave();
    });

    storeUnsubscribers = [
      unsubAuth,
      subscribeAfterInitial(settingsStore, triggerLocalSave),
      subscribeAfterInitial(linksStore, triggerLocalSave),
      subscribeAfterInitial(backgroundStore, triggerLocalSave),
      subscribeAfterInitial(notesStore, triggerLocalSave),
      unsubWeather,
    ];

    return destroy;
  }

  function destroy() {
    stopSync();
    for (const unsub of storeUnsubscribers) {
      try {
        unsub();
      } catch {
        // noop
      }
    }
    storeUnsubscribers = [];
    activeUid = null;
    initialized = false;
  }

  async function startSync(uid) {
    if (unsubscribeFirestore) {
      unsubscribeFirestore();
      unsubscribeFirestore = null;
    }

    hasHydratedFromCloud = false;
    hasUnsyncedLocalEdit = false;
    lastLocalFingerprint = "";
    clearTimeout(safetySyncTimeout);
    clearTimeout(syncDebounceTimer);
    syncStatus.update((s) => ({ ...s, status: "syncing", error: null }));

    const services = await getFirebaseServices();
    if (!services || activeUid !== uid || isDeletingCloudData) {
      return;
    }

    const { db, firestoreMod } = services;

    // Timeout honesto: informa de conexión lenta/sin red en vez de mentir con "synced"
    safetySyncTimeout = setTimeout(() => {
      syncStatus.update((s) =>
        s.status === "syncing"
          ? {
              ...s,
              status: "offline",
              error: "Sin respuesta de la nube. Usando copia local.",
            }
          : s,
      );
    }, SYNC_TIMEOUT_MS);

    const userDocRef = firestoreMod.doc(db, "users", uid);

    unsubscribeFirestore = firestoreMod.onSnapshot(
      userDocRef,
      async (docSnap) => {
        clearTimeout(safetySyncTimeout);
        if (activeUid !== uid || isDeletingCloudData) return;

        // Ignorar escrituras locales pendientes para no sobrescribir lo que el usuario teclea
        if (docSnap.metadata?.hasPendingWrites) {
          return;
        }

        if (docSnap.exists()) {
          const data = docSnap.data();
          const remoteFp = fingerprintPayload(data);

          // Si hay una edición local pendiente después de haber hidratado, mantenerla sin
          // falsificar estado "synced" ni sobrescribir la edición en curso
          if (hasHydratedFromCloud && hasUnsyncedLocalEdit) {
            return;
          }

          // Si coincide exactamente con nuestra última subida confirmada, evitar re-aplicación
          if (
            hasHydratedFromCloud &&
            lastLocalFingerprint &&
            remoteFp === lastLocalFingerprint
          ) {
            syncStatus.set({
              status: "synced",
              lastSyncedAt: new Date(),
              error: null,
            });
            return;
          }

          isApplyingRemoteChange = true;
          try {
            if (data.settings && typeof data.settings === "object") {
              settingsStore.set(data.settings);
            }
            if (Array.isArray(data.links)) {
              linksStore.set(data.links);
            }
            if (data.background && typeof data.background === "object") {
              backgroundStore.set(data.background);
            }
            if (typeof data.notes === "string") {
              notesStore.set(data.notes);
            }
            if (
              data.weatherLocation &&
              typeof data.weatherLocation === "object"
            ) {
              // Actualiza location de forma síncrona antes de refrescar clima en segundo plano
              weatherStore.applyRemoteLocation(data.weatherLocation);
            }
            hasHydratedFromCloud = true;
            lastLocalFingerprint = fingerprintPayload(buildPayloadSnapshot());
          } catch (err) {
            console.error("Error applying remote data:", err);
          } finally {
            isApplyingRemoteChange = false;
            syncStatus.set({
              status: "synced",
              lastSyncedAt: new Date(),
              error: null,
            });
          }
        } else {
          // Perfil remoto inexistente en primera hidratación: crear copia inicial
          try {
            await pushLocalToCloud(uid);
            hasHydratedFromCloud = true;
            syncStatus.set({
              status: "synced",
              lastSyncedAt: new Date(),
              error: null,
            });
          } catch (err) {
            console.error("Error creating initial cloud profile:", err);
            syncStatus.set({
              status: "error",
              lastSyncedAt: null,
              error: "No se pudo crear tu perfil en la nube.",
            });
          }
        }
      },
      (err) => {
        clearTimeout(safetySyncTimeout);
        console.error("Firestore listener error:", err);
        syncStatus.set({
          status: "error",
          lastSyncedAt: null,
          error: "Error de conexión con la nube.",
        });
      },
    );
  }

  function stopSync() {
    clearTimeout(safetySyncTimeout);
    clearTimeout(syncDebounceTimer);
    hasHydratedFromCloud = false;
    hasUnsyncedLocalEdit = false;
    lastLocalFingerprint = "";
    if (unsubscribeFirestore) {
      unsubscribeFirestore();
      unsubscribeFirestore = null;
    }
    syncStatus.set({
      status: "idle",
      lastSyncedAt: null,
      error: null,
    });
  }

  async function pushLocalToCloud(uid) {
    const services = await getFirebaseServices();
    if (!services) throw new Error("Firebase no está configurado.");

    const basePayload = buildPayloadSnapshot();
    const payload = {
      ...basePayload,
      updatedAt: Date.now(),
    };

    lastLocalFingerprint = fingerprintPayload(basePayload);

    const { db, firestoreMod } = services;
    const userDocRef = firestoreMod.doc(db, "users", uid);
    await firestoreMod.setDoc(userDocRef, payload, { merge: true });
  }

  async function deleteCloudData() {
    const currentAuth = get(authStore);
    const uid = currentAuth.user?.uid;
    if (!uid) return false;

    const services = await getFirebaseServices();
    if (!services) return false;

    // Detener el listener ANTES de deleteDoc para que onSnapshot no recree el perfil
    isDeletingCloudData = true;
    activeUid = null;
    stopSync();

    try {
      const { db, firestoreMod } = services;
      const userDocRef = firestoreMod.doc(db, "users", uid);
      await firestoreMod.deleteDoc(userDocRef);
      return true;
    } finally {
      isDeletingCloudData = false;
    }
  }

  return {
    init,
    destroy,
    forcePush: async () => {
      const currentAuth = get(authStore);
      if (!currentAuth.user || isDeletingCloudData) return;

      syncStatus.update((s) => ({ ...s, status: "syncing", error: null }));
      try {
        await pushLocalToCloud(currentAuth.user.uid);
        hasHydratedFromCloud = true;
        hasUnsyncedLocalEdit = false;
        syncStatus.set({
          status: "synced",
          lastSyncedAt: new Date(),
          error: null,
        });
      } catch (err) {
        console.error("Error forcing cloud push:", err);
        syncStatus.set({
          status: "error",
          lastSyncedAt: null,
          error: "No se pudo completar la sincronización.",
        });
      }
    },
    deleteCloudData,
  };
}

export const syncService = createSyncService();
