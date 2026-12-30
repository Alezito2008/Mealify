import { useEffect, useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Pencil, Save, Trash2, UtensilsCrossed } from 'lucide-react';
import AnimatedGrams from './AnimatedGrams';
import { fmt, isFinished, mealMath, parseNum, perDay } from '../lib/calc';
import { resolveMealVisual } from '../lib/mealIcons';
import type { Meal } from '../types';
import { Field, GramsField, TopErrorToast, inputClass, primaryBtn } from './ui';

interface Props {
  meal: Meal;
  onBack: () => void;
  onChange: (meal: Meal) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export default function MealDetail({ meal, onBack, onChange, onEdit, onDelete }: Props) {
  const math = mealMath(meal);
  const finished = isFinished(meal);
  const { Icon, avatarClass } = resolveMealVisual(meal);
  const [pesoInput, setPesoInput] = useState(meal.totalWeight != null ? String(meal.totalWeight) : '');
  const [pesoError, setPesoError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setPesoInput(meal.totalWeight != null ? String(meal.totalWeight) : '');
  }, [meal.id, meal.totalWeight]);

  const setDay = (day: number) =>
    onChange({ ...meal, currentDay: Math.min(Math.max(day, 1), meal.dias + 1) });

  const progress = finished ? 100 : Math.min(100, Math.max(0, ((meal.currentDay - 1) / Math.max(1, meal.dias)) * 100));

  // Vacío ⇒ suma de ingredientes + tara.
  const computedTotal = (() => {
    const sum = meal.ingredients.reduce((s, i) => s + i.grams, 0);
    return sum > 0 ? sum + meal.tara : null;
  })();

