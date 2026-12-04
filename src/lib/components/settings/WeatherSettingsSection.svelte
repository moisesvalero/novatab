<script>
  import { onDestroy } from "svelte";
  import { settingsStore } from "$lib/stores/settingsStore";
  import { weatherStore } from "$lib/stores/weatherStore";
  import { searchCities } from "$lib/utils/weather";
  import { MapPin, Locate, Loader2 } from "@lucide/svelte";

  let settings = $derived($settingsStore);
  let weatherState = $derived($weatherStore);

  let citySearchQuery = $state("");
  let citySearchResults = $state([]);
  let isSearchingCity = $state(false);
  let searchDebounce;
  let searchAbortController = null;

  function cancelPendingSearch() {
    clearTimeout(searchDebounce);
    if (searchAbortController) {
      searchAbortController.abort();
      searchAbortController = null;
    }
  }

  function handleCitySearchInput(e) {
    const val = e.currentTarget.value;
    citySearchQuery = val;
    cancelPendingSearch();

    const trimmed = val.trim();
    if (trimmed.length < 2) {
      citySearchResults = [];
      isSearchingCity = false;
      return;
    }

    isSearchingCity = true;
    searchDebounce = setTimeout(async () => {
      const controller = new AbortController();
      searchAbortController = controller;
      const results = await searchCities(trimmed, {
        signal: controller.signal,
      });
      if (
        searchAbortController === controller &&
        citySearchQuery.trim() === trimmed
      ) {
        citySearchResults = results;
        isSearchingCity = false;
      }
    }, 350);
  }

  function selectCity(city) {
    cancelPendingSearch();
    weatherStore.setCity(city);
    citySearchQuery = "";
    citySearchResults = [];
    isSearchingCity = false;
  }

  function handleDetectLocation() {
    weatherStore.requestGeolocation();
  }

  onDestroy(() => {
    cancelPendingSearch();
  });
</script>

