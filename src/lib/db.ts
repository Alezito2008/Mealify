import Dexie, { type Table } from 'dexie';
import type { AppData, Meal, Tupper } from '../types';
import { uid } from './calc';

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

export function seedData(): AppData {
  return {
    tuppers: [
      { id: 'tupper-chico', name: 'Chico', tara: 180 },
      { id: 'tupper-grande', name: 'Grande', tara: 320 },
    ],
    meals: [
      {
        id: 'meal-ensalada', name: 'Ensalada', dias: 4, sortOrder: 0,
        tupperId: 'tupper-grande', tara: 320, totalWeight: 1320, currentDay: 1,
        ingredients: [
          { id: uid(), name: 'Lechuga', grams: 400 },
          { id: uid(), name: 'Tomate', grams: 300 },
          { id: uid(), name: 'Zanahoria', grams: 200 },
          { id: uid(), name: 'Huevo', grams: 100 },
        ],
      },
      {
        id: 'meal-pescado', name: 'Pescado', dias: 3, sortOrder: 1,
        tupperId: 'tupper-chico', tara: 180, totalWeight: 780, currentDay: 1,
        ingredients: [
          { id: uid(), name: 'Pescado', grams: 450 },
          { id: uid(), name: 'Arroz', grams: 150 },
        ],
      },
    ],
  };
}

/** Carga todo; precarga ejemplos solo la primera vez (flag en meta). */
export async function loadAll(): Promise<AppData> {
  const [tuppers, meals, seeded] = await Promise.all([
    db.tuppers.toArray(), db.meals.toArray(), db.meta.get('seeded'),
  ]);
  if (!seeded) {
    const seed = seedData();
    await db.transaction('rw', db.tuppers, db.meals, db.meta, async () => {
      await db.meta.put({ key: 'seeded', value: '1' });
      if (tuppers.length === 0 && meals.length === 0) {
        await db.tuppers.bulkAdd(seed.tuppers);
        await db.meals.bulkAdd(seed.meals);
        return seed;
      }
    });
    return { tuppers, meals };
  }
  return { tuppers, meals };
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
    await db.meta.put({ key: 'seeded', value: '1' });
    if (data.tuppers.length) await db.tuppers.bulkAdd(data.tuppers);
    if (data.meals.length) await db.meals.bulkAdd(data.meals);
  });
}

export function exportJSON(data: AppData): string {
  return JSON.stringify(data, null, 2);
}
