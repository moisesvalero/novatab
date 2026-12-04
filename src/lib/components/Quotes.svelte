<script>
  import { quotesStore } from "$lib/stores/quotesStore";
  import { RefreshCw } from "@lucide/svelte";

  let q = $derived($quotesStore.quote);

  function handleNext() {
    quotesStore.nextQuote();
  }
</script>

<div class="quotes-container animate-fade-in">
  <p class="quote-text">“{q.text}”</p>
  <div class="quote-author-row">
    <span class="quote-author">— {q.author}</span>
    <button
      type="button"
      class="btn-next-quote"
      onclick={handleNext}
      title="Siguiente frase"
      aria-label="Siguiente frase"
    >
      <RefreshCw size={12} aria-hidden="true" />
    </button>
  </div>
</div>

<style>
  .quotes-container {
    max-width: 480px;
    margin: 1rem auto 0 auto;
    text-align: center;
    padding: 6px 12px;
    text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
  }

  .quote-text {
    font-size: 0.88rem;
    font-style: italic;
    font-weight: 400;
    color: rgba(255, 255, 255, 0.9);
    line-height: 1.45;
    margin-bottom: 4px;
  }

  .quote-author-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  .quote-author {
    font-size: 0.78rem;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.8);
    letter-spacing: 0.02em;
  }

  .btn-next-quote {
    width: 28px;
    height: 28px;
    color: rgba(255, 255, 255, 0.72);
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition:
      color 0.2s ease,
      background-color 0.2s ease;
  }

  @media (prefers-reduced-motion: no-preference) {
    .btn-next-quote {
      transition:
        transform 0.3s ease,
        color 0.2s ease,
        background-color 0.2s ease;
    }

    .btn-next-quote:hover {
      transform: rotate(180deg);
    }
  }

  .btn-next-quote:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.14);
  }
</style>
