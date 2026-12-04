<script>
  import { onDestroy } from "svelte";
  import { get } from "svelte/store";
  import { settingsStore } from "$lib/stores/settingsStore";
  import { backgroundStore } from "$lib/stores/backgroundStore";
  import { linksStore, MAX_LINKS } from "$lib/stores/linksStore";
  import { notesStore } from "$lib/stores/notesStore";
  import { weatherStore } from "$lib/stores/weatherStore";
  import { parseBookmarksHtml } from "$lib/utils/bookmarkParser";
  import {
    Upload,
    Download,
    RotateCcw,
    Check,
    CircleAlert,
    FileUp,
  } from "@lucide/svelte";

  let bookmarkFileEl = $state(null);
  let jsonFileEl = $state(null);
  let replaceExistingBookmarks = $state(false);
  let statusBanner = $state(null);
  let confirmingReset = $state(false);
  let statusTimer;

  function showStatus(type, message) {
    statusBanner = { type, message };
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      statusBanner = null;
    }, 6500);
  }

  function triggerBookmarkFileSelect() {
    statusBanner = null;
    bookmarkFileEl?.click();
  }

  function triggerJsonImportSelect() {
    statusBanner = null;
    jsonFileEl?.click();
  }

  function handleBookmarkFileChange(e) {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    e.currentTarget.value = "";

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result;
        if (typeof content !== "string") {
          showStatus("error", "No se pudo leer el archivo seleccionado.");
          return;
        }

        const { bookmarks } = parseBookmarksHtml(content);
        if (bookmarks.length === 0) {
          showStatus(
            "error",
            "No se encontraron marcadores válidos en el archivo HTML.",
          );
          return;
        }

        const result = linksStore.importLinks(bookmarks, {
          replace: replaceExistingBookmarks,
        });

        const extras = [];
        if (result.duplicatesSkipped > 0) {
          extras.push(`${result.duplicatesSkipped} repetidos omitidos`);
        }
        if (result.truncatedCount > 0) {
          extras.push(`límite máximo de ${MAX_LINKS} alcanzado`);
        }
        const suffix = extras.length > 0 ? ` (${extras.join(", ")})` : "";

        showStatus(
          "success",
          `¡${result.addedCount} marcadores importados con éxito${suffix}!`,
        );
      } catch (err) {
        console.error("Error importing bookmarks:", err);
        showStatus(
          "error",
          "Ocurrió un error al procesar el archivo de marcadores.",
        );
      }
    };

    reader.onerror = () => {
      showStatus("error", "Error al abrir el archivo de marcadores.");
    };

    reader.readAsText(file);
  }

  function exportSettings() {
    const weatherState = get(weatherStore);
    const data = {
      version: 2,
      exportedAt: new Date().toISOString(),
      settings: get(settingsStore),
      background: get(backgroundStore),
      links: get(linksStore),
      notes: get(notesStore),
      weatherLocation:
        weatherState.location?.mode !== "default"
          ? weatherState.location
          : null,
    };

    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "novatab_config.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showStatus("success", "Copia de seguridad descargada correctamente.");
  }

  function handleJsonImportChange(e) {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    e.currentTarget.value = "";

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result;
        if (typeof content !== "string") {
          showStatus("error", "No se pudo leer el archivo JSON.");
          return;
        }
        const parsed = JSON.parse(content);
        if (!parsed || typeof parsed !== "object") {
          showStatus(
            "error",
            "El archivo JSON no contiene un respaldo válido.",
          );
          return;
        }

        let applied = false;
        if (parsed.settings && typeof parsed.settings === "object") {
          settingsStore.set(parsed.settings);
          applied = true;
        }
        if (parsed.background && typeof parsed.background === "object") {
          backgroundStore.set(parsed.background);
          applied = true;
        }
        if (Array.isArray(parsed.links)) {
          linksStore.set(parsed.links);
          applied = true;
        }
        if (typeof parsed.notes === "string") {
          notesStore.set(parsed.notes);
          applied = true;
        }
        if (
          parsed.weatherLocation &&
          typeof parsed.weatherLocation === "object"
        ) {
          weatherStore.applyRemoteLocation(parsed.weatherLocation);
          applied = true;
        }

        if (!applied) {
          showStatus(
            "error",
            "El archivo JSON no contiene campos reconocidos de NovaTab.",
          );
          return;
        }

        showStatus(
          "success",
          "Configuración restaurada desde el archivo JSON.",
        );
      } catch {
        showStatus("error", "El archivo seleccionado no es un JSON válido.");
      }
    };

    reader.onerror = () => {
      showStatus("error", "Error al leer el archivo de respaldo.");
    };

    reader.readAsText(file);
  }

  function handleConfirmResetAll() {
    settingsStore.reset();
    backgroundStore.reset();
    linksStore.reset();
    notesStore.reset();
    weatherStore.reset();
    weatherStore.init();
    confirmingReset = false;
    showStatus("success", "Todos los datos locales se han restaurado.");
  }

  onDestroy(() => {
    clearTimeout(statusTimer);
  });
</script>

