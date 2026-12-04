import { env } from "$env/dynamic/public";

function getFirebaseConfig() {
  return {
    apiKey: env.PUBLIC_FIREBASE_API_KEY,
    authDomain: env.PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: env.PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: env.PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.PUBLIC_FIREBASE_APP_ID,
    measurementId: env.PUBLIC_FIREBASE_MEASUREMENT_ID,
  };
}

/**
 * Indica si las variables mínimas de Firebase están disponibles en el entorno.
 * Permite usar NovaTab en modo 100% local aunque no se haya configurado Firebase.
 */
export function isFirebaseConfigured() {
  const cfg = getFirebaseConfig();
  return Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId);
}

let servicesPromise = null;

/**
 * Carga e inicializa Firebase App, Auth y Firestore de forma diferida (lazy import)
 * únicamente en el navegador cuando realmente se necesita sincronización en la nube.
 */
export async function getFirebaseServices() {
  if (typeof window === "undefined") {
    return null;
  }

  if (!isFirebaseConfigured()) {
    return null;
  }

  if (!servicesPromise) {
    servicesPromise = (async () => {
      const [appMod, authMod, firestoreMod] = await Promise.all([
        import("firebase/app"),
        import("firebase/auth"),
        import("firebase/firestore"),
      ]);

      const cfg = getFirebaseConfig();
      const app = appMod.getApps().length
        ? appMod.getApp()
        : appMod.initializeApp(cfg);
      const auth = authMod.getAuth(app);
      const db = firestoreMod.getFirestore(app);
      const googleProvider = new authMod.GoogleAuthProvider();

      return {
        app,
        auth,
        db,
        googleProvider,
        authMod,
        firestoreMod,
      };
    })().catch((err) => {
      servicesPromise = null;
      throw err;
    });
  }

  return servicesPromise;
}
