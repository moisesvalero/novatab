<script>
  import { settingsStore } from "$lib/stores/settingsStore";
  import { backgroundStore } from "$lib/stores/backgroundStore";
  import { setupDialogLightDismiss } from "$lib/utils/dialogLightDismiss";
  import CloudSyncSection from "$lib/components/settings/CloudSyncSection.svelte";
  import WeatherSettingsSection from "$lib/components/settings/WeatherSettingsSection.svelte";
  import BookmarksBackupSection from "$lib/components/settings/BookmarksBackupSection.svelte";
  import { X, Settings, Image } from "@lucide/svelte";

  let { isOpen = $bindable(false) } = $props();

  let dialogEl = $state(null);
  let settings = $derived($settingsStore);
  let bg = $derived($backgroundStore);

  const WIDGET_TOGGLES = [
    { key: "search", label: "Buscador web" },
    { key: "clock", label: "Reloj" },
    { key: "greetings", label: "Saludo" },
    { key: "quickLinks", label: "Accesos Directos" },
    { key: "weather", label: "Clima en Vivo" },
    { key: "quotes", label: "Frases del día" },
    { key: "pomodoro", label: "Pomodoro Timer" },
    { key: "notes", label: "Bloc de Notas" },
  ];

  $effect(() => {
    if (!dialogEl) return;
    if (isOpen) {
      if (!dialogEl.open) {
        dialogEl.showModal();
      }
      return setupDialogLightDismiss(dialogEl);
    } else if (dialogEl.open) {
      dialogEl.close();
    }
  });

  function close() {
    isOpen = false;
  }

  function handleDialogClose() {
    isOpen = false;
  }
</script>

<dialog
  bind:this={dialogEl}
  class="drawer-dialog glass-card"
  closedby="any"
  aria-labelledby="settings-title"
  onclose={handleDialogClose}
