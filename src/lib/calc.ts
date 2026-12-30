import type { Meal } from '../types';

export const uid = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

/** Formatea gramos: sin decimales si es entero, 1 decimal si no. */
export function fmt(g: number): string {
  const r = Math.round(g * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1).replace('.', ',');
}

export interface MealMath {
  contenido: number | null;
  porcion: number | null;
  /** Peso objetivo del tupper entero en el día actual. */
  objetivoHoy: number | null;
  /** Mensaje si los datos no permiten calcular. */
  error: string | null;
}

/**
 * Fórmula exacta:
 *  contenido     = peso_total - tara
 *  porcion       = contenido / dias
 *  peso_objetivo = tara + contenido - porcion * (dia - 1)
 * Guardas: dias <= 0, peso_total < tara, peso_total null/inválido.
 */
export function mealMath(meal: Meal): MealMath {
  const invalid = (error: string): MealMath => ({
    contenido: null, porcion: null, objetivoHoy: null, error,
  });
  if (!(meal.dias > 0)) return invalid('La cantidad de días tiene que ser mayor a 0.');
  if (meal.totalWeight == null || Number.isNaN(meal.totalWeight)) {
    return invalid('Falta cargar el peso del tupper lleno.');
  }
  if (meal.totalWeight < meal.tara) {
    return invalid('El peso lleno no puede ser menor que la tara.');
  }
  const contenido = meal.totalWeight - meal.tara;
  const porcion = contenido / meal.dias;
  const diaIndex = Math.min(Math.max(meal.currentDay - 1, 0), meal.dias);
  const objetivoHoy = meal.tara + contenido - porcion * diaIndex;
  return { contenido, porcion, objetivoHoy, error: null };
}

export const isFinished = (meal: Meal) => meal.currentDay > meal.dias;

/** Gramos por día de un ingrediente (null si dias inválido). */
export function perDay(meal: Meal, grams: number): number | null {
  return meal.dias > 0 ? grams / meal.dias : null;
}

/** Nombre por defecto si queda vacío: `Comida 1`, `Comida 2`… primer hueco libre. */
export function defaultMealName(existing: string[]): string {
  const used = new Set<number>();
  for (const n of existing) {
    const m = n.trim().match(/^Comida\s*(?:\((\d+)\)|(\d+))$/i);
    if (m) used.add(Number(m[1] ?? m[2]));
  }
  let i = 1;
  while (used.has(i)) i++;
  return `Comida ${i}`;
}

/** Parsea "1234,5" / "1234.5" · null si vacío o inválido. */
export function parseNum(raw: string): number | null {
  const t = raw.trim().replace(',', '.');
  if (t === '') return null;
  const v = Number(t);
  return Number.isNaN(v) ? null : v;
}
