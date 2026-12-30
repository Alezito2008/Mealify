import {
  Apple, Beef, Carrot, Cherry, Coffee, Croissant, Drumstick, Egg, Fish, Milk,
  Pizza, Salad, Sandwich, Soup, UtensilsCrossed, Wheat, type LucideIcon,
} from 'lucide-react';
import type { Meal } from '../types';

export interface MealIconDef { id: string; label: string; Icon: LucideIcon; }
export const MEAL_ICONS: MealIconDef[] = [
  { id: 'utensils', label: 'Comida', Icon: UtensilsCrossed },
  { id: 'salad', label: 'Ensalada', Icon: Salad },
  { id: 'fish', label: 'Pescado', Icon: Fish },
  { id: 'soup', label: 'Sopa', Icon: Soup },
  { id: 'egg', label: 'Huevo', Icon: Egg },
  { id: 'pizza', label: 'Pizza', Icon: Pizza },
  { id: 'sandwich', label: 'Sándwich', Icon: Sandwich },
  { id: 'apple', label: 'Manzana', Icon: Apple },
  { id: 'carrot', label: 'Zanahoria', Icon: Carrot },
  { id: 'beef', label: 'Carne', Icon: Beef },
  { id: 'drumstick', label: 'Pollo', Icon: Drumstick },
  { id: 'cherry', label: 'Cereza', Icon: Cherry },
  { id: 'croissant', label: 'Medialuna', Icon: Croissant },
  { id: 'coffee', label: 'Café', Icon: Coffee },
  { id: 'wheat', label: 'Trigo', Icon: Wheat },
  { id: 'milk', label: 'Leche', Icon: Milk },
];

export interface MealColorDef { id: string; label: string; avatarClass: string; swatchClass: string; }
export const MEAL_COLORS: MealColorDef[] = [
  { id: 'teal', label: 'Verde', avatarClass: 'bg-primary-container text-on-primary-container', swatchClass: 'bg-primary' },
  { id: 'amber', label: 'Ámbar', avatarClass: 'bg-amber-200 text-amber-950', swatchClass: 'bg-amber-300' },
  { id: 'rose', label: 'Rosa', avatarClass: 'bg-rose-200 text-rose-950', swatchClass: 'bg-rose-300' },
  { id: 'sky', label: 'Celeste', avatarClass: 'bg-sky-200 text-sky-950', swatchClass: 'bg-sky-300' },
  { id: 'violet', label: 'Violeta', avatarClass: 'bg-violet-200 text-violet-950', swatchClass: 'bg-violet-300' },
  { id: 'orange', label: 'Naranja', avatarClass: 'bg-orange-200 text-orange-950', swatchClass: 'bg-orange-300' },
];

export function iconDef(id?: string): MealIconDef {
  return MEAL_ICONS.find((i) => i.id === id) ?? MEAL_ICONS[0];
}
export function colorDef(id?: string): MealColorDef {
  return MEAL_COLORS.find((c) => c.id === id) ?? MEAL_COLORS[0];
}

function heuristicIconId(name: string): string {
  const n = name.toLowerCase();
  if (/pescado|atún|atun|salmón|salmon|pollo/.test(n)) return 'fish';
  if (/ensalada|lechuga|verdura/.test(n)) return 'salad';
  if (/sopa|guiso|caldo/.test(n)) return 'soup';
  return 'utensils';
}

/** Ícono + clases de avatar de una comida (elegido > heurística por nombre > genérico). */
export function resolveMealVisual(meal: Pick<Meal, 'name' | 'icon' | 'color'>) {
  const Icon = iconDef(meal.icon ?? heuristicIconId(meal.name)).Icon;
  return { Icon, avatarClass: colorDef(meal.color).avatarClass };
}