>
  <div class="drawer-header">
    <div class="title-box">
      <Settings size={20} class="header-icon" aria-hidden="true" />
      <h2 id="settings-title">Ajustes de NovaTab</h2>
    </div>
    <button
      type="button"
      class="btn-close"
      onclick={close}
      aria-label="Cerrar ajustes"
    >
      <X size={20} aria-hidden="true" />
    </button>
  </div>

  <div class="drawer-content">
    <CloudSyncSection />

    <!-- GENERAL SECTION -->
    <section class="section">
      <h3>Personalización Principal</h3>

      <div class="row">
        <label for="userName">Tu Nombre</label>
        <input
          id="userName"
          type="text"
          value={settings.userName}
          maxlength="100"
          oninput={(e) =>
            settingsStore.patch({ userName: e.currentTarget.value })}
          placeholder="Ej: Moisés"
        />
      </div>

      <div class="row">
        <label for="tabTitle">Título de Pestaña</label>
        <input
          id="tabTitle"
          type="text"
          value={settings.tabTitle}
          maxlength="100"
          oninput={(e) =>
            settingsStore.patch({ tabTitle: e.currentTarget.value })}
          placeholder="NovaTab"
        />
      </div>

      <div class="row">
        <label for="searchEngine">Motor de Búsqueda</label>
        <select
          id="searchEngine"
          value={settings.searchEngine}
          onchange={(e) =>
            settingsStore.patch({ searchEngine: e.currentTarget.value })}
        >
          <option value="google">Google (Recomendado)</option>
          <option value="duckduckgo">DuckDuckGo</option>
          <option value="bing">Bing</option>
          <option value="brave">Brave Search</option>
          <option value="yahoo">Yahoo</option>
        </select>
      </div>

      <label class="toggle-item margin-top">
        <span>Abrir búsqueda en nueva pestaña</span>
        <input
          id="searchInNewTab"
          type="checkbox"
          checked={settings.searchInNewTab}
          onchange={(e) =>
            settingsStore.patch({ searchInNewTab: e.currentTarget.checked })}
        />
      </label>
    </section>

    <!-- BACKGROUND SECTION -->
    <section class="section">
      <h3>Fondo de Pantalla</h3>

      <button
        type="button"
        class="btn-primary-action"
        onclick={() => backgroundStore.nextBackground()}
      >
        <Image size={16} aria-hidden="true" /> Cambiar al siguiente fondo
      </button>

      <div class="row">
        <label for="bgFrequency">Frecuencia de Cambio</label>
        <select
          id="bgFrequency"
          value={bg.changeFrequency}
          onchange={(e) => backgroundStore.setFrequency(e.currentTarget.value)}
        >
          <option value="daily">Una foto al día (Recomendado)</option>
          <option value="newtab">En cada pestaña nueva</option>
          <option value="manual">Manual (Solo al hacer clic)</option>
        </select>
      </div>

      <div class="row range-row">
        <label for="bgBlur">Desenfoque (Blur): {bg.blur}px</label>
        <input
          id="bgBlur"
          type="range"
          min="0"
          max="25"
          value={bg.blur}
          oninput={(e) =>
            backgroundStore.setBlur(parseInt(e.currentTarget.value, 10))}
        />
      </div>

      <div class="row range-row">
        <label for="bgDarkness">Oscurecimiento: {bg.darkness}%</label>
        <input
          id="bgDarkness"
          type="range"
          min="0"
          max="80"
          value={bg.darkness}
          oninput={(e) =>
            backgroundStore.setDarkness(parseInt(e.currentTarget.value, 10))}
        />
      </div>
    </section>

    <!-- WIDGET TOGGLES -->
    <section class="section">
      <h3>Visibilidad de Widgets</h3>
      <div class="toggle-grid">
        {#each WIDGET_TOGGLES as widget (widget.key)}
          <label class="toggle-item">
            <span>{widget.label}</span>
            <input
              type="checkbox"
              checked={settings.widgets[widget.key]}
              onchange={() => settingsStore.toggleWidget(widget.key)}
            />
          </label>
        {/each}
      </div>
    </section>

    <!-- CLOCK OPTIONS -->
    <section class="section">
      <h3>Opciones de Reloj</h3>

      <div class="row">
        <label for="clockType">Tipo de Reloj</label>
        <select
          id="clockType"
          value={settings.clockType}
          onchange={(e) =>
            settingsStore.patch({ clockType: e.currentTarget.value })}
        >
          <option value="digital">Digital</option>
          <option value="analog">Analógico</option>
        </select>
      </div>

      <div class="row">
        <label for="clockFormat">Formato de Hora</label>
        <select
          id="clockFormat"
          value={settings.clockFormat}
          onchange={(e) =>
            settingsStore.patch({ clockFormat: e.currentTarget.value })}
        >
          <option value="24h">24 Horas (14:30)</option>
          <option value="12h">12 Horas (2:30 PM)</option>
        </select>
      </div>

      <div class="toggle-grid margin-top">
        <label class="toggle-item">
          <span>Mostrar Segundos</span>
          <input
            type="checkbox"
            checked={settings.showSeconds}
            onchange={(e) =>
              settingsStore.patch({ showSeconds: e.currentTarget.checked })}
          />
        </label>

        <label class="toggle-item">
          <span>Mostrar Fecha</span>
          <input
            type="checkbox"
            checked={settings.showDate}
            onchange={(e) =>
              settingsStore.patch({ showDate: e.currentTarget.checked })}
          />
        </label>
      </div>
    </section>

    <WeatherSettingsSection />

    <BookmarksBackupSection />

    <nav class="legal-links" aria-label="Información legal">
      <a href="/privacidad">Privacidad</a>
      <span aria-hidden="true">·</span>
      <a href="/cookies">Cookies</a>
      <span aria-hidden="true">·</span>
      <a href="/aviso-legal">Aviso Legal</a>
    </nav>
  </div>
</dialog>

<style>
  .drawer-dialog {
    margin: 0 0 0 auto;
    width: min(440px, 100vw);
    max-width: none;
    height: 100dvh;
    max-height: 100dvh;
    background: rgba(15, 23, 42, 0.94);
    border: none;
    border-left: 1px solid rgba(255, 255, 255, 0.2);
    color: #ffffff;
    box-shadow: -15px 0 40px rgba(0, 0, 0, 0.5);
    padding: 0;
  }

  .drawer-dialog[open] {
    display: flex;
    flex-direction: column;
  }

  @media (prefers-reduced-motion: no-preference) {
    .drawer-dialog[open] {
      animation: slideInRight 0.28s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
  }

  .drawer-dialog::backdrop {
    background: rgba(0, 0, 0, 0.55);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }

  .drawer-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 24px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    flex-shrink: 0;
  }

  .title-box {
    display: flex;
    align-items: center;
    gap: 10px;
    color: #ffffff;
  }

  .drawer-header h2 {
    font-size: 1.15rem;
    font-weight: 600;
  }

  .btn-close {
    color: rgba(255, 255, 255, 0.72);
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    transition:
      color 0.2s ease,
      background-color 0.2s ease;
  }

  .btn-close:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.1);
  }

  .drawer-content {
    flex: 1;
    overflow-y: auto;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 28px;
  }

  .section h3 {
    font-size: 0.9rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #38bdf8;
    margin-bottom: 14px;
  }

  .row {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 14px;
    width: 100%;
  }

  label {
    font-size: 0.85rem;
    color: rgba(255, 255, 255, 0.88);
    font-weight: 500;
  }

  input[type="text"],
  select {
    width: 100%;
    min-width: 0;
    padding: 10px 14px;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 10px;
    color: #ffffff;
    font-size: 0.92rem;
    transition:
      border-color 0.2s ease,
      background-color 0.2s ease,
      box-shadow 0.2s ease;
  }

  input[type="text"]:focus,
  select:focus {
    border-color: #38bdf8;
    background: rgba(255, 255, 255, 0.14);
    box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2);
  }

  input[type="range"] {
    width: 100%;
    accent-color: #38bdf8;
  }

  select option {
    background: #0f172a;
    color: #ffffff;
  }

  .btn-primary-action {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    padding: 12px;
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.25);
    border-radius: 12px;
    color: #ffffff;
    font-weight: 600;
    font-size: 0.9rem;
    margin-bottom: 16px;
    transition: background-color 0.2s ease;
  }

  .btn-primary-action:hover {
    background: rgba(255, 255, 255, 0.22);
  }

  .toggle-grid {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .toggle-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    background: rgba(255, 255, 255, 0.06);
    border-radius: 10px;
    cursor: pointer;
  }

  .toggle-item input[type="checkbox"] {
    width: 18px;
    height: 18px;
    accent-color: #38bdf8;
  }

  .margin-top {
    margin-top: 10px;
  }

  .legal-links {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding-top: 12px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    font-size: 0.8rem;
    color: rgba(255, 255, 255, 0.72);
  }

  .legal-links a {
    padding: 4px 2px;
    transition: color 0.2s ease;
  }

  .legal-links a:hover {
    color: #38bdf8;
    text-decoration: underline;
  }
</style>
