<script>
  import { Scale } from "@lucide/svelte";
  import LegalPageLayout from "$lib/components/LegalPageLayout.svelte";
</script>

<LegalPageLayout
  title="Aviso Legal"
  pageTitle="Aviso Legal y Términos — NovaTab"
  description="Aviso legal, términos de uso y licencia GPLv3 del proyecto NovaTab desarrollado por Moisés Valero."
  canonicalPath="/aviso-legal"
  updatedAt="3 de diciembre de 2026"
>
  {#snippet icon()}
    <Scale size={28} color="#38bdf8" />
  {/snippet}

  <section>
    <h2>1. Información General y Titularidad</h2>
    <p>
      En cumplimiento de los deberes de información aplicables, se informa que
      el proyecto <strong>NovaTab</strong> es una iniciativa de software libre
      desarrollada por <strong>Moisés Valero</strong> con residencia en España (Unión
      Europea).
    </p>
    <p>
      Contacto:
      <a href="mailto:contacto@moisesvalero.es" class="text-link">
        contacto@moisesvalero.es
      </a>
      | Web oficial:
      <a
        href="https://moisesvalero.es"
        target="_blank"
        rel="noopener noreferrer"
        class="text-link"
      >
        moisesvalero.es
      </a>.
    </p>
  </section>

  <section>
    <h2>2. Licencia de Software (GNU GPLv3)</h2>
    <p>
      NovaTab es un proyecto de código abierto publicado bajo la licencia
      <strong>
        GNU General Public License v3.0 o posterior (GPL-3.0-or-later)
      </strong>. Eres libre de usar, estudiar, modificar y redistribuir el
      código fuente conforme a las condiciones recogidas en el archivo
      <code>LICENSE</code> del repositorio oficial en GitHub.
    </p>
  </section>

  <section>
    <h2>3. Propiedad Intelectual y Agradecimientos</h2>
    <p>
      Las fotografías mostradas son propiedad de sus respectivos autores en
      Unsplash y se utilizan conforme a sus términos de licencia. Los iconos son
      provistos por Lucide Icons.
    </p>
  </section>

  <section>
    <h2>4. Exclusión de Responsabilidad</h2>
    <p>
      El software se proporciona "tal cual", sin garantías de ningún tipo
      expresas o implícitas. El desarrollador no será responsable de ninguna
      reclamación, daño o pérdida derivada de su uso.
    </p>
  </section>
</LegalPageLayout>
