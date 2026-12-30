export interface Tupper {
  id: string;
  name: string;
  /** Peso del tupper vacío, en gramos (tara). */
  tara: number;
}

export interface Ingredient {
  id: string;
  name: string;
  /** Gramos totales en la comida completa. */
  grams: number;
}

export interface Meal {
  id: string;
  name: string;
  dias: number;
  /** Id del tupper guardado elegido, o null si la tara se cargó a mano. */
  tupperId: string | null;
  /** Snapshot de la tara al elegir/crear (se mantiene sincronizado con el tupper). */
  tara: number;
  /** Peso del tupper lleno (g). Null si todavía no se cargó. */
  totalWeight: number | null;
  /** Día actual 1..dias. dias+1 = ya comió el último (terminada). */
  currentDay: number;
  ingredients: Ingredient[];
  /** Orden en la lista home (drag-and-drop). */
  sortOrder?: number;
  /** Íd del catálogo de íconos de comida (ver lib/mealIcons). */
  icon?: string;
  /** Íd del color del avatar (ver lib/mealIcons). */
  color?: string;
}

export interface AppData {
  tuppers: Tupper[];
  meals: Meal[];
}
