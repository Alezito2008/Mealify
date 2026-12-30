import Dexie, { type Table } from 'dexie';
import type { AppData, Meal, Tupper } from '../types';

interface Meta { key: string; value: string; }

class MealifyDB extends Dexie {
  tuppers!: Table<Tupper, string>;
  meals!: Table<Meal, string>;
  meta!: Table<Meta, string>;
  constructor() {
    super('mealify');
    this.version(1).stores({ tuppers: 'id', meals: 'id', meta: 'key' });
  }
}

export const db = new MealifyDB();

/* Datos de ejemplo que versiones anteriores precargaban. Ya no se crean:
   la app arranca vacía. Solo quedan como referencia para limpiarlos una
   única vez de las bases ya existentes (ver loadAll). */
const SEED_TUPPERS: Tupper[] = [
  { id: 'tupper-chico', name: 'Chico', tara: 180 },
  { id: 'tupper-grande', name: 'Grande', tara: 320 },
];

const SEED_MEALS: Array<Omit<Meal, 'currentDay' | 'ingredients'> & {
  ingredients: Array<{ name: string; grams: number }>;
}> = [
  {
    id: 'meal-ensalada', name: 'Ensalada', dias: 4,
    tupperId: 'tupper-grande', tara: 320, totalWeight: 1320,
    ingredients: [
      { name: 'Lechuga', grams: 400 },
      { name: 'Tomate', grams: 300 },
      { name: 'Zanahoria', grams: 200 },
      { name: 'Huevo', grams: 100 },
    ],
  },
  {
    id: 'meal-pescado', name: 'Pescado', dias: 3,
    tupperId: 'tupper-chico', tara: 180, totalWeight: 780,
    ingredients: [
      { name: 'Pescado', grams: 450 },
      { name: 'Arroz', grams: 150 },
    ],
  },
];

/** ¿La comida sigue igual que el ejemplo precargado? (se ignora el día actual). */
function isUnchangedSeedMeal(meal: Meal): boolean {
  return SEED_MEALS.some((s) =>
    meal.id === s.id && meal.name === s.name && meal.dias === s.dias &&
    meal.tupperId === s.tupperId && meal.tara === s.tara &&
    meal.totalWeight === s.totalWeight &&
    meal.ingredients.length === s.ingredients.length &&
    meal.ingredients.every((i, idx) =>
      i.name === s.ingredients[idx].name && i.grams === s.ingredients[idx].grams),
  );
}

/**
 * Carga todo. La primera vez tras actualizar, borra los ejemplos precargados
 * que sigan sin cambios (una comida editada por el usuario se respeta) y
 * los tuppers de ejemplo que ya ninguna comida use. Corre una sola vez.
 */
export async function loadAll(): Promise<AppData> {
  const [tuppers, meals, cleaned] = await Promise.all([
    db.tuppers.toArray(), db.meals.toArray(), db.meta.get('seed-cleanup-v1'),
  ]);
  if (cleaned) return { tuppers, meals };

  const seedMeals = meals.filter(isUnchangedSeedMeal);
  const keptMeals = meals.filter((m) => !seedMeals.includes(m));
  const seedTuppers = tuppers.filter((t) =>
    SEED_TUPPERS.some((s) => s.id === t.id && s.name === t.name && s.tara === t.tara) &&
    !keptMeals.some((m) => m.tupperId === t.id),
  );

  await db.transaction('rw', db.tuppers, db.meals, db.meta, async () => {
    if (seedMeals.length) await db.meals.bulkDelete(seedMeals.map((m) => m.id));
    if (seedTuppers.length) await db.tuppers.bulkDelete(seedTuppers.map((t) => t.id));
    await db.meta.put({ key: 'seed-cleanup-v1', value: '1' });
  });

  return {
    tuppers: tuppers.filter((t) => !seedTuppers.includes(t)),
    meals: keptMeals,
  };
}

export const putMeal = (m: Meal) => db.meals.put(m);
export const deleteMeal = (id: string) => db.meals.delete(id);
export const putTupper = (t: Tupper) => db.tuppers.put(t);
export const deleteTupper = (id: string) => db.tuppers.delete(id);

/** Reemplazo completo (importar): valida la forma antes de tocar la DB. */
export function validateImport(raw: unknown): AppData {
  if (typeof raw !== 'object' || raw === null) throw new Error('El archivo no es un JSON válido.');
  const d = raw as Partial<AppData>;
  if (!Array.isArray(d.tuppers) || !Array.isArray(d.meals)) {
    throw new Error('Falta "tuppers" o "meals" en el archivo.');
  }
  const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  for (const t of d.tuppers) {
    if (!t || typeof t.id !== 'string' || typeof t.name !== 'string' || !num(t.tara)) {
      throw new Error('Un tupper del archivo tiene datos inválidos.');
    }
  }
  for (const m of d.meals) {
    if (!m || typeof m.id !== 'string' || typeof m.name !== 'string' ||
        !num(m.dias) || !num(m.tara) || !num(m.currentDay) || !Array.isArray(m.ingredients)) {
      throw new Error('Una comida del archivo tiene datos inválidos.');
    }
    if (m.totalWeight != null && !num(m.totalWeight)) throw new Error('Una comida tiene un peso inválido.');
    for (const i of m.ingredients) {
      if (!i || typeof i.name !== 'string' || !num(i.grams)) throw new Error('Un ingrediente tiene datos inválidos.');
    }
  }
  return d as AppData;
}

export async function replaceAll(data: AppData): Promise<void> {
  await db.transaction('rw', db.tuppers, db.meals, db.meta, async () => {
    await db.tuppers.clear();
    await db.meals.clear();
    if (data.tuppers.length) await db.tuppers.bulkAdd(data.tuppers);
    if (data.meals.length) await db.meals.bulkAdd(data.meals);
  });
}

export function exportJSON(data: AppData): string {
  return JSON.stringify(data, null, 2);
}