<section class="section">
  <h3>Importar Marcadores</h3>
  <p class="section-desc">
    Importa tus favoritos exportados desde Chrome, Brave, Firefox, Edge o Safari
    con 1 clic (máx. {MAX_LINKS}).
  </p>

  <input
    type="file"
    accept=".html,.htm"
    bind:this={bookmarkFileEl}
    onchange={handleBookmarkFileChange}
    style="display: none;"
    tabindex="-1"
    aria-hidden="true"
  />

  <button
    type="button"
    class="btn-primary-action"
    onclick={triggerBookmarkFileSelect}
  >
    <Upload size={16} aria-hidden="true" /> Importar Marcadores HTML
  </button>

  <label class="toggle-item small-toggle">
    <span>Reemplazar marcadores existentes</span>
    <input type="checkbox" bind:checked={replaceExistingBookmarks} />
  </label>
</section>

<section class="section footer-actions">
  <h3>Copia de Seguridad y Reinicio</h3>

  <input
    type="file"
    accept=".json,application/json"
    bind:this={jsonFileEl}
    onchange={handleJsonImportChange}
    style="display: none;"
    tabindex="-1"
    aria-hidden="true"
  />

  <div class="backup-row">
    <button type="button" class="btn-sec" onclick={exportSettings}>
      <Download size={15} aria-hidden="true" /> Exportar JSON
    </button>
    <button type="button" class="btn-sec" onclick={triggerJsonImportSelect}>
      <FileUp size={15} aria-hidden="true" /> Importar JSON
    </button>
  </div>

  {#if confirmingReset}
    <div class="reset-confirm-box" role="alert">
      <p>
        Esto restaurará ajustes, fondo, accesos directos, notas y ubicación del
        clima a sus valores iniciales. ¿Continuar?
      </p>
      <div class="confirm-actions">
        <button
          type="button"
          class="btn-sec-sm"
          onclick={() => {
            confirmingReset = false;
          }}
        >
          Cancelar
        </button>
        <button
          type="button"
          class="btn-danger-sm"
          onclick={handleConfirmResetAll}
        >
          Sí, restaurar todo
        </button>
      </div>
    </div>
  {:else}
    <button
      type="button"
      class="btn-reset"
      onclick={() => {
        confirmingReset = true;
      }}
    >
      <RotateCcw size={15} aria-hidden="true" /> Restaurar Por Defecto
    </button>
  {/if}

  {#if statusBanner}
    <div
      class="status-banner {statusBanner.type} animate-fade-in"
      role={statusBanner.type === "error" ? "alert" : "status"}
      aria-live="polite"
    >
      {#if statusBanner.type === "success"}
        <Check size={16} class="banner-icon" aria-hidden="true" />
      {:else}
        <CircleAlert size={16} class="banner-icon" aria-hidden="true" />
      {/if}
      <span>{statusBanner.message}</span>
    </div>
  {/if}
</section>

<style>
  h3 {
    font-size: 0.9rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #38bdf8;
    margin-bottom: 12px;
  }

  .section-desc {
    font-size: 0.82rem;
    color: rgba(255, 255, 255, 0.74);
    margin: -4px 0 14px 0;
    line-height: 1.45;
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
    margin-bottom: 12px;
    transition: background-color 0.2s ease;
  }

  .btn-primary-action:hover {
    background: rgba(255, 255, 255, 0.22);
  }

  .toggle-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    background: rgba(255, 255, 255, 0.06);
    border-radius: 10px;
    cursor: pointer;
    font-size: 0.84rem;
    color: rgba(255, 255, 255, 0.88);
  }

  .toggle-item input[type="checkbox"] {
    width: 18px;
    height: 18px;
    accent-color: #38bdf8;
  }

  .footer-actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-top: 16px;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
  }

  .backup-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .btn-sec,
  .btn-reset {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 10px;
    border-radius: 10px;
    font-size: 0.86rem;
    font-weight: 500;
    transition: background-color 0.2s ease;
  }

  .btn-sec {
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
  }

  .btn-sec:hover {
    background: rgba(255, 255, 255, 0.18);
  }

  .btn-reset {
    background: rgba(239, 68, 68, 0.15);
    color: #fca5a5;
    border: 1px solid rgba(239, 68, 68, 0.35);
  }

  .btn-reset:hover {
    background: rgba(239, 68, 68, 0.26);
  }

  .reset-confirm-box {
    padding: 12px;
    border-radius: 10px;
    background: rgba(239, 68, 68, 0.16);
    border: 1px solid rgba(239, 68, 68, 0.4);
    color: #fecaca;
    font-size: 0.82rem;
    line-height: 1.45;
  }

  .confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 10px;
  }

  .btn-sec-sm,
  .btn-danger-sm {
    padding: 7px 12px;
    border-radius: 8px;
    font-size: 0.8rem;
    font-weight: 600;
  }

  .btn-sec-sm {
    background: rgba(255, 255, 255, 0.14);
    color: #ffffff;
  }

  .btn-danger-sm {
    background: #dc2626;
    color: #ffffff;
  }

  .status-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 10px;
    margin-top: 4px;
    font-size: 0.84rem;
    line-height: 1.4;
  }

  .status-banner.success {
    background: rgba(34, 197, 94, 0.16);
    border: 1px solid rgba(34, 197, 94, 0.35);
    color: #4ade80;
  }

  .status-banner.error {
    background: rgba(239, 68, 68, 0.16);
    border: 1px solid rgba(239, 68, 68, 0.35);
    color: #fca5a5;
  }

  :global(.banner-icon) {
    flex-shrink: 0;
  }
</style>
