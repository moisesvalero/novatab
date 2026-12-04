<script>
  import "$lib/styles/app.css";
  import { onMount } from "svelte";
  import { settingsStore } from "$lib/stores/settingsStore";
  import { syncService } from "$lib/firebase/syncService";

  let { children } = $props();

  onMount(() => {
    const destroySync = syncService.init();
    return () => {
      destroySync?.();
    };
  });

  let settings = $derived($settingsStore);
  let tabTitle = $derived(
    settings.tabTitle && settings.tabTitle !== "NovaTab"
      ? settings.tabTitle
      : "NovaTab — Startpage & Nueva Pestaña Minimalista",
  );
</script>

<svelte:head>
  <title>{tabTitle}</title>
</svelte:head>

{@render children?.()}
