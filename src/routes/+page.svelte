<script>
  import { settingsStore } from "$lib/stores/settingsStore";
  import { backgroundStore } from "$lib/stores/backgroundStore";
  import { authStore } from "$lib/firebase/authStore";
  import { syncStatus } from "$lib/firebase/syncService";

  import Background from "$lib/components/Background.svelte";
  import Clock from "$lib/components/Clock.svelte";
  import Greetings from "$lib/components/Greetings.svelte";
  import Weather from "$lib/components/Weather.svelte";
  import SearchBar from "$lib/components/SearchBar.svelte";
  import QuickLinks from "$lib/components/QuickLinks.svelte";
  import Quotes from "$lib/components/Quotes.svelte";
  import Pomodoro from "$lib/components/Pomodoro.svelte";
  import Notes from "$lib/components/Notes.svelte";
  import SettingsDrawer from "$lib/components/SettingsDrawer.svelte";

  import { Settings, Image } from "@lucide/svelte";

  const HOME_JSON_LD_TAG =
    '<script type="application/ld+json">' +
    JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": "https://start.moisesvalero.es/#website",
          url: "https://start.moisesvalero.es",
          name: "NovaTab",
          description:
            "Startpage minimalista e hiperrápida inspirada en Bonjourr con buscador central, fondos HD y clima.",
          inLanguage: "es",
          publisher: {
            "@type": "Person",
            name: "Moisés Valero",
            url: "https://moisesvalero.es",
          },
        },
        {
          "@type": "WebApplication",
          "@id": "https://start.moisesvalero.es/#app",
          url: "https://start.moisesvalero.es",
          name: "NovaTab",
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "All",
          browserRequirements: "Requires JavaScript. Requires HTML5.",
          description:
            "Startpage y nueva pestaña minimalista para navegadores web.",
          image: "https://start.moisesvalero.es/og-preview.png",
          screenshot: "https://start.moisesvalero.es/og-preview.png",
          author: {
            "@type": "Person",
            name: "Moisés Valero",
            url: "https://moisesvalero.es",
            email: "contacto@moisesvalero.es",
          },
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "EUR",
          },
        },
      ],
    }) +
    "</" +
    "script>";

  let isSettingsOpen = $state(false);
  let widgets = $derived($settingsStore.widgets);
  let authState = $derived($authStore);
  let syncState = $derived($syncStatus);

  function toggleSettings() {
    isSettingsOpen = !isSettingsOpen;
  }

  function handleNextBg() {
    backgroundStore.nextBackground();
  }
</script>

<svelte:head>
  <meta
    name="description"
    content="NovaTab es una Startpage minimalista e hiperrápida inspirada en Bonjourr. Fondos HD de Unsplash, buscador central en tiempo real, clima en vivo y accesos directos."
  />
  <meta
    name="keywords"
    content="startpage, nueva pestaña, new tab, minimalista, bonjourr alternativa, google search, unsplash fondos, clima, productividad"
  />
  <link rel="canonical" href="https://start.moisesvalero.es" />
  <link rel="alternate" hreflang="es" href="https://start.moisesvalero.es" />
  <link
    rel="alternate"
    hreflang="x-default"
    href="https://start.moisesvalero.es"
  />
  <meta property="og:url" content="https://start.moisesvalero.es" />
  <meta
    property="og:title"
    content="NovaTab — Startpage & Nueva Pestaña Minimalista"
  />
  <meta
    property="og:description"
    content="Startpage minimalista e hiperrápida inspirada en Bonjourr. Fondos HD de Unsplash, buscador central, clima en vivo y accesos directos personalizables."
  />
  <meta
    name="twitter:title"
    content="NovaTab — Startpage & Nueva Pestaña Minimalista"
  />
  <meta
    name="twitter:description"
    content="Startpage minimalista e hiperrápida inspirada en Bonjourr. Fondos HD de Unsplash, buscador central, clima en vivo y accesos directos personalizables."
  />
  {@html HOME_JSON_LD_TAG}
</svelte:head>

