/**
 * Fallback ligero para navegadores que aún no soportan `<dialog closedby="any">` (ej. Safari).
 * Evalúa las coordenadas del puntero en pointerdown y pointerup para evitar cierres
 * accidentales al seleccionar texto y soltar sobre el backdrop.
 *
 * @param {HTMLDialogElement | null} dialog
 * @returns {() => void}
 */
export function setupDialogLightDismiss(dialog) {
  if (!dialog || typeof HTMLDialogElement === "undefined") {
    return () => {};
  }
  if ("closedBy" in HTMLDialogElement.prototype) {
    return () => {};
  }

  const isOutside = (e) => {
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };

  let pressedOutside = false;

  const onPointerDown = (e) => {
    pressedOutside = isOutside(e);
  };

  const onPointerUp = (e) => {
    if (pressedOutside && isOutside(e)) {
      dialog.close();
    }
    pressedOutside = false;
  };

  dialog.addEventListener("pointerdown", onPointerDown);
  dialog.addEventListener("pointerup", onPointerUp);

  return () => {
    dialog.removeEventListener("pointerdown", onPointerDown);
    dialog.removeEventListener("pointerup", onPointerUp);
  };
}
