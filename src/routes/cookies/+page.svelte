<script>
  import { Cookie } from "@lucide/svelte";
  import LegalPageLayout from "$lib/components/LegalPageLayout.svelte";
</script>

<LegalPageLayout
  title="Política de Cookies"
  pageTitle="Política de Cookies — NovaTab"
  description="Política de cookies y almacenamiento local de NovaTab. Sin cookies de seguimiento ni publicidad de terceros."
  canonicalPath="/cookies"
  updatedAt="3 de diciembre de 2026"
>
  {#snippet icon()}
    <Cookie size={28} color="#38bdf8" />
  {/snippet}

  <section>
    <h2>1. Uso de Cookies en NovaTab</h2>
    <p>
      NovaTab <strong>
        NO utiliza cookies de publicidad, seguimiento ni elaboración de perfiles
      </strong>.
    </p>
  </section>

  <section>
    <h2>2. Almacenamiento Local del Navegador</h2>
    <p>
      NovaTab utiliza <code>localStorage</code> con fines estrictamente técnicos y
      de personalización local:
    </p>
    <ul>
      <li>
        Guardar tus preferencias de reloj, buscador y visibilidad de widgets.
      </li>
      <li>
        Recordar el fondo de pantalla seleccionado y sus ajustes de desenfoque y
        opacidad.
      </li>
      <li>Conservar tus accesos directos y notas rápidas.</li>
      <li>
        Cachear temporalmente (30 minutos) la ubicación y datos meteorológicos.
      </li>
    </ul>
    <p>
      Si activas de forma opcional el inicio de sesión con Google, el SDK de
      <strong>Firebase Authentication</strong> utiliza almacenamiento técnico
      del navegador (como <code>IndexedDB</code> y tokens de sesión) únicamente para
      mantener tu sesión iniciada y sincronizar tus preferencias.
    </p>
  </section>

  <section>
    <h2>3. Cómo gestionar o borrar tus datos</h2>
    <p>
      Puedes restablecer todas tus preferencias, accesos directos, fondo, notas
      y caché del clima usando el botón "Restaurar Por Defecto" en el panel de
      ajustes de NovaTab, o eliminando los datos del sitio desde la
      configuración de tu navegador.
    </p>
  </section>

  <section>
    <h2>4. Contacto</h2>
    <p>
      Si tienes preguntas sobre nuestra política de almacenamiento y cookies,
      escríbenos a
      <a href="mailto:contacto@moisesvalero.es" class="text-link">
        contacto@moisesvalero.es
      </a>.
    </p>
  </section>
</LegalPageLayout>