<main class="page-main">
  <h1 class="sr-only">NovaTab — Startpage &amp; Nueva Pestaña Minimalista</h1>

  <!-- Dynamic Background -->
  <Background />

  <!-- Central Interface Content (SSR-ready para LCP inmediato) -->
  <div class="content-wrapper">
    {#if widgets.clock}
      <Clock />
    {/if}

    {#if widgets.greetings}
      <Greetings />
    {:else if widgets.weather}
      <Weather />
    {/if}

    {#if widgets.search}
      <SearchBar />
    {/if}

    {#if widgets.quickLinks}
      <QuickLinks />
    {/if}

    {#if widgets.quotes}
      <Quotes />
    {/if}

    {#if widgets.pomodoro}
      <Pomodoro />
    {/if}

    {#if widgets.notes}
      <Notes />
    {/if}
  </div>

  <!-- Floating Quick Actions -->
  <div class="floating-controls">
    <button
      type="button"
      class="float-btn glass-panel"
      onclick={handleNextBg}
      title="Cambiar fondo de pantalla"
      aria-label="Cambiar fondo de pantalla"
    >
      <Image size={15} aria-hidden="true" />
    </button>

    <button
      type="button"
      class="float-btn glass-panel relative-btn"
      onclick={toggleSettings}
      title={authState?.user
        ? `Conectado como ${authState.user.email || "usuario"} (${syncState?.status || "listo"})`
        : "Ajustes de NovaTab"}
      aria-label={authState?.user
        ? `Ajustes de NovaTab. Conectado como ${authState.user.email || "usuario"}`
        : "Ajustes de NovaTab"}
      aria-haspopup="dialog"
      aria-expanded={isSettingsOpen}
    >
      <Settings size={15} aria-hidden="true" />
      {#if authState?.user}
        <span class="sync-dot {syncState?.status || ''}" aria-hidden="true"
        ></span>
      {/if}
    </button>
  </div>

  <!-- Settings Drawer -->
  <SettingsDrawer bind:isOpen={isSettingsOpen} />
</main>

<style>
  .page-main {
    position: relative;
    width: 100%;
    min-height: 100dvh;
    overflow-x: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 24px 20px 76px;
    z-index: 1;
  }

  .content-wrapper {
    width: 100%;
    max-width: 680px;
    margin: auto 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    z-index: 10;
  }

  @media (prefers-reduced-motion: no-preference) {
    .content-wrapper {
      animation: contentReveal 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
  }

  @keyframes contentReveal {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .floating-controls {
    position: fixed;
    bottom: 16px;
    right: 20px;
    display: flex;
    gap: 8px;
    z-index: 20;
  }

  .float-btn {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: rgba(255, 255, 255, 0.88);
    background: rgba(255, 255, 255, 0.12);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid rgba(255, 255, 255, 0.2);
    cursor: pointer;
    transition:
      background-color 0.25s ease,
      color 0.25s ease,
      box-shadow 0.25s ease;
  }

  @media (prefers-reduced-motion: no-preference) {
    .float-btn {
      transition:
        transform 0.3s cubic-bezier(0.16, 1, 0.3, 1),
        background-color 0.25s ease,
        color 0.25s ease,
        box-shadow 0.25s ease;
    }

    .float-btn:hover {
      transform: translateY(-2px) scale(1.08);
    }
  }

  .float-btn:hover {
    background: rgba(255, 255, 255, 0.25);
    color: #ffffff;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  }

  .relative-btn {
    position: relative;
  }

  .sync-dot {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    border: 1.5px solid #0f172a;
  }

  .sync-dot.synced {
    background: #4ade80;
  }

  .sync-dot.syncing {
    background: #38bdf8;
  }

  @media (prefers-reduced-motion: no-preference) {
    .sync-dot.syncing {
      animation: pulse 1.2s infinite;
    }
  }

  .sync-dot.offline {
    background: #fbbf24;
  }

  .sync-dot.error {
    background: #f87171;
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.5;
      transform: scale(1.2);
    }
  }
</style>
