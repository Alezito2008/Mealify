# Mealify

**Balanza — porciones.** Una PWA para cocinar una vez y comer varios días sin hacer cuentas: preparás una comida en un tupper, la app calcula cuánto tiene que pesar cada día en la balanza para servir siempre la misma porción.

## Cómo se usa

1. **Cargá tus tuppers** con nombre y tara (peso vacío) en *Tuppers*, o crealos al momento de crear una comida.
2. **Creá una comida**: nombre, tupper (o tara manual), cantidad de días/porciones, peso del tupper lleno e ingredientes.
3. **Serví según el peso objetivo del día** que muestra la tarjeta. Al terminar, avanzá el día desde el detalle con *Día siguiente*.
4. Cuando se cumple el último día, la comida queda marcada como **Terminada**.

La app arranca **vacía, sin datos de ejemplo**: lo primero que vas a ver es la pantalla para crear tu primer tupper o comida.

## Cómo calcula

Desde `src/lib/calc.ts`, para cada comida:

```text
contenido        = peso del tupper lleno − tara
porción          = contenido ÷ días
peso objetivo hoy = tara + contenido − porción × (día actual − 1)
```

Por ejemplo, con tara de 320 g, peso lleno de 1320 g y 4 días: el contenido es 1000 g, cada porción 250 g, y los pesos objetivo son 1320 g, 1070 g, 820 g y 570 g — el último día te queda solo la porción. Cada ingrediente muestra además sus gramos por día (total ÷ días).

Se valida que los días sean mayores a 0 y que el peso lleno no sea menor que la tara; si falta el peso lleno, la tarjeta avisa en vez de mostrar un número.

## Funcionalidades

- **Comidas:** crear, editar y eliminar, con nombre, días, ingredientes (nombre y gramos, reordenables) e ícono/color propios.
- **Seguimiento diario:** avance de día con un toque, barra de progreso y estado *Terminada*.
- **Tuppers reutilizables:** catálogo con nombre y tara; la tara de la comida se mantiene sincronizada si el tupper cambia. Al borrar un tupper podés reasignar sus comidas a otro.
- **Gestos:** swipe para borrar en la lista (con confirmación y opción de deshacer por 6 segundos) y para quitar ingredientes en el formulario.
- **Tema claro/oscuro** con preferencia guardada, y fondo animado con degradado fluido (shader WebGL) que respeta `prefers-reduced-motion`.
- **Respaldo:** exportar/importar todas las comidas y tuppers a un JSON (la importación valida el formato antes de tocar los datos).
- **PWA instalable** y offline: caché de recursos estáticos vía service worker (`autoUpdate`).
- **100 % local:** sin cuentas ni servidor; los datos viven en tu navegador (IndexedDB) y no salen de ahí.

## Tecnologías

| Área | Librería |
| --- | --- |
| UI | React 19 + TypeScript |
| Build | Vite 8 (`@vitejs/plugin-react`, HTTPS local con `vite-plugin-mkcert`) |
| Estilos | Tailwind CSS v4 (tokens M3 en `src/index.css`) |
| Fondo animado | `@paper-design/shaders-react` (degradado mesh en WebGL) |
| Datos | Dexie (IndexedDB) |
| PWA | `vite-plugin-pwa` (Workbox) |
| Iconos / lint | Lucide React / Oxlint |

## Requisitos

- Node.js `^20.19.0 || >=22.12.0` (lo que pide Vite 8) — recomendado LTS reciente.
- npm.

## Instalación y uso

```bash
npm install
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con HTTPS local (`vite-plugin-mkcert`), expuesto en la red local (`host: true`): ideal para probar la PWA desde el celular. |
| `npm run build` | Type-check (`tsc -b`) y build de producción en `dist/`. |
| `npm run preview` | Sirve el build localmente para previsualizarlo. |
| `npm run lint` | Analiza el código con Oxlint. |

## Estructura del proyecto

```text
src/
  components/
    AnimatedBackground.tsx  # Fondo con shader (@paper-design/shaders-react)
    AnimatedGrams.tsx       # Número animado del peso objetivo
    MealDetail.tsx          # Detalle y avance de día de una comida
    MealForm.tsx            # Alta/edición de comidas e ingredientes
    TuppersManager.tsx      # Catálogo de tuppers
    ui.tsx                  # Sheet, Snackbar y ConfirmDialog
  hooks/
    useAnimatedNumber.ts    # Animación de contadores
    useDragSwipe.ts         # Swipe para borrar y reordenar
  lib/
    calc.ts                 # Fórmulas, parseo y formato de gramos
    db.ts                   # Persistencia en IndexedDB e import/export JSON
    mealIcons.tsx           # Catálogo de íconos y colores por comida
  App.tsx                   # Estado principal, navegación y tema
  types.ts                  # Tipos de dominio (Meal, Tupper, Ingredient)
  index.css                 # Tokens de tema (claro/oscuro) y estilos base
  main.tsx                  # Punto de entrada
```

## Datos y privacidad

- Las comidas y tuppers se guardan **solo en este navegador** (IndexedDB, base `mealify`). No hay servidor ni telemetría.
- El tema elegido se guarda en `localStorage` (`balanza-theme`).
- Usá **Exportar JSON** para respaldar o mover tus datos a otro dispositivo/navegador, e **Importar JSON** para restaurarlos (reemplaza todo lo actual, previa validación).
- Borrar los datos del sitio en el navegador borra también tus comidas: sin un respaldo exportado, no se pueden recuperar.
