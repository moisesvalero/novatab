import { writable } from "svelte/store";
import { getFirebaseServices, isFirebaseConfigured } from "./config";
import {
  readStorageString,
  writeStorage,
  removeStorage,
} from "$lib/utils/storage";

const CLOUD_ENABLED_FLAG = "novatab_cloud_enabled";
const REDIRECT_PENDING_FLAG = "novatab_auth_redirect_pending";
const AUTH_SAFETY_TIMEOUT_MS = 4000;

function mapAuthError(err) {
  const code = err?.code || "";
  if (code === "auth/popup-closed-by-user") {
    return "Ventana de inicio de sesión cerrada.";
  }
  if (code === "auth/cancelled-popup-request") {
    return "Solicitud de inicio de sesión cancelada.";
  }
  if (code === "auth/unauthorized-domain") {
    return "Dominio no autorizado en Firebase.";
  }
  if (code === "auth/network-request-failed") {
    return "Error de red al conectar con Firebase.";
  }
  if (code === "auth/too-many-requests") {
    return "Demasiados intentos. Inténtalo de nuevo en unos minutos.";
  }
  return "No se pudo conectar con Google. Inténtalo de nuevo.";
}

function serializeUser(user) {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
  };
}

function hasPendingRedirect() {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(REDIRECT_PENDING_FLAG) === "1";
  } catch {
    return false;
  }
}

function setPendingRedirect(pending) {
  if (typeof window === "undefined") return;
  try {
    if (pending) {
      window.sessionStorage.setItem(REDIRECT_PENDING_FLAG, "1");
    } else {
      window.sessionStorage.removeItem(REDIRECT_PENDING_FLAG);
    }
  } catch {
    // sessionStorage no disponible
  }
}

function createAuthStore() {
  const isBrowser = typeof window !== "undefined";
  const shouldAutoInit =
    isBrowser &&
    isFirebaseConfigured() &&
    (readStorageString(CLOUD_ENABLED_FLAG, "") === "1" || hasPendingRedirect());

  const { subscribe, set, update } = writable({
    user: null,
    loading: shouldAutoInit,
    error: null,
    configured: isFirebaseConfigured(),
  });

  let initialized = false;
  let initPromise = null;
  let unsubscribeAuth = null;

  async function ensureInitialized() {
    if (!isBrowser) return null;

    const configured = isFirebaseConfigured();
    if (!configured) {
      update((s) => ({ ...s, loading: false, configured: false }));
      return null;
    }

    if (initialized) {
      return getFirebaseServices();
    }

    if (!initPromise) {
      initPromise = (async () => {
        update((s) => ({ ...s, loading: true, configured: true }));

        const safetyTimeout = setTimeout(() => {
          update((s) => (s.loading ? { ...s, loading: false } : s));
        }, AUTH_SAFETY_TIMEOUT_MS);

        try {
          const services = await getFirebaseServices();
          if (!services) {
            clearTimeout(safetyTimeout);
            update((s) => ({ ...s, loading: false, configured: false }));
            return null;
          }

          const { auth, authMod } = services;
          let redirectError = null;

          if (hasPendingRedirect()) {
            try {
              const res = await authMod.getRedirectResult(auth);
              setPendingRedirect(false);
              if (res?.user) {
                clearTimeout(safetyTimeout);
                writeStorage(CLOUD_ENABLED_FLAG, "1");
                set({
                  user: serializeUser(res.user),
                  loading: false,
                  error: null,
                  configured: true,
                });
              }
            } catch (err) {
              setPendingRedirect(false);
              clearTimeout(safetyTimeout);
              console.error("Redirect auth result error:", err);
              redirectError = mapAuthError(err);
              update((s) => ({ ...s, loading: false, error: redirectError }));
            }
          }

          unsubscribeAuth = authMod.onAuthStateChanged(
            auth,
            (user) => {
              clearTimeout(safetyTimeout);
              if (user) {
                writeStorage(CLOUD_ENABLED_FLAG, "1");
                redirectError = null;
              } else {
                removeStorage(CLOUD_ENABLED_FLAG);
              }
              set({
                user: serializeUser(user),
                loading: false,
                error: user ? null : redirectError,
                configured: true,
              });
            },
            (error) => {
              clearTimeout(safetyTimeout);
              console.error("Auth state change error:", error);
              update((s) => ({
                ...s,
                loading: false,
                error: mapAuthError(error),
              }));
            },
          );

          initialized = true;
          return services;
        } catch (err) {
          clearTimeout(safetyTimeout);
          console.error("Error inicializando Firebase Auth:", err);
          update((s) => ({
            ...s,
            loading: false,
            error: "No se pudo inicializar el servicio de autenticación.",
          }));
          initPromise = null;
          return null;
        }
      })();
    }

    return initPromise;
  }

  return {
    subscribe,

    /**
     * Inicializa Firebase Auth en segundo plano SOLO si el usuario ya tenía
     * sincronización activada previamente o vuelve de un flujo OAuth por redirect.
     */
    initIfNeeded: () => {
      if (shouldAutoInit) {
        ensureInitialized();
      }
    },

    signInWithGoogle: async () => {
      update((s) => ({ ...s, error: null }));
      const services = await ensureInitialized();
      if (!services) {
        const msg =
          "La sincronización en la nube no está configurada en este entorno.";
        update((s) => ({ ...s, error: msg }));
        throw new Error(msg);
      }

      const { auth, googleProvider, authMod } = services;
      try {
        const result = await authMod.signInWithPopup(auth, googleProvider);
        writeStorage(CLOUD_ENABLED_FLAG, "1");
        return result.user;
      } catch (err) {
        if (
          err?.code === "auth/internal-error" ||
          err?.code === "auth/popup-blocked" ||
          err?.message?.includes("internal-error")
        ) {
          try {
            setPendingRedirect(true);
            await authMod.signInWithRedirect(auth, googleProvider);
            return null;
          } catch (redirectErr) {
            setPendingRedirect(false);
            console.error("Redirect sign-in error:", redirectErr);
            const msg = mapAuthError(redirectErr);
            update((s) => ({ ...s, error: msg }));
            throw new Error(msg);
          }
        }

        const msg = mapAuthError(err);
        update((s) => ({ ...s, error: msg }));
        throw new Error(msg);
      }
    },

    logout: async () => {
      const services = await getFirebaseServices();
      removeStorage(CLOUD_ENABLED_FLAG);
      setPendingRedirect(false);
      if (!services) {
        set({
          user: null,
          loading: false,
          error: null,
          configured: isFirebaseConfigured(),
        });
        return;
      }
      try {
        await services.authMod.signOut(services.auth);
      } catch (err) {
        console.error("Error signing out:", err);
        const msg = "No se pudo cerrar la sesión correctamente.";
        update((s) => ({ ...s, error: msg }));
        throw new Error(msg);
      }
    },

    destroy: () => {
      if (unsubscribeAuth) {
        unsubscribeAuth();
        unsubscribeAuth = null;
      }
      initialized = false;
      initPromise = null;
    },
  };
}

export const authStore = createAuthStore();
