import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { get, writable } from "svelte/store";

vi.mock("$env/dynamic/public", () => ({ env: {} }));

const mockAuthWritable = writable({
  user: null,
  loading: false,
  error: null,
  configured: true,
});

vi.mock("$lib/firebase/authStore", () => ({
  authStore: {
    subscribe: mockAuthWritable.subscribe,
    initIfNeeded: vi.fn(),
  },
}));

const mockDoc = vi.fn((_db, col, uid) => ({ col, uid }));
const mockSetDoc = vi.fn(async () => {});
const mockDeleteDoc = vi.fn(async () => {});
const mockUnsubscribe = vi.fn();
let snapshotCallback = null;

const mockOnSnapshot = vi.fn((_ref, onNext) => {
  snapshotCallback = onNext;
  return mockUnsubscribe;
});

vi.mock("$lib/firebase/config", () => ({
  getFirebaseServices: vi.fn(async () => ({
    db: {},
    firestoreMod: {
      doc: mockDoc,
      setDoc: mockSetDoc,
      deleteDoc: mockDeleteDoc,
      onSnapshot: mockOnSnapshot,
    },
  })),
}));

vi.mock("$lib/utils/weather", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    fetchWeatherData: vi.fn(async () => ({
      temp: 22,
      windspeed: 8,
      code: 0,
      desc: "Cielo despejado",
      icon: "Sun",
      timezone: "Europe/Madrid",
      tempMax: 25,
      tempMin: 15,
    })),
  };
});

// Simular entorno navegador antes de importar syncService
vi.stubGlobal("window", {
  localStorage: {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  },
});

const { sanitizeForFirestore, syncService } =
  await import("$lib/firebase/syncService");
const { settingsStore } = await import("$lib/stores/settingsStore");
const { notesStore } = await import("$lib/stores/notesStore");
const { weatherStore } = await import("$lib/stores/weatherStore");

describe("sanitizeForFirestore", () => {
  it("elimina claves con undefined y convierte elementos undefined en arrays a null", () => {
    const input = {
      a: 1,
      b: undefined,
      nested: { ok: true, drop: undefined },
      list: [1, undefined, { keep: "yes", omit: undefined }],
    };

    expect(sanitizeForFirestore(input)).toEqual({
      a: 1,
      nested: { ok: true },
      list: [1, null, { keep: "yes" }],
    });
  });
});

describe("syncService", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    snapshotCallback = null;
    mockAuthWritable.set({
      user: null,
      loading: false,
      error: null,
      configured: true,
    });
    settingsStore.reset();
    notesStore.reset();
    weatherStore.reset();
  });

  afterEach(() => {
    syncService.destroy();
    vi.useRealTimers();
  });

  it("no sube cambios locales previos a la primera hidratación y aplica el perfil remoto", async () => {
    syncService.init();
    mockAuthWritable.set({
      user: { uid: "user-1", email: "test@example.com" },
      loading: false,
      error: null,
      configured: true,
    });

    await vi.advanceTimersByTimeAsync(0);
    expect(mockOnSnapshot).toHaveBeenCalledTimes(1);

    // Simular cambio local antes del primer snapshot de Firestore
    notesStore.set("nota local antes de hidratar");
    await vi.advanceTimersByTimeAsync(1000);
    expect(mockSetDoc).not.toHaveBeenCalled();

    // Llega el primer snapshot remoto con los datos de la nube
    await snapshotCallback({
      exists: () => true,
      metadata: { hasPendingWrites: false },
      data: () => ({
        notes: "nota desde la nube",
        weatherLocation: {
          lat: 39.4699,
          lon: -0.3763,
          city: "Valencia",
          country: "España",
          mode: "manual",
        },
      }),
    });

    await vi.advanceTimersByTimeAsync(1000);

    expect(get(notesStore)).toBe("nota desde la nube");
    expect(get(weatherStore).location.city).toBe("Valencia");
    // No debe disparar eco de escritura al aplicar weatherLocation remota
    expect(mockSetDoc).not.toHaveBeenCalled();
  });

  it("deleteCloudData desuscribe onSnapshot ANTES de deleteDoc y nunca recrea el documento", async () => {
    const callOrder = [];
    mockUnsubscribe.mockImplementation(() => {
      callOrder.push("unsubscribe");
    });
    mockDeleteDoc.mockImplementation(async () => {
      callOrder.push("deleteDoc");
      // Simular que un callback tardío reporta exists() === false
      if (snapshotCallback) {
        await snapshotCallback({
          exists: () => false,
          metadata: { hasPendingWrites: false },
        });
      }
    });

    syncService.init();
    mockAuthWritable.set({
      user: { uid: "user-2", email: "test2@example.com" },
      loading: false,
      error: null,
      configured: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    const deleted = await syncService.deleteCloudData();
    await vi.advanceTimersByTimeAsync(1000);

    expect(deleted).toBe(true);
    expect(callOrder).toEqual(["unsubscribe", "deleteDoc"]);
    expect(mockSetDoc).not.toHaveBeenCalled();
  });
});
