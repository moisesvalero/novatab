<script>
  import { authStore } from "$lib/firebase/authStore";
  import { syncService, syncStatus } from "$lib/firebase/syncService";
  import {
    Loader2,
    RefreshCw,
    Check,
    CircleAlert,
    Cloud,
    CloudOff,
    LogOut,
    Trash2,
  } from "@lucide/svelte";

  let authState = $derived($authStore);
  let syncState = $derived($syncStatus);
  let authActionLoading = $state(false);
  let authErrorMsg = $state("");
  let avatarBroken = $state(false);
  let confirmingCloudDelete = $state(false);
  let cloudDeleteMsg = $state("");

  let visibleError = $derived(authErrorMsg || authState?.error || "");

  $effect(() => {
    // Resetear fallback del avatar cuando cambie la foto de usuario
    void authState?.user?.photoURL;
    avatarBroken = false;
  });

  async function handleGoogleLogin() {
    authErrorMsg = "";
    cloudDeleteMsg = "";
    authActionLoading = true;
    try {
      await authStore.signInWithGoogle();
    } catch (err) {
      authErrorMsg = err.message || "Error al iniciar sesión.";
    } finally {
      authActionLoading = false;
    }
  }

  async function handleLogout() {
    authErrorMsg = "";
    confirmingCloudDelete = false;
    authActionLoading = true;
    try {
      await authStore.logout();
    } catch (err) {
      authErrorMsg = err.message || "Error al cerrar sesión.";
    } finally {
      authActionLoading = false;
    }
  }

  async function handleForceSync() {
    cloudDeleteMsg = "";
    await syncService.forcePush();
  }

  async function handleConfirmCloudDelete() {
    authErrorMsg = "";
    authActionLoading = true;
    try {
      await syncService.deleteCloudData();
      await authStore.logout();
      confirmingCloudDelete = false;
      cloudDeleteMsg = "Copia en la nube eliminada y sesión cerrada.";
    } catch {
      authErrorMsg = "No se pudo eliminar la copia en la nube.";
    } finally {
      authActionLoading = false;
    }
  }
</script>

