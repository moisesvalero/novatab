<script>
  import { ShieldCheck } from "@lucide/svelte";
  import LegalPageLayout from "$lib/components/LegalPageLayout.svelte";
</script>

<LegalPageLayout
  title="Política de Privacidad"
  pageTitle="Política de Privacidad — NovaTab"
  description="Política de privacidad de NovaTab: almacenamiento local por defecto, sincronización opcional en Firebase y servicios de terceros utilizados."
  canonicalPath="/privacidad"
  updatedAt="3 de diciembre de 2026"
>
  {#snippet icon()}
    <ShieldCheck size={28} color="#38bdf8" />
  {/snippet}

  <section>
    <h2>1. Compromiso de Privacidad</h2>
    <p>
      NovaTab es una startpage de código abierto diseñada bajo el principio de
      <strong>minimización de datos</strong> y sin rastreadores publicitarios ni analíticas
      invasivas.
    </p>
  </section>

  <section>
    <h2>2. Datos Almacenados</h2>
    <ul>
      <li>
        <strong>Uso sin cuenta (por defecto):</strong> todas tus preferencias
        (accesos directos, ajustes de widgets, fondo seleccionado, notas rápidas
        y caché del clima) se almacenan exclusivamente en el
        <code>localStorage</code> de tu navegador.
      </li>
      <li>
        <strong>Sincronización en la nube (opcional):</strong> si decides
        iniciar sesión voluntariamente con tu cuenta de Google a través de
        <strong>Firebase Authentication</strong> y
        <strong>Cloud Firestore</strong> (Google LLC), se almacena tu correo electrónico,
        nombre público, foto de perfil y una copia de tu configuración, marcadores,
        fondo, notas y ubicación del clima asociada a tu identificador de usuario
        para sincronizarla entre tus dispositivos.
      </li>
    </ul>
  </section>

  <section>
    <h2>3. Servicios de Terceros</h2>
    <p>
      Para ofrecer las funciones en tiempo real de la página de inicio, NovaTab
      realiza solicitudes a los siguientes servicios externos:
    </p>
    <ul>
      <li>
        <strong>Open-Meteo:</strong> consulta meteorológica y búsqueda manual de ciudades
        sin registro.
      </li>
      <li>
        <strong>BigDataCloud y OpenStreetMap Nominatim:</strong> detección aproximada
        de ciudad (por IP o mediante coordenadas GPS si autorizas el permiso del navegador)
        para mostrar el clima local.
      </li>
      <li>
        <strong>Unsplash:</strong> carga de fotografías curadas de alta resolución
        para los fondos de pantalla.
      </li>
      <li>
        <strong>Google Favicons:</strong> obtención de iconos visuales de los dominios
        guardados en tus accesos directos.
      </li>
      <li>
        <strong>Sugerencias de búsqueda:</strong> consultas de autocompletado mediante
        el endpoint interno de NovaTab (hacia DuckDuckGo / Wikipedia en español) al
        escribir en la barra de búsqueda.
      </li>
      <li>
        <strong>Google Firebase (solo si inicias sesión):</strong> autenticación OAuth
        y sincronización en Cloud Firestore.
      </li>
    </ul>
  </section>

  <section>
    <h2>4. Derechos del Usuario (RGPD)</h2>
    <p>
      Tienes control total sobre tus datos. Puedes restaurar y borrar tus datos
      locales en cualquier momento desde "Restaurar Por Defecto" en el panel de
      ajustes o borrando el almacenamiento del sitio en tu navegador. Si usas la
      sincronización en la nube, también puedes eliminar tu copia en Firestore
      desde la sección de cuenta o solicitar la eliminación escribiendo a
      <a href="mailto:contacto@moisesvalero.es" class="text-link">
        contacto@moisesvalero.es
      </a>.
    </p>
  </section>

  <section>
    <h2>5. Contacto</h2>
    <p>
      Para cualquier consulta sobre privacidad o el proyecto NovaTab, contacta
      con Moisés Valero en
      <a href="mailto:contacto@moisesvalero.es" class="text-link">
        contacto@moisesvalero.es
      </a>.
    </p>
  </section>
</LegalPageLayout>
