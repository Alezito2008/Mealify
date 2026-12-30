import { useState } from 'react';
import { Check, GripVertical, Minus, Plus, Trash2 } from 'lucide-react';
import { defaultMealName, fmt, parseNum, uid } from '../lib/calc';
import { MEAL_COLORS, MEAL_ICONS, colorDef, iconDef } from '../lib/mealIcons';
import { useSwipeDelete, useVerticalSort } from '../hooks/useDragSwipe';
import type { Meal, Tupper } from '../types';
import { Field, GramsField, TopErrorToast, inputClass, primaryBtn } from './ui';

interface Props {
  initial?: Meal | null;
  tuppers: Tupper[];
  existingNames?: string[];
  onSave: (meal: Meal) => void;
  onCreateTupper: (t: Tupper) => void;
}

type Row = { id: string; name: string; grams: string };
const MANUAL = '__manual__';
const emptyRow = (): Row => ({ id: uid(), name: '', grams: '' });
const isEmpty = (r: Row) => r.name.trim() === '' && r.grams.trim() === '';

function IngredientRow({
  row, index, registerRef, handleProps, isDragged, dragOffset, onChange, onRemove,
}: {
  row: Row; index: number;
  registerRef: (id: string) => (el: HTMLElement | null) => void;
  handleProps: (id: string) => Record<string, (e: React.PointerEvent<HTMLElement>) => void>;
  isDragged: boolean; dragOffset: number;
  onChange: (patch: Partial<Row>) => void;
  onRemove: () => void;
}) {
  const { offsetX, dragging, swipeProps } = useSwipeDelete(onRemove);
  // Sin `w-full` heredado: en grid, cada celda manda (nombre 1fr / gramos 6rem).
  const ingClass =
    'min-h-11 w-full min-w-0 rounded-3xl border border-outline-variant/50 bg-surface-container-high px-3.5 text-base font-medium text-on-surface placeholder:text-on-surface-variant caret-primary outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/50';
  return (
    <div
      ref={registerRef(row.id)}
      data-sort-item={row.id}
      className={`relative overflow-hidden rounded-3xl ${isDragged ? 'z-20 shadow-pop' : ''}`}
      style={isDragged ? { transform: `translateY(${dragOffset}px) scale(1.02)` } : undefined}
    >
      <div className="animate-rise">
        <div className="absolute inset-0 flex items-center justify-end bg-error-container pr-5 text-on-error-container" aria-hidden>
          <Trash2 size={22} />
        </div>
        <div
          {...swipeProps}
          className="relative flex min-w-0 items-center gap-1 rounded-3xl bg-surface-container p-2 [touch-action:pan-y]"
          style={{
            transform: `translateX(${offsetX}px)`,
            transition: dragging ? 'none' : 'transform 240ms cubic-bezier(0.22,1,0.36,1)',
          }}
        >
          <span
            {...handleProps(row.id)}
            data-drag-handle
            role="button"
            aria-label="Arrastrar para reordenar"
            className="flex min-h-12 min-w-8 shrink-0 cursor-grab touch-none items-center justify-center text-on-surface-variant active:cursor-grabbing"
          >
            <GripVertical size={22} />
          </span>
          <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_6rem] gap-2">
            <input
              className={ingClass}
              placeholder="Ej. Arroz"
              value={row.name}
              aria-label={`Ingrediente ${index + 1}`}
              onChange={(e) => onChange({ name: e.target.value })}
            />
            <div className="relative min-w-0">
              <input
                className={`${ingClass} pr-8 tabular-nums`}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="0"
                value={row.grams}
                aria-label={`Gramos totales del ingrediente ${index + 1}`}
                onChange={(e) => onChange({ grams: e.target.value })}
              />
              <span aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-bold text-on-surface-variant">g</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MealForm({ initial, tuppers, existingNames = [], onSave, onCreateTupper }: Props) {
  const [nombre, setNombre] = useState(initial?.name ?? '');
  const [dias, setDias] = useState(initial?.dias ?? 1);
  const [tupperSel, setTupperSel] = useState<string>(initial?.tupperId ?? tuppers[0]?.id ?? MANUAL);
  const [taraManual, setTaraManual] = useState(initial && !initial.tupperId ? String(initial.tara) : '');
  const [pesoTotal, setPesoTotal] = useState(initial?.totalWeight != null ? String(initial.totalWeight) : '');
  const [rows, setRows] = useState<Row[]>(() => {
    const base = initial?.ingredients.length
      ? initial.ingredients.map((i) => ({ id: i.id, name: i.name, grams: String(i.grams) }))
      : [];
    return [...base, emptyRow()];
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [iconId, setIconId] = useState(initial?.icon ?? 'utensils');
  const [colorId, setColorId] = useState(initial?.color ?? 'teal');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showNewTupper, setShowNewTupper] = useState(false);
  const [newTName, setNewTName] = useState('');
  const [newTTara, setNewTTara] = useState('');

  const selectedTupper = tuppers.find((t) => t.id === tupperSel);
  const tara = tupperSel === MANUAL ? parseNum(taraManual) : (selectedTupper?.tara ?? null);

  // Placeholder dinámico: suma de ingredientes + tara.
  const ingredientsSum = rows.reduce((s, r) => {
    const g = parseNum(r.grams);
    return s + (r.name.trim() && g != null && g > 0 ? g : 0);
  }, 0);
  const computedTotal = tara != null && ingredientsSum > 0 ? ingredientsSum + tara : null;
  const pesoPlaceholder = computedTotal != null ? fmt(computedTotal) : '0';

  const { dragId, dragOffset, registerRef, handleProps } = useVerticalSort(
    rows.map((r) => r.id),
    (from, to) =>
      setRows((prev) => {
        const next = [...prev];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return next;
      }),
  );

  const updateRow = (id: string, patch: Partial<Row>) =>
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      if (idx < 0) return prev;
      const next = prev.map((r) => (r.id === id ? { ...r, ...patch } : r));
      // Limpiar ambos campos borra la fila (salvo que sea la única vacía).
      if (isEmpty(next[idx]) && next.length > 1) {
        next.splice(idx, 1);
      }
      // Siempre una fila vacía al final.
      if (next.length === 0 || !isEmpty(next[next.length - 1])) next.push(emptyRow());
      return next;
    });

  const removeRow = (id: string) =>
    setRows((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (next.length === 0 || !isEmpty(next[next.length - 1])) next.push(emptyRow());
      return next;
    });

  const crearTupperAlVuelo = () => {
    const g = parseNum(newTTara);
    const errs: string[] = [];
    if (!newTName.trim()) errs.push('Ponéle un nombre al tupper nuevo.');
    if (g == null || g < 0) errs.push('La tara del tupper nuevo tiene que ser ≥ 0 g.');
    if (errs.length) return setErrors(errs);
    const t: Tupper = { id: uid(), name: newTName.trim(), tara: g! };
    onCreateTupper(t);
    setTupperSel(t.id);
    setShowNewTupper(false);
    setNewTName(''); setNewTTara('');
    setErrors([]);
  };

  const previewName = defaultMealName(existingNames);

  const guardar = () => {
    const errs: string[] = [];
    const finalName = nombre.trim() || previewName;
    if (!(dias >= 1 && dias <= 30)) errs.push('Los días tienen que estar entre 1 y 30.');
    if (tupperSel === MANUAL) {
      const g = parseNum(taraManual);
      if (g == null || g < 0) errs.push('Cargá la tara o elegí un tupper guardado.');
    } else if (!selectedTupper) {
      errs.push('Elegí un tupper guardado o creá uno nuevo.');
    }
    // Vacío ⇒ usar el calculado (ingredientes + tara).
    let total: number | null = null;
    if (pesoTotal.trim() !== '') {
      total = parseNum(pesoTotal);
      if (total == null) errs.push('El peso total tiene que ser un número válido.');
    } else {
      total = computedTotal;
    }
    if (total != null && tara != null && total < tara) {
      errs.push(`El peso total (${fmt(total)} g) no puede ser menor que la tara (${fmt(tara)} g).`);
    }
    const ingredients: Meal['ingredients'] = [];
    // Filas con ambos campos vacíos se ignoran: nunca son error.
    const filled = rows.filter((r) => !isEmpty(r));
    filled.forEach((r) => {
      const g = parseNum(r.grams);
      if (!r.name.trim()) errs.push('Un ingrediente tiene gramos sin nombre.');
      else if (g == null || g <= 0) errs.push(`"${r.name.trim()}" necesita gramos totales mayores a 0.`);
      else ingredients.push({ id: r.id, name: r.name.trim(), grams: g });
    });
    setErrors(errs);
    if (errs.length) return;

    onSave({
      id: initial?.id ?? uid(),
      name: finalName,
      dias,
      tupperId: tupperSel === MANUAL ? null : tupperSel,
      tara: tara ?? 0,
      totalWeight: total,
      currentDay: initial ? Math.min(Math.max(1, initial.currentDay), dias + 1) : 1,
      ingredients,
      icon: iconId,
      color: colorId,
    });
  };

  return (
    <>
      <TopErrorToast errors={errors} onClose={() => setErrors([])} />
      <form id="meal-form" className="w-full min-w-0 space-y-3" onSubmit={(e) => { e.preventDefault(); guardar(); }} noValidate>
        <div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPickerOpen((o) => !o)}
              aria-label="Elegir ícono y color"
              aria-expanded={pickerOpen}
              className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full shadow-card transition active:scale-95 ${colorDef(colorId).avatarClass}`}
            >
              {(() => { const I = iconDef(iconId).Icon; return <I size={24} />; })()}
            </button>
            <p className="min-w-0 flex-1 truncate text-lg font-extrabold tracking-tight">
              {nombre.trim() || previewName}
            </p>
          </div>

          {pickerOpen && (
            <div className="animate-rise mt-3 space-y-4 rounded-3xl bg-surface-container p-4">
              <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Ícono">
                {MEAL_ICONS.map(({ id, label, Icon }) => (
                  <button
                    key={id} type="button" role="radio" aria-checked={iconId === id} aria-label={label}
                    onClick={() => setIconId(id)}
                    className={`flex min-h-11 items-center justify-center rounded-2xl transition active:scale-95 ${
                      iconId === id ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface'
                    }`}
                  >
                    <Icon size={24} />
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Color">
                {MEAL_COLORS.map((c) => (
                  <button
                    key={c.id} type="button" role="radio" aria-checked={colorId === c.id} aria-label={c.label}
                    onClick={() => setColorId(c.id)}
                    className={`flex min-h-10 min-w-10 items-center justify-center rounded-full transition active:scale-95 ${c.swatchClass} ${
                      colorId === c.id ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface-container' : ''
                    }`}
                  >
                    {colorId === c.id && <Check size={18} className="text-on-surface" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <Field label="Nombre">
          <input className={inputClass} placeholder="Ej. Ensalada de pollo" value={nombre}
            onChange={(e) => setNombre(e.target.value)} />
        </Field>

        <Field label="Días">
          <div className="flex items-center justify-between rounded-3xl bg-surface-container-high px-2 py-2">
            <button type="button" aria-label="Menos días" onClick={() => setDias((d) => Math.max(1, d - 1))}
              disabled={dias <= 1}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-surface-container text-on-surface transition active:scale-[0.95] disabled:opacity-30">
              <Minus size={22} />
            </button>
            <span className="text-2xl font-extrabold tabular-nums">{dias}</span>
            <button type="button" aria-label="Más días" onClick={() => setDias((d) => Math.min(30, d + 1))}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-surface-container text-on-surface transition active:scale-[0.95]">
              <Plus size={22} />
            </button>
          </div>
        </Field>

        <fieldset className="min-w-0">
          <legend className="mb-2 text-[13px] font-semibold text-on-surface-variant normal-case tracking-normal">Tupper</legend>
          <div className="flex min-w-0 gap-2">
            <select className={`${inputClass} min-w-0 flex-1 appearance-none`} value={tupperSel}
              onChange={(e) => setTupperSel(e.target.value)} aria-label="Tupper">
              {tuppers.map((t) => <option key={t.id} value={t.id}>{t.name} · {fmt(t.tara)} g</option>)}
              <option value={MANUAL}>Manual…</option>
            </select>
            <button type="button" onClick={() => setShowNewTupper((s) => !s)} aria-label="Nuevo tupper"
              className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-on-primary transition active:scale-[0.95]">
              <Plus size={24} />
            </button>
          </div>

          {showNewTupper && (
            <div className="animate-rise mt-3 space-y-3 rounded-3xl bg-surface-container p-4">
              <Field label="Nombre">
                <input className={inputClass} placeholder="Ej. Rectangular" value={newTName}
                  onChange={(e) => setNewTName(e.target.value)} />
              </Field>
              <Field label="Tara">
                <GramsField>
                  <input className={`${inputClass} pr-10 tabular-nums`} type="number" min="0" step="any" inputMode="decimal" placeholder="0" value={newTTara}
                    onChange={(e) => setNewTTara(e.target.value)} />
                </GramsField>
              </Field>
              <button type="button" onClick={crearTupperAlVuelo} className={`${primaryBtn} w-full`}>
                Crear y usar
              </button>
            </div>
          )}

          {tupperSel === MANUAL && (
            <div className="animate-rise mt-3">
              <Field label="Tara">
                <GramsField>
                  <input className={`${inputClass} pr-10 tabular-nums`} type="number" min="0" step="any" inputMode="decimal" placeholder="0" value={taraManual}
                    onChange={(e) => setTaraManual(e.target.value)} />
                </GramsField>
              </Field>
            </div>
          )}
        </fieldset>

        <Field label="Peso total">
          <GramsField>
            <input className={`${inputClass} pr-10 tabular-nums`} type="number" min="0" step="any" inputMode="decimal" placeholder={pesoPlaceholder}
              value={pesoTotal} onChange={(e) => setPesoTotal(e.target.value)} />
          </GramsField>
        </Field>

        <fieldset className="min-w-0">
          <legend className="mb-2 text-[13px] font-semibold text-on-surface-variant normal-case tracking-normal">Ingredientes</legend>
          <div className="min-w-0 space-y-2.5 overflow-hidden">
            {rows.map((r, idx) => (
              <IngredientRow
                key={r.id}
                row={r} index={idx}
                registerRef={registerRef} handleProps={handleProps}
                isDragged={dragId === r.id} dragOffset={dragOffset}
                onChange={(patch) => updateRow(r.id, patch)}
                onRemove={() => removeRow(r.id)}
              />
            ))}
          </div>
        </fieldset>
      </form>
    </>
  );
}