<section class="section auth-section">
  <div class="section-header-row">
    <h3>Sincronización en la Nube</h3>
    <span class="badge-free">Opcional</span>
  </div>
  <p class="section-desc">
    Sincroniza tus marcadores, fondos, notas, clima y configuración en todos tus
    navegadores y dispositivos.
  </p>

  {#if !authState?.configured}
    <div class="sync-status-bar idle" role="status">
      <CloudOff size={14} aria-hidden="true" />
      <span>Modo 100% local (sincronización en la nube no configurada).</span>
    </div>
  {:else if authState?.loading}
    <div class="auth-loading-box" role="status" aria-live="polite">
      <Loader2 size={18} class="spin-icon" aria-hidden="true" />
      <span>Comprobando sesión...</span>
    </div>
  {:else if authState?.user}
    <div class="user-profile-card">
      {#if authState.user.photoURL && !avatarBroken}
        <img
          src={authState.user.photoURL}
          alt={authState.user.displayName || "Avatar"}
          class="user-avatar"
          referrerpolicy="no-referrer"
          onerror={() => {
            avatarBroken = true;
          }}
        />
      {:else}
        <div class="user-avatar-placeholder" aria-hidden="true">
          {(authState.user.displayName ||
            authState.user.email ||
            "U")[0].toUpperCase()}
        </div>
      {/if}
      <div class="user-info">
        <span class="user-name">{authState.user.displayName || "Usuario"}</span>
        <span class="user-email">{authState.user.email}</span>
      </div>
    </div>

    <div
      class="sync-status-bar {syncState?.status || 'idle'}"
      role="status"
      aria-live="polite"
    >
      {#if syncState?.status === "syncing"}
        <RefreshCw size={14} class="spin-icon" aria-hidden="true" />
        <span>Sincronizando cambios con la nube...</span>
      {:else if syncState?.status === "synced"}
        <Check size={14} aria-hidden="true" />
        <span>Todo sincronizado en la nube</span>
      {:else if syncState?.status === "offline"}
        <CloudOff size={14} aria-hidden="true" />
        <span>{syncState?.error || "Sin conexión con la nube"}</span>
      {:else if syncState?.status === "error"}
        <CircleAlert size={14} aria-hidden="true" />
        <span>{syncState?.error || "Error de sincronización"}</span>
      {:else}
        <Cloud size={14} aria-hidden="true" />
        <span>Conectado a Firebase</span>
      {/if}
    </div>

    <div class="auth-actions-row">
      <button
        type="button"
        class="btn-sync-action"
        onclick={handleForceSync}
        title="Forzar subida de datos a la nube"
      >
        <RefreshCw size={14} aria-hidden="true" /> Sincronizar Ahora
      </button>
      <button
        type="button"
        class="btn-logout-action"
        onclick={handleLogout}
        disabled={authActionLoading}
      >
        <LogOut size={14} aria-hidden="true" /> Salir
      </button>
    </div>

    {#if confirmingCloudDelete}
      <div class="cloud-delete-confirm" role="alert">
        <p>¿Eliminar todos tus datos guardados en Firestore y cerrar sesión?</p>
        <div class="confirm-row">
          <button
            type="button"
            class="btn-cancel-sm"
            onclick={() => {
              confirmingCloudDelete = false;
            }}
            disabled={authActionLoading}
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn-danger-sm"
            onclick={handleConfirmCloudDelete}
            disabled={authActionLoading}
          >
            Sí, eliminar copia
          </button>
        </div>
      </div>
    {:else}
      <button
        type="button"
        class="btn-cloud-delete"
        onclick={() => {
          confirmingCloudDelete = true;
        }}
        disabled={authActionLoading}
      >
        <Trash2 size={13} aria-hidden="true" /> Eliminar copia en la nube
      </button>
    {/if}
  {:else}
    <div class="login-prompt-box">
      <p class="login-pitch">
        Guarda tus datos en la nube y accede a tu NovaTab desde cualquier
        ordenador o móvil.
      </p>
      <button
        type="button"
        class="btn-google-login"
        onclick={handleGoogleLogin}
        disabled={authActionLoading}
      >
        {#if authActionLoading}
          <Loader2 size={16} class="spin-icon" aria-hidden="true" />
          <span>Conectando...</span>
        {:else}
          <svg
            class="google-icon"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Iniciar sesión con Google</span>
        {/if}
      </button>
    </div>
  {/if}

  {#if visibleError}
    <div class="auth-error-banner animate-fade-in" role="alert">
      <CircleAlert size={14} aria-hidden="true" />
      <span>{visibleError}</span>
    </div>
  {/if}

  {#if cloudDeleteMsg}
    <div class="sync-status-bar synced" role="status">
      <Check size={14} aria-hidden="true" />
      <span>{cloudDeleteMsg}</span>
    </div>
  {/if}
</section>

<style>
  .auth-section {
    background: rgba(30, 41, 59, 0.55);
    border: 1px solid rgba(56, 189, 248, 0.22);
    border-radius: 14px;
    padding: 16px;
  }

  .section-header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
  }

  h3 {
    font-size: 0.9rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #38bdf8;
    margin: 0;
  }

  .section-desc {
    font-size: 0.82rem;
    color: rgba(255, 255, 255, 0.74);
    margin: 0 0 12px 0;
    line-height: 1.45;
  }

  .badge-free {
    font-size: 0.72rem;
    font-weight: 600;
    text-transform: uppercase;
    padding: 2px 8px;
    border-radius: 20px;
    background: rgba(56, 189, 248, 0.15);
    color: #38bdf8;
    border: 1px solid rgba(56, 189, 248, 0.3);
  }

  .login-pitch {
    font-size: 0.82rem;
    color: rgba(255, 255, 255, 0.76);
    margin-bottom: 10px;
    line-height: 1.4;
  }

  .btn-google-login {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    background: #ffffff;
    color: #1f2937;
    border: none;
    border-radius: 10px;
    padding: 11px 16px;
    font-size: 0.92rem;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    transition: background-color 0.2s ease;
  }

  .btn-google-login:hover:not(:disabled) {
    background: #f1f5f9;
  }

  .btn-google-login:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }

  .user-profile-card {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px;
    background: rgba(15, 23, 42, 0.6);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 10px;
    margin: 10px 0;
  }

  .user-avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid #38bdf8;
    flex-shrink: 0;
  }

  .user-avatar-placeholder {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: #38bdf8;
    color: #0f172a;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.1rem;
    flex-shrink: 0;
  }

  .user-info {
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .user-name {
    font-size: 0.9rem;
    font-weight: 600;
    color: #ffffff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .user-email {
    font-size: 0.78rem;
    color: rgba(255, 255, 255, 0.72);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sync-status-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.78rem;
    padding: 7px 10px;
    border-radius: 8px;
    margin-bottom: 10px;
  }

  .sync-status-bar.synced {
    background: rgba(34, 197, 94, 0.15);
    color: #4ade80;
    border: 1px solid rgba(34, 197, 94, 0.3);
  }

  .sync-status-bar.syncing {
    background: rgba(56, 189, 248, 0.15);
    color: #38bdf8;
    border: 1px solid rgba(56, 189, 248, 0.3);
  }

  .sync-status-bar.offline {
    background: rgba(245, 158, 11, 0.16);
    color: #fcd34d;
    border: 1px solid rgba(245, 158, 11, 0.35);
  }

  .sync-status-bar.error {
    background: rgba(239, 68, 68, 0.15);
    color: #fca5a5;
    border: 1px solid rgba(239, 68, 68, 0.3);
  }

  .sync-status-bar.idle {
    background: rgba(255, 255, 255, 0.06);
    color: rgba(255, 255, 255, 0.78);
  }

  .auth-actions-row {
    display: flex;
    gap: 8px;
  }

  .btn-sync-action {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    background: rgba(56, 189, 248, 0.15);
    color: #38bdf8;
    border: 1px solid rgba(56, 189, 248, 0.3);
    border-radius: 8px;
    padding: 8px;
    font-size: 0.82rem;
    font-weight: 500;
    transition: background-color 0.2s ease;
  }

  .btn-sync-action:hover {
    background: rgba(56, 189, 248, 0.25);
  }

  .btn-logout-action {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    background: rgba(239, 68, 68, 0.15);
    color: #fca5a5;
    border: 1px solid rgba(239, 68, 68, 0.3);
    border-radius: 8px;
    padding: 8px 14px;
    font-size: 0.82rem;
    font-weight: 500;
    transition: background-color 0.2s ease;
  }

  .btn-logout-action:hover:not(:disabled) {
    background: rgba(239, 68, 68, 0.25);
  }

  .btn-cloud-delete {
    margin-top: 10px;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 7px 10px;
    border-radius: 8px;
    font-size: 0.78rem;
    color: rgba(252, 165, 165, 0.88);
    background: transparent;
    border: 1px dashed rgba(239, 68, 68, 0.35);
    transition: background-color 0.2s ease;
  }

  .btn-cloud-delete:hover:not(:disabled) {
    background: rgba(239, 68, 68, 0.14);
  }

  .cloud-delete-confirm {
    margin-top: 10px;
    padding: 10px;
    border-radius: 10px;
    background: rgba(239, 68, 68, 0.16);
    border: 1px solid rgba(239, 68, 68, 0.38);
    font-size: 0.8rem;
    color: #fecaca;
  }

  .confirm-row {
    display: flex;
    gap: 8px;
    margin-top: 8px;
    justify-content: flex-end;
  }

  .btn-cancel-sm,
  .btn-danger-sm {
    padding: 6px 10px;
    border-radius: 7px;
    font-size: 0.78rem;
    font-weight: 600;
  }

  .btn-cancel-sm {
    background: rgba(255, 255, 255, 0.12);
    color: #ffffff;
  }

  .btn-danger-sm {
    background: #dc2626;
    color: #ffffff;
  }

  .auth-loading-box {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 0;
    color: rgba(255, 255, 255, 0.78);
    font-size: 0.85rem;
  }

  .auth-error-banner {
    margin-top: 10px;
    padding: 8px 12px;
    border-radius: 8px;
    background: rgba(239, 68, 68, 0.2);
    border: 1px solid rgba(239, 68, 68, 0.4);
    color: #fca5a5;
    font-size: 0.8rem;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  :global(.spin-icon) {
    animation: spin 1s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.spin-icon) {
      animation-duration: 6s;
    }
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
</style>
