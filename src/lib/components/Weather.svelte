<script>
  import { onMount } from "svelte";
  import { weatherStore } from "$lib/stores/weatherStore";
  import { settingsStore } from "$lib/stores/settingsStore";
  import { formatTemperature } from "$lib/utils/weather";
  import {
    Sun,
    Cloud,
    CloudSun,
    CloudRain,
    CloudDrizzle,
    CloudLightning,
    Snowflake,
    CloudFog,
  } from "@lucide/svelte";

  let weather = $derived($weatherStore.weather);
  let loading = $derived($weatherStore.loading && !$weatherStore.weather);
  let weatherCity = $derived($weatherStore.location?.city || "");
  let weatherUnit = $derived($settingsStore.weatherUnit);

  onMount(() => {
    weatherStore.init();
  });
</script>

{#if !loading && weather}
  <div
    class="weather-widget animate-fade-in"
    title="{weather.desc}{weatherCity ? ` en ${weatherCity}` : ''}"
  >
    <div class="weather-icon-box" aria-hidden="true">
      {#if weather.icon === "Sun"}
        <Sun size={20} class="sun-icon" />
      {:else if weather.icon === "CloudSun" || weather.icon === "SunCloud"}
        <CloudSun size={20} class="cloud-sun-icon" />
      {:else if weather.icon === "CloudRain"}
        <CloudRain size={20} class="rain-icon" />
      {:else if weather.icon === "CloudDrizzle"}
        <CloudDrizzle size={20} class="drizzle-icon" />
      {:else if weather.icon === "CloudLightning"}
        <CloudLightning size={20} class="lightning-icon" />
      {:else if weather.icon === "Snowflake"}
        <Snowflake size={20} class="snow-icon" />
      {:else if weather.icon === "CloudFog"}
        <CloudFog size={20} class="fog-icon" />
      {:else}
        <Cloud size={20} class="cloud-icon" />
      {/if}
    </div>

    <div class="weather-info">
      <span class="temp">{formatTemperature(weather.temp, weatherUnit)}</span>
      <span class="desc">{weather.desc}</span>
    </div>
  </div>
{/if}

<style>
  .weather-widget {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    background: rgba(255, 255, 255, 0.12);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 9999px;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
    margin-bottom: 1.4rem;
    transition: background-color 0.2s ease;
  }

  @media (prefers-reduced-motion: no-preference) {
    .weather-widget {
      transition:
        background-color 0.2s ease,
        transform 0.2s ease;
    }

    .weather-widget:hover {
      transform: scale(1.02);
    }
  }

  .weather-widget:hover {
    background: rgba(255, 255, 255, 0.2);
  }

  .weather-icon-box {
    display: flex;
    align-items: center;
    justify-content: center;
    color: #facc15;
  }

  .weather-info {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }

  .temp {
    font-size: 1rem;
    font-weight: 700;
    color: #ffffff;
  }

  .desc {
    font-size: 0.82rem;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.85);
  }
</style>
