# Mealify

Aplicación web (PWA) para calcular cuánto debe pesar tu tupper en la balanza cada día, según la cantidad de porciones que preparaste.

La idea es simple: cargás la **tara** del tupper, el **peso total** (tupper lleno) y la cantidad de **días/porciones**. La app te muestra el peso objetivo del día para que puedas servir la porción correcta sin hacer cuentas.

## Funcionalidades

- **Comidas/porciones**: crear, editar y eliminar comidas con nombre, cantidad de días e ingredientes (nombre y gramos).
- **Cálculo automático** por día:
  - `contenido = peso_total - tara`
  - `porción = contenido / días`
  - `peso_objetivo_hoy = tara + contenido - porción * (día_actual - 1)`
- **Seguimiento diario**: avanza el día actual y marca la comida como terminada cuando se completan todas las porciones.
- **Tuppers guardados**: administrá tuppers con nombre y tara para reutilizarlos al crear comidas.
- **Ingredientes por porción**: muestra los gramos por día de cada ingrediente.
- **Modo claro/oscuro** (con preferencia guardada).
- **Exportar / importar JSON** para respaldo o traslado de datos.
- **PWA**: instalable y con caché offline de recursos estáticos.
- **Datos locales**: la información se guarda en el navegador (IndexedDB con Dexie).

## Tecnologías

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Dexie](https://dexie.org/) (IndexedDB)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)
- [Lucide React](https://lucide.dev/) (iconos)
- [Oxlint](https://oxc.rs/docs/guide/usage/linter.html) (lint)

## Requisitos

- Node.js 18+ (recomendado: versión LTS reciente)
- npm

## Instalación y uso

```bash
npm install
```

### Desarrollo

```bash
npm run dev
```

El servidor de desarrollo está configurado con HTTPS local (mediante `vite-plugin-mkcert`) y expone el host en la red local, útil para probar la PWA desde el celular.

### Build de producción

```bash
npm run build
```

### Vista previa del build

```bash
npm run preview
```

### Lint

```bash
npm run lint
```

## Estructura del proyecto

```text
src/
  components/    # UI (lista, detalle, formularios, tuppers, fondo animado)
  hooks/         # Hooks reutilizables (animaciones, swipe)
  lib/
    calc.ts      # Fórmulas y utilidades de cálculo
    db.ts        # Persistencia en IndexedDB (Dexie) e import/export
    mealIcons.tsx
  types.ts       # Tipos de dominio (Meal, Tupper, Ingredient)
  App.tsx        # Estado principal y navegación entre pantallas
  main.tsx       # Entrada de la app
```

## Datos y privacidad

- Los datos se almacenan **localmente en tu navegador** (IndexedDB). No se envían a ningún servidor.
- Podés usar **Exportar JSON** para generar un respaldo y **Importar JSON** para restaurarlo.
- Al borrar datos del navegador o cambiar de dispositivo/navegador, se pierden los datos locales si no hay respaldo.

## Notas

- La primera vez que se abre la app (sin datos previos) se cargan comidas y tuppers de ejemplo.
