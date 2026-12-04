import { writable } from "svelte/store";
import {
  readStorageString,
  writeStorage,
  removeStorage,
} from "$lib/utils/storage";

const STORAGE_NAME = "novatab_notes";
export const MAX_NOTES_LENGTH = 50000;

function createNotesStore() {
  const initial = readStorageString(STORAGE_NAME, "").slice(
    0,
    MAX_NOTES_LENGTH,
  );
  const { subscribe, set } = writable(initial);

  return {
    subscribe,
    set: (text) => {
      const clean =
        typeof text === "string" ? text.slice(0, MAX_NOTES_LENGTH) : "";
      writeStorage(STORAGE_NAME, clean);
      set(clean);
    },
    reset: () => {
      removeStorage(STORAGE_NAME);
      set("");
    },
  };
}

export const notesStore = createNotesStore();
