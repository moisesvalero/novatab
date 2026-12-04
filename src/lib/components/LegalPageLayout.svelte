<script>
  import { ArrowLeft } from "@lucide/svelte";

  let {
    title,
    pageTitle,
    description,
    canonicalPath,
    updatedAt,
    icon,
    children,
  } = $props();
</script>

<svelte:head>
  <title>{pageTitle}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href="https://start.moisesvalero.es{canonicalPath}" />
  <meta property="og:title" content={pageTitle} />
  <meta property="og:description" content={description} />
  <meta
    property="og:url"
    content="https://start.moisesvalero.es{canonicalPath}"
  />
</svelte:head>

<main class="legal-container">
  <div class="legal-card glass-card">
    <a href="/" class="back-link">
      <ArrowLeft size={16} aria-hidden="true" />
      <span>Volver a NovaTab</span>
    </a>

    <header class="legal-header">
      {#if icon}
        <div class="icon-wrap" aria-hidden="true">
          {@render icon()}
        </div>
      {/if}
      <h1>{title}</h1>
      <p class="subtitle">Última actualización: {updatedAt}</p>
    </header>

    <article class="legal-content">
      {@render children?.()}
    </article>
  </div>
</main>

<style>
  .legal-container {
    min-height: 100dvh;
    padding: 40px 20px;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    background: #080c14;
  }

  .legal-card {
    max-width: 760px;
    width: 100%;
    padding: 36px;
    border-radius: 20px;
    color: rgba(255, 255, 255, 0.92);
    line-height: 1.7;
  }

  .back-link {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #38bdf8;
    font-size: 0.9rem;
    font-weight: 500;
    margin-bottom: 24px;
    min-height: 36px;
    transition: color 0.2s ease;
  }

  @media (prefers-reduced-motion: no-preference) {
    .back-link {
      transition:
        transform 0.2s ease,
        color 0.2s ease;
    }

    .back-link:hover {
      transform: translateX(-3px);
    }
  }

  .back-link:hover {
    color: #7dd3fc;
  }

  .legal-header {
    margin-bottom: 28px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.14);
    padding-bottom: 20px;
  }

  .icon-wrap {
    margin-bottom: 12px;
  }

  h1 {
    font-size: 1.8rem;
    font-weight: 700;
    color: #ffffff;
    margin-bottom: 6px;
  }

  .subtitle {
    font-size: 0.88rem;
    color: rgba(255, 255, 255, 0.72);
  }

  .legal-content :global(section) {
    margin-bottom: 24px;
  }

  .legal-content :global(h2) {
    font-size: 1.15rem;
    font-weight: 600;
    color: #38bdf8;
    margin-bottom: 8px;
  }

  .legal-content :global(p) {
    margin-bottom: 10px;
    font-size: 0.95rem;
  }

  .legal-content :global(ul) {
    padding-left: 20px;
    margin-bottom: 12px;
    font-size: 0.95rem;
  }

  .legal-content :global(li) {
    margin-bottom: 6px;
  }

  .legal-content :global(.text-link) {
    color: #38bdf8;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .legal-content :global(.text-link:hover) {
    color: #7dd3fc;
  }

  @media (max-width: 640px) {
    .legal-container {
      padding: 20px 14px;
    }

    .legal-card {
      padding: 24px 20px;
    }
  }
</style>
