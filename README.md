# ⚡ NovaTab — Modern Startpage & New Tab for Web Browsers

> **NovaTab** es una aplicación de nueva pestaña (Startpage) minimalista, rápida y personalizable inspirada en [Bonjourr](https://online.bonjourr.fr/), con **diseño Glassmorphism**, **buscador central configurable en tiempo real** (Google, DuckDuckGo, Bing, Brave, Yahoo), **fondos de pantalla dinámicos en HD**, **clima en vivo**, **accesos directos reordenables** y **sincronización opcional en la nube con Firebase**.

🌐 **Live Demo**: [https://start.moisesvalero.es](https://start.moisesvalero.es) (Vercel Backup: [https://novatab-five.vercel.app](https://novatab-five.vercel.app))

[![SvelteKit](https://img.shields.io/badge/SvelteKit-5-FF3E00?style=for-the-badge&logo=svelte&logoColor=white)](https://svelte.dev/)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg?style=for-the-badge)](LICENSE)
[![pnpm](https://img.shields.io/badge/pnpm-12-F69220?style=for-the-badge&logo=pnpm&logoColor=white)](https://pnpm.io/)

<p align="center">
  <img src="static/og-preview.png" alt="NovaTab Preview" width="100%" />
</p>

---

## ✨ Características Principales

| Característica                 | Descripción                                                                                                                                                        |
| :----------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🔍 **Buscador Multimotor**     | Buscador central con selector de motor (Google, Bing, DuckDuckGo, Brave, Yahoo), autocompletado vía `/api/suggest` sin errores CORS y atajos (`/` o `Ctrl/Cmd+K`). |
| 🕒 **Reloj & Fecha Flexible**  | Reloj Digital y Analógico (12h/24h), segundos y fecha opcionales, más saludo dinámico personalizado (_"Buenos Días, [Nombre]"_).                                   |
| 🖼️ **Fondos Dinámicos**        | Galería curada responsiva (Unsplash `srcset`), rotación diaria / en cada pestaña / manual, desenfoque (_blur_) y oscurecimiento (_overlay_).                       |
| 🔗 **Accesos Directos**        | Marcadores con favicons HD, reordenación Drag & Drop / teclado (`Shift+Flechas`) / long-press móvil e importación HTML de navegadores.                             |
| 🌤️ **Clima en Vivo**           | Open-Meteo API sin API Key, unidades °C/°F, detección por geolocalización o IP y buscador manual de ciudades (funciona con o sin saludo).                          |
| ☁️ **Sincronización Opcional** | Inicio de sesión con Google (Firebase Auth + Cloud Firestore) con carga diferida (lazy loading) para no penalizar a usuarios en modo local.                        |
| ⚙️ **Ajustes & Backup JSON**   | Panel lateral accesible (`<dialog>` nativo) con exportación/importación JSON, visibilidad de widgets y restauración completa con confirmación.                     |
| ⏳ **Productividad**           | Temporizador Pomodoro con aviso sonoro sin deriva en segundo plano, Bloc de Notas rápido persistente y Frases del día.                                             |

---

## 🏗️ Arquitectura de Componentes

```mermaid
graph TD
    Layout[+layout.svelte] --> Page[+page.svelte]
    Page --> Background[Background.svelte - Imagen LCP & Blur]
    Page --> Clock[Clock.svelte - Reloj Digital/Analógico]
    Page --> Greetings[Greetings.svelte - Saludo & Clima]
    Page --> Weather[Weather.svelte - Clima independiente]
    Page --> SearchBar[SearchBar.svelte - /api/suggest]
    Page --> QuickLinks[QuickLinks.svelte - Marcadores & Modal]
    Page --> Quotes[Quotes.svelte - Frases del Día]
    Page --> Pomodoro[Pomodoro.svelte - Timer sin deriva]
    Page --> Notes[Notes.svelte - Bloc de Notas]
    Page --> Settings[SettingsDrawer.svelte - Panel Modular]
```

---

## 🚀 Inicio Rápido (Desarrollo Local)

### Prerrequisitos

- Node.js `>= 20.x`
- `pnpm >= 10.x`

### Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/moisesvalero/novatab.git
cd novatab

# 2. Instalar dependencias
pnpm install

# 3. (Opcional) Configurar Firebase para sincronización en la nube
cp .env.example .env.local
# Edita .env.local con las claves PUBLIC_FIREBASE_* de tu proyecto Firebase.
# Si omites este paso, NovaTab funciona al 100% en modo local.

# 4. Iniciar servidor de desarrollo
pnpm run dev
```

Abre `http://localhost:5173` en tu navegador.

### Comandos de Calidad y Tests

```bash
pnpm run lint          # Análisis estático con oxlint
pnpm run format:check  # Comprobación de formato (JS, Svelte, CSS, JSON, MD)
pnpm run check         # Verificación de tipos y plantillas con svelte-check
pnpm test              # Suite de tests unitarios con Vitest
pnpm run build         # Build de producción (adapter-vercel)
```

---

## 📦 Despliegue (Vercel + Reglas de Firestore)

```bash
# Compilar y verificar en local
pnpm run build

# Desplegar reglas de seguridad de Firestore (si usas sincronización en la nube)
npx firebase-tools deploy --only firestore:rules
```

---

## 🌐 Configurar NovaTab como Pestaña por Defecto

1. Copia la URL de tu despliegue (por ejemplo `https://start.moisesvalero.es`).
2. Instala una extensión de nueva pestaña personalizada como **Custom New Tab URL** en tu navegador.
3. Establece la URL de NovaTab como tu dirección de nueva pestaña.

---

## 📄 Licencia

Este proyecto está licenciado bajo la **GNU General Public License v3.0 o posterior (`GPL-3.0-or-later`)**. Consulta [LICENSE](LICENSE) para más detalles.

---

## ❤️ Agradecimientos

- Inspirado en el proyecto de código abierto [Bonjourr](https://online.bonjourr.fr/).
- Fotografías cortesía de [Unsplash](https://unsplash.com/).
- Iconos por [Lucide](https://lucide.dev/).