  const markSaved = () => {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const guardarPeso = () => {
    if (pesoInput.trim() === '') {
      if (computedTotal == null) { setPesoError('Cargá el peso total en gramos.'); return; }
      setPesoError('');
      onChange({ ...meal, totalWeight: computedTotal });
      setPesoInput(String(computedTotal));
      markSaved();
      return;
    }
    const v = parseNum(pesoInput);
    if (v == null || v < 0) { setPesoError('El peso tiene que ser un número válido en gramos.'); return; }
    if (v < meal.tara) { setPesoError(`El peso total no puede ser menor que la tara (${fmt(meal.tara)} g).`); return; }
    setPesoError('');
    onChange({ ...meal, totalWeight: v });
    markSaved();
  };

  return (
    <div className="animate-rise pb-6">
      <TopErrorToast errors={pesoError ? [pesoError] : []} onClose={() => setPesoError('')} />

      {/* Barra superior */}
      <div className="flex items-center gap-2">
        <button type="button" onClick={onBack}
          className="flex min-h-9 items-center gap-1 rounded-full bg-surface-container-high px-3 text-[13px] font-bold text-primary shadow-card transition active:scale-95">
          <ArrowLeft size={18} /> Comidas
        </button>
        <span className="flex-1" />
        <button type="button" onClick={onEdit}
          className="flex min-h-9 items-center gap-1.5 rounded-full bg-primary-container px-3.5 text-[13px] font-extrabold text-on-primary-container shadow-card transition active:scale-95">
          <Pencil size={16} /> Editar
        </button>
      </div>

      <div className="mt-2.5 flex items-center gap-2.5 px-0.5">
        <span className={`flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-full ${avatarClass}`}>
          <Icon size={20} />
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-xl leading-tight font-extrabold tracking-tight">{meal.name}</h2>
          <p className="text-xs text-on-surface-variant">
            Día <span className="font-bold text-on-surface tabular-nums">{Math.min(meal.currentDay, meal.dias)} de {meal.dias}</span>
            {' · '}Tara <span className="font-bold text-on-surface tabular-nums">{fmt(meal.tara)} g</span>
          </p>
        </div>
      </div>
      <div className="mx-0.5 mt-2 h-1 overflow-hidden rounded-full bg-surface-container" aria-hidden>
        <div className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out" style={{ width: `${progress}%` }} />
      </div>

      {/* Peso objetivo */}
      <section className="mt-2.5 rounded-card bg-surface-container p-3.5 shadow-card">
        {finished ? (
          <div className="text-center">
            <span className="mx-auto mb-2 flex min-h-12 min-w-12 w-fit items-center justify-center rounded-full bg-primary-container text-on-primary-container">
              <Check size={28} />
            </span>
            <p className="text-xs font-semibold text-on-surface-variant">Terminada</p>
            <p className="mt-0.5 text-3xl font-extrabold text-primary">¡Listo!</p>
          </div>
        ) : math.objetivoHoy != null ? (
          <>
            <p className="text-center text-xs font-semibold text-on-surface-variant">En la balanza hoy</p>
            <p className="mt-0.5 text-center leading-none">
              <AnimatedGrams value={math.objetivoHoy} className="text-4xl font-extrabold text-primary" unitClassName="text-xl" />
            </p>
          </>
        ) : (
          <>
            <p className="text-center text-xs font-semibold text-on-surface-variant">Sin peso todavía</p>
            <p className="mt-2 text-center text-base text-on-surface-variant">{math.error ?? 'Cargá abajo el peso total.'}</p>
          </>
        )}

        <div className="mt-3 flex items-center justify-between gap-3">
          <button type="button" aria-label="Día anterior" onClick={() => setDay(meal.currentDay - 1)}
            disabled={meal.currentDay <= 1}
            className="flex min-h-10 min-w-10 items-center justify-center rounded-full bg-surface-container-high text-on-surface transition active:scale-[0.92] disabled:opacity-30">
            <ChevronLeft size={22} />
          </button>
          <p className="text-center text-base font-extrabold">
            Día {Math.min(meal.currentDay, meal.dias)}{' '}
            <span className="font-semibold text-on-surface-variant">de {meal.dias}</span>
          </p>
          <button type="button" aria-label="Día siguiente" onClick={() => setDay(meal.currentDay + 1)}
            disabled={meal.currentDay > meal.dias}
            className="flex min-h-10 min-w-10 items-center justify-center rounded-full bg-surface-container-high text-on-surface transition active:scale-[0.92] disabled:opacity-30">
            <ChevronRight size={22} />
          </button>
        </div>

        <button type="button" onClick={() => setDay(meal.currentDay + 1)} disabled={finished}
          className={`${primaryBtn} mt-2.5 w-full text-sm`}>
          <Check size={19} /> {finished ? 'Ya comiste todo' : 'Ya comí hoy'}
        </button>
      </section>

      {/* Ingredientes por día */}
      {meal.ingredients.length > 0 && (
        <section className="animate-rise mt-2.5 rounded-card bg-surface-container-low p-3.5" style={{ animationDelay: '80ms' }}>
          <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-on-surface">
            <UtensilsCrossed size={16} className="text-on-surface-variant" /> Por día
          </h3>
          <ul className="mt-2 space-y-1.5">
            {meal.ingredients.map((ing) => {
              const pd = perDay(meal, ing.grams);
              return (
                <li key={ing.id} className="flex items-center justify-between gap-3 rounded-3xl bg-surface-container px-3.5 py-2">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{ing.name}</span>
                    <span className="block text-xs text-on-surface-variant tabular-nums">{fmt(ing.grams)} g en total</span>
                  </span>
                  <span className="shrink-0 self-center text-[15px] font-extrabold tabular-nums text-primary">
                    {pd != null ? `${fmt(pd)} g` : '—'}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Peso total */}
      <section className="animate-rise mt-2.5 rounded-card bg-surface-container-low p-3.5" style={{ animationDelay: '160ms' }}>
        <Field label="Peso total">
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <GramsField>
                <input className={`${inputClass} pr-10 tabular-nums`} type="number" min="0" step="any" inputMode="decimal"
                  placeholder={computedTotal != null ? fmt(computedTotal) : '0'} value={pesoInput}
                  onChange={(e) => { setPesoInput(e.target.value); setPesoError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && guardarPeso()} aria-label="Peso total" />
              </GramsField>
            </div>
            <button type="button" onClick={guardarPeso} className={`${primaryBtn} shrink-0`}>
              {saved ? <Check size={18} /> : <Save size={18} />} {saved ? '¡Guardado!' : 'Guardar'}
            </button>
          </div>
        </Field>
        <dl className="mt-2.5 grid grid-cols-3 gap-2 text-center">
          {[
            ['Tara', `${fmt(meal.tara)} g`],
            ['Por porción', math.porcion != null ? `${fmt(math.porcion)} g` : '—'],
            ['Contenido', math.contenido != null ? `${fmt(math.contenido)} g` : '—'],
          ].map(([dt, dd]) => (
            <div key={dt} className="rounded-3xl bg-surface-container px-2 py-1.5">
              <dt className="text-[11px] font-semibold text-on-surface-variant">{dt}</dt>
              <dd className="mt-0.5 text-sm font-extrabold tabular-nums">{dd}</dd>
            </div>
          ))}
        </dl>
      </section>

      <button type="button" onClick={onDelete}
        className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-full text-[13px] font-bold text-error transition active:scale-[0.97]">
        <Trash2 size={17} /> Borrar comida
      </button>
    </div>
  );
}
