<script>
  import { onDestroy } from "svelte";
  import { flip } from "svelte/animate";
  import {
    linksStore,
    getFaviconUrl,
    FALLBACK_FAVICON,
  } from "$lib/stores/linksStore";
  import { setupDialogLightDismiss } from "$lib/utils/dialogLightDismiss";
  import { Plus, Trash2, Edit2, X } from "@lucide/svelte";

  const LONG_PRESS_MS = 260;

  let links = $derived($linksStore);

  let dialogEl = $state(null);
  let isModalOpen = $state(false);
  let editingId = $state(null);
  let inputTitle = $state("");
  let inputUrl = $state("");
  let formError = $state("");
  let liveAnnouncement = $state("");

  // Drag & drop state
  let draggedId = $state(null);
  let activeDragId = $state(null);
  let dragOverId = $state(null);
  let wasDragging = false;
  let dragResetTimer = null;

  // Touch handling state (long-press para no secuestrar el scroll vertical)
  let touchStartX = 0;
  let touchStartY = 0;
  let isTouchDragging = false;
  let touchSourceId = null;
  let longPressTimer = null;

  $effect(() => {
    if (!dialogEl) return;
    if (isModalOpen) {
      if (!dialogEl.open) {
        dialogEl.showModal();
      }
      return setupDialogLightDismiss(dialogEl);
    } else if (dialogEl.open) {
      dialogEl.close();
    }
  });

  function openAddModal() {
    editingId = null;
    inputTitle = "";
    inputUrl = "";
    formError = "";
    isModalOpen = true;
  }

  function openEditModal(link, e) {
    e.preventDefault();
    e.stopPropagation();
    editingId = link.id;
    inputTitle = link.title;
    inputUrl = link.url;
    formError = "";
    isModalOpen = true;
  }

  function closeModal() {
    isModalOpen = false;
    formError = "";
  }

  function handleDialogClose() {
    isModalOpen = false;
    formError = "";
  }

  function handleSave() {
    formError = "";
    const trimmedUrl = inputUrl.trim();
    if (!trimmedUrl) {
      formError = "Introduce una dirección web.";
      return;
    }

    const result = editingId
      ? linksStore.updateLink(editingId, inputTitle, trimmedUrl)
      : linksStore.addLink(inputTitle, trimmedUrl);

    if (!result.ok) {
      formError = result.error || "URL no válida.";
      return;
    }

    closeModal();
  }

  function handleDelete(id, e) {
    e.preventDefault();
    e.stopPropagation();
    linksStore.removeLink(id);
    if (editingId === id) {
      closeModal();
    }
  }

  function handleFaviconError(e) {
    const img = e.currentTarget;
    img.onerror = null;
    img.src = FALLBACK_FAVICON;
  }

  function handleModalSubmit(e) {
    e.preventDefault();
    handleSave();
  }

  // --- Drag and Drop Logic ---
  function handleDragStart(e, id) {
    draggedId = id;
    wasDragging = true;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", id);
    }
    requestAnimationFrame(() => {
      activeDragId = id;
    });
  }

  function handleDragOver(e, id) {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = "move";
    }
    if (draggedId && draggedId !== id) {
      dragOverId = id;
    }
  }

  function handleDragLeave(e, id) {
    if (dragOverId === id && !e.currentTarget.contains(e.relatedTarget)) {
      dragOverId = null;
    }
  }

  function handleDrop(e, targetId) {
    e.preventDefault();
    if (draggedId && draggedId !== targetId) {
      linksStore.reorderLinks(draggedId, targetId);
    }
    finishDrag();
  }

  function handleDragEnd() {
    finishDrag();
  }

  function finishDrag() {
    draggedId = null;
    activeDragId = null;
    dragOverId = null;
    clearTimeout(dragResetTimer);
    dragResetTimer = setTimeout(() => {
      wasDragging = false;
    }, 180);
  }

  function handleLinkClick(e) {
    if (wasDragging) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  function handleCardKeydown(e, link, index) {
    if (e.shiftKey && e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      linksStore.reorderLinks(link.id, links[index - 1].id);
      liveAnnouncement = `${link.title} movido a la posición ${index} de ${links.length}.`;
    } else if (
      e.shiftKey &&
      e.key === "ArrowRight" &&
      index < links.length - 1
    ) {
      e.preventDefault();
      linksStore.reorderLinks(link.id, links[index + 1].id);
      liveAnnouncement = `${link.title} movido a la posición ${index + 2} de ${links.length}.`;
    }
  }

  // --- Touch Support (long-press para no interferir con scroll vertical) ---
  function clearLongPress() {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
  }

  function handleTouchStart(e, id) {
    if (e.touches.length !== 1) return;
    if (e.target instanceof Element && e.target.closest(".btn-edit")) return;

    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
    touchSourceId = id;
    isTouchDragging = false;

    clearLongPress();
    longPressTimer = setTimeout(() => {
      isTouchDragging = true;
      wasDragging = true;
      draggedId = id;
      activeDragId = id;
    }, LONG_PRESS_MS);
  }

  function handleTouchMove(e) {
    if (!touchSourceId || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;

    // Si el usuario desliza antes de cumplirse el long-press, permitir scroll normal
    if (!isTouchDragging) {
      if (Math.hypot(dx, dy) > 10) {
        clearLongPress();
        touchSourceId = null;
      }
      return;
    }

    if (e.cancelable) e.preventDefault();
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const targetWrapper = el?.closest("[data-id], .add-card");
    if (targetWrapper) {
      const targetId =
        targetWrapper.getAttribute("data-id") ||
        (targetWrapper.classList.contains("add-card") ? "__end__" : null);
      dragOverId = targetId && targetId !== draggedId ? targetId : null;
    } else {
      dragOverId = null;
    }
  }

  function handleTouchEnd() {
    clearLongPress();
    if (
      isTouchDragging &&
      draggedId &&
      dragOverId &&
      draggedId !== dragOverId
    ) {
      linksStore.reorderLinks(draggedId, dragOverId);
    }
    touchSourceId = null;
    isTouchDragging = false;
    finishDrag();
  }

  onDestroy(() => {
    clearTimeout(dragResetTimer);
    clearLongPress();
  });
</script>

<div class="quicklinks-container">
  <span class="sr-only" aria-live="polite">{liveAnnouncement}</span>

  <div class="grid" role="list" aria-label="Accesos directos favoritos">
    {#each links as link, index (link.id)}
      <div
        class="card-wrapper"
        class:is-dragging={activeDragId === link.id}
        class:drag-over={dragOverId === link.id}
        data-id={link.id}
        draggable="true"
        role="listitem"
        aria-roledescription="acceso directo reordenable"
        ondragstart={(e) => handleDragStart(e, link.id)}
        ondragover={(e) => handleDragOver(e, link.id)}
        ondragleave={(e) => handleDragLeave(e, link.id)}
        ondrop={(e) => handleDrop(e, link.id)}
        ondragend={handleDragEnd}
        ontouchstart={(e) => handleTouchStart(e, link.id)}
        ontouchmove={handleTouchMove}
        ontouchend={handleTouchEnd}
        ontouchcancel={handleTouchEnd}
        animate:flip={{ duration: 250 }}
      >
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          class="link-card glass-panel"
          title="{link.title} (Abre en nueva pestaña. Shift+Flechas para reordenar)"
          onclick={handleLinkClick}
          onkeydown={(e) => handleCardKeydown(e, link, index)}
        >
          <div class="icon-box">
            <img
              src={getFaviconUrl(link.url)}
              alt=""
              onerror={handleFaviconError}
              loading="lazy"
              draggable="false"
            />
          </div>
          <span class="link-title">{link.title}</span>
        </a>

        <button
          type="button"
          class="btn-edit"
          onclick={(e) => openEditModal(link, e)}
          onmousedown={(e) => e.stopPropagation()}
          title="Editar acceso directo"
          aria-label="Editar acceso directo {link.title}"
          draggable="false"
        >
          <Edit2 size={12} aria-hidden="true" />
        </button>
      </div>
    {/each}

    <div role="listitem">
      <button
        type="button"
        class="add-card glass-panel"
        class:drag-over={dragOverId === "__end__"}
        onclick={openAddModal}
        ondragover={(e) => handleDragOver(e, "__end__")}
        ondragleave={(e) => handleDragLeave(e, "__end__")}
        ondrop={(e) => handleDrop(e, "__end__")}
        title="Añadir acceso directo"
        aria-label="Añadir acceso directo"
      >
        <div class="icon-box add-box" aria-hidden="true">
          <Plus size={18} />
        </div>
        <span class="link-title">Añadir</span>
      </button>
    </div>
  </div>
</div>

<dialog
  bind:this={dialogEl}
  class="link-modal glass-card"
  closedby="any"
  aria-labelledby="modal-title"
  onclose={handleDialogClose}
>
  <div class="modal-header">
    <h2 id="modal-title">
      {editingId ? "Editar Acceso Directo" : "Añadir Acceso Directo"}
    </h2>
    <button
      type="button"
      class="btn-close"
      onclick={closeModal}
      aria-label="Cerrar modal"
    >
      <X size={18} aria-hidden="true" />
    </button>
  </div>

  <form onsubmit={handleModalSubmit} novalidate>
    <div class="modal-body">
      <label>
        <span>Título</span>
        <input
          type="text"
          bind:value={inputTitle}
          placeholder="Ej: YouTube"
          autocomplete="off"
          maxlength="120"
        />
      </label>

      <label>
        <span>Enlace (URL)</span>
        <input
          type="url"
          bind:value={inputUrl}
          placeholder="youtube.com o https://..."
          autocomplete="off"
          maxlength="2048"
          required
        />
      </label>

      {#if formError}
        <p class="form-error" role="alert">{formError}</p>
      {/if}
    </div>

    <div class="modal-footer">
      {#if editingId}
        <button
          type="button"
          class="btn-delete"
          onclick={(e) => handleDelete(editingId, e)}
        >
          <Trash2 size={14} aria-hidden="true" /> Borrar
        </button>
      {/if}
      <button type="button" class="btn-cancel" onclick={closeModal}>
        Cancelar
      </button>
      <button type="submit" class="btn-save">Guardar</button>
    </div>
  </form>
</dialog>

<style>
  .quicklinks-container {
    width: 100%;
    max-width: 680px;
    margin: 0 auto 1.4rem auto;
    z-index: 10;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
    gap: 12px;
    justify-content: center;
  }

  .card-wrapper {
    position: relative;
    user-select: none;
    cursor: grab;
    transition: opacity 0.2s ease;
    touch-action: pan-y;
  }

  @media (prefers-reduced-motion: no-preference) {
    .card-wrapper {
      transition:
        transform 0.2s cubic-bezier(0.16, 1, 0.3, 1),
        opacity 0.2s ease;
    }
  }

  .card-wrapper:active {
    cursor: grabbing;
  }

  .card-wrapper.is-dragging {
    opacity: 0.35;
    transform: scale(0.94);
    cursor: grabbing;
  }

  .link-card,
  .add-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 10px 8px;
    height: 80px;
    width: 100%;
    position: relative;
    overflow: hidden;
  }

  .card-wrapper.drag-over .link-card,
  .add-card.drag-over {
    border-color: rgba(56, 189, 248, 0.85);
    box-shadow:
      0 0 16px rgba(56, 189, 248, 0.4),
      0 8px 24px rgba(0, 0, 0, 0.35);
  }

  .icon-box {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.15);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 6px;
  }

  .icon-box img {
    width: 22px;
    height: 22px;
    border-radius: 5px;
    object-fit: contain;
  }

  .add-box {
    background: rgba(56, 189, 248, 0.18);
    color: #38bdf8;
    border: 1px dashed rgba(56, 189, 248, 0.5);
  }

  .link-title {
    font-size: 0.78rem;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.95);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    width: 100%;
  }

  .btn-edit {
    position: absolute;
    top: 2px;
    right: 2px;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: rgba(15, 23, 42, 0.72);
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    z-index: 2;
    transition:
      opacity 0.2s ease,
      background-color 0.2s ease;
  }

  .card-wrapper:hover .btn-edit,
  .card-wrapper:focus-within .btn-edit,
  .btn-edit:focus-visible {
    opacity: 1;
  }

  @media (hover: none) {
    .btn-edit {
      opacity: 0.85;
    }
  }

  .btn-edit:hover {
    background: rgba(56, 189, 248, 0.9);
  }

  /* Native Modal Dialog */
  .link-modal {
    margin: auto;
    width: min(400px, calc(100vw - 32px));
    padding: 24px;
    background: rgba(18, 24, 38, 0.96);
    border: 1px solid rgba(255, 255, 255, 0.22);
    border-radius: 20px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
    color: #ffffff;
  }

  .link-modal::backdrop {
    background: rgba(0, 0, 0, 0.68);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
  }

  @media (prefers-reduced-motion: no-preference) {
    .link-modal[open] {
      animation: modalScaleIn 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 18px;
  }

  .modal-header h2 {
    font-size: 1.15rem;
    font-weight: 600;
    color: #ffffff;
    letter-spacing: -0.01em;
  }

  .btn-close {
    color: rgba(255, 255, 255, 0.72);
    width: 32px;
    height: 32px;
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
    background: rgba(255, 255, 255, 0.12);
  }

  .modal-body label {
    display: flex;
    flex-direction: column;
    margin-bottom: 16px;
    font-size: 0.85rem;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.88);
  }

  .modal-body span {
    margin-bottom: 6px;
  }

  .modal-body input {
    width: 100%;
    box-sizing: border-box;
    min-width: 0;
    padding: 11px 14px;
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

  .modal-body input:focus {
    border-color: #38bdf8;
    background: rgba(255, 255, 255, 0.14);
    box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2);
  }

  .form-error {
    margin: -6px 0 8px;
    padding: 8px 12px;
    border-radius: 8px;
    background: rgba(239, 68, 68, 0.18);
    border: 1px solid rgba(239, 68, 68, 0.4);
    color: #fca5a5;
    font-size: 0.82rem;
  }

  .modal-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 22px;
  }

  .btn-cancel {
    padding: 9px 16px;
    background: rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.88);
    font-weight: 500;
    border-radius: 9px;
    font-size: 0.88rem;
    transition:
      background-color 0.2s ease,
      color 0.2s ease;
  }

  .btn-cancel:hover {
    background: rgba(255, 255, 255, 0.18);
    color: #ffffff;
  }

  .btn-save {
    padding: 9px 18px;
    background: linear-gradient(135deg, #0284c7 0%, #4f46e5 100%);
    color: #ffffff;
    font-weight: 600;
    border-radius: 9px;
    font-size: 0.88rem;
    box-shadow: 0 4px 14px rgba(2, 132, 199, 0.35);
    transition: opacity 0.2s ease;
  }

  .btn-save:hover {
    opacity: 0.94;
  }

  .btn-delete {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 9px 14px;
    background: rgba(239, 68, 68, 0.18);
    color: #fca5a5;
    border: 1px solid rgba(239, 68, 68, 0.35);
    font-weight: 500;
    border-radius: 9px;
    font-size: 0.84rem;
    margin-right: auto;
    transition: background-color 0.2s ease;
  }

  .btn-delete:hover {
    background: rgba(239, 68, 68, 0.3);
  }
</style>