<section class="section">
  <h3>Clima y Ubicación</h3>

  <div class="row">
    <label for="weatherUnit">Unidad de Temperatura</label>
    <select
      id="weatherUnit"
      value={settings.weatherUnit}
      onchange={(e) =>
        settingsStore.patch({ weatherUnit: e.currentTarget.value })}
    >
      <option value="celsius">Celsius (°C)</option>
      <option value="fahrenheit">Fahrenheit (°F)</option>
    </select>
  </div>

  <div class="location-status-card">
    <div class="loc-badge-row">
      <MapPin size={16} class="loc-icon" aria-hidden="true" />
      <span class="loc-name">
        {weatherState.location?.city || "Detectando..."}
        {#if weatherState.location?.country}
          <span class="loc-country">({weatherState.location.country})</span>
        {/if}
      </span>
      <span class="mode-tag {weatherState.location?.mode || 'default'}">
        {#if weatherState.location?.mode === "auto"}
          Auto / GPS
        {:else if weatherState.location?.mode === "manual"}
          Manual
        {:else}
          Automático
        {/if}
      </span>
    </div>

    <p class="loc-description">
      {#if weatherState.location?.mode === "auto"}
        Ubicación guardada automáticamente. NovaTab no volverá a solicitar
        permisos en cada pestaña.
      {:else if weatherState.location?.mode === "manual"}
        Ciudad fijada manualmente. Las predicciones se actualizan para esta
        ubicación.
      {:else}
        Ubicación por defecto. Puedes elegir otra ciudad o pulsar detectar
        ubicación.
      {/if}
    </p>

    {#if weatherState.error}
      <p class="loc-error" role="alert">{weatherState.error}</p>
    {/if}
  </div>

  <button
    type="button"
    class="btn-primary-action loc-btn"
    onclick={handleDetectLocation}
    disabled={weatherState.isLocating}
  >
    {#if weatherState.isLocating}
      <Loader2 size={16} class="spin" aria-hidden="true" />
      <span>Detectando coordenadas...</span>
    {:else}
      <Locate size={16} aria-hidden="true" />
      <span>Detectar mi ubicación actual</span>
    {/if}
  </button>

  <div class="row">
    <label for="citySearch">O buscar otra ciudad</label>
    <div class="city-search-box">
      <input
        id="citySearch"
        type="text"
        placeholder="Ej. Valencia, Barcelona, Sevilla..."
        value={citySearchQuery}
        oninput={handleCitySearchInput}
        autocomplete="off"
      />
      {#if isSearchingCity}
        <div class="city-search-spinner" aria-hidden="true">
          <Loader2 size={15} class="spin" />
        </div>
      {/if}
    </div>

    {#if citySearchResults.length > 0}
      <ul class="city-suggestions animate-fade-in">
        {#each citySearchResults as cityResult (`${cityResult.latitude},${cityResult.longitude}`)}
          <li>
            <button
              type="button"
              class="city-suggest-item"
              onclick={() => selectCity(cityResult)}
            >
              <MapPin size={14} aria-hidden="true" />
              <div class="city-suggest-info">
                <span class="city-suggest-name">{cityResult.name}</span>
                <span class="city-suggest-sub">
                  {[cityResult.admin1, cityResult.country]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </div>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>

<style>
  h3 {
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

  select option {
    background: #0f172a;
    color: #ffffff;
  }

  .location-status-card {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 12px;
    padding: 12px 14px;
    margin-bottom: 12px;
  }

  .loc-badge-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  :global(.loc-icon) {
    color: #38bdf8;
    flex-shrink: 0;
  }

  .loc-name {
    font-size: 0.95rem;
    font-weight: 600;
    color: #ffffff;
    display: flex;
    align-items: center;
    gap: 4px;
    flex: 1;
    min-width: 0;
    flex-wrap: wrap;
  }

  .loc-country {
    font-size: 0.8rem;
    font-weight: 400;
    color: rgba(255, 255, 255, 0.72);
  }

  .mode-tag {
    font-size: 0.72rem;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 999px;
    letter-spacing: 0.03em;
    text-transform: uppercase;
  }

  .mode-tag.auto {
    background: rgba(34, 197, 94, 0.2);
    color: #4ade80;
    border: 1px solid rgba(34, 197, 94, 0.3);
  }

  .mode-tag.manual {
    background: rgba(56, 189, 248, 0.2);
    color: #38bdf8;
    border: 1px solid rgba(56, 189, 248, 0.3);
  }

  .mode-tag.default {
    background: rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.16);
  }

  .loc-description {
    font-size: 0.78rem;
    color: rgba(255, 255, 255, 0.74);
    margin-top: 6px;
    line-height: 1.35;
  }

  .loc-error {
    font-size: 0.8rem;
    color: #fca5a5;
    margin-top: 6px;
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
    margin-bottom: 14px;
    transition: background-color 0.2s ease;
  }

  .btn-primary-action:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.22);
  }

  .loc-btn:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  .city-search-box {
    position: relative;
    width: 100%;
  }

  .city-search-spinner {
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    color: #38bdf8;
    display: flex;
    align-items: center;
  }

  .city-suggestions {
    list-style: none;
    margin: 6px 0 0;
    padding: 4px;
    background: rgba(15, 23, 42, 0.96);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 10px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
    max-height: 200px;
    overflow-y: auto;
  }

  .city-suggest-item {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    background: transparent;
    border-radius: 8px;
    color: rgba(255, 255, 255, 0.88);
    text-align: left;
    transition: background-color 0.15s ease;
  }

  .city-suggest-item:hover {
    background: rgba(56, 189, 248, 0.15);
    color: #ffffff;
  }

  .city-suggest-info {
    display: flex;
    flex-direction: column;
  }

  .city-suggest-name {
    font-size: 0.88rem;
    font-weight: 500;
  }

  .city-suggest-sub {
    font-size: 0.76rem;
    color: rgba(255, 255, 255, 0.72);
  }

  :global(.spin) {
    animation: spin 1s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.spin) {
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
