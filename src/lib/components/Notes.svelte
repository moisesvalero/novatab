<script>
  import { onDestroy } from "svelte";
  import { notesStore, MAX_NOTES_LENGTH } from "$lib/stores/notesStore";

  let noteText = $derived($notesStore);
  let isSaved = $state(false);
  let saveTimeout;

  function handleInput(e) {
    const val = e.currentTarget.value;
    notesStore.set(val);
    isSaved = true;
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      isSaved = false;
    }, 1800);
  }

  onDestroy(() => {
    clearTimeout(saveTimeout);
  });
</script>

<div class="notes-widget glass-panel animate-fade-in">
  <div class="notes-header">
    <span><span aria-hidden="true">📝</span> Bloc de notas rápido</span>
    {#if isSaved}
      <span
        class="saved-indicator animate-fade-in"
        role="status"
        aria-live="polite"
      >
        Guardado ✓
      </span>
    {/if}
  </div>
  <textarea
    value={noteText}
    oninput={handleInput}
    maxlength={MAX_NOTES_LENGTH}
    placeholder="Escribe tus notas o pendientes aquí..."
    aria-label="Bloc de notas rápido"></textarea>
</div>

<style>
  .notes-widget {
    width: 100%;
    max-width: 440px;
    margin: 1rem auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
  }

  .notes-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.88rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.92);
    margin-bottom: 10px;
  }

  .saved-indicator {
    font-size: 0.75rem;
    font-weight: 500;
    color: #38bdf8;
    background: rgba(56, 189, 248, 0.15);
    padding: 2px 8px;
    border-radius: 9999px;
  }

  textarea {
    width: 100%;
    height: 120px;
    resize: vertical;
    min-height: 80px;
    max-height: 260px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: rgba(0, 0, 0, 0.25);
    border-radius: 12px;
    padding: 12px 14px;
    color: #ffffff;
    font-size: 0.92rem;
    line-height: 1.45;
    transition:
      border-color 0.2s ease,
      background-color 0.2s ease,
      box-shadow 0.2s ease;
  }

  textarea:focus {
    border-color: rgba(56, 189, 248, 0.65);
    background: rgba(0, 0, 0, 0.35);
    box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.18);
  }

  textarea::placeholder {
    color: rgba(255, 255, 255, 0.58);
  }
</style>
