import { useEffect, useRef, useState } from 'react';
import {
  Box, Download, Moon, Pencil, Plus, Save, Scale, Sun, Trash2, Upload, UtensilsCrossed,
} from 'lucide-react';
import AnimatedBackground from './components/AnimatedBackground';
import AnimatedGrams from './components/AnimatedGrams';
import MealDetail from './components/MealDetail';
import MealForm from './components/MealForm';
import TuppersManager from './components/TuppersManager';
import { ConfirmDialog, Sheet, Snackbar } from './components/ui';
import { useSwipeDelete } from './hooks/useDragSwipe';
import { fmt, isFinished, mealMath } from './lib/calc';
import { resolveMealVisual } from './lib/mealIcons';
import {
  deleteMeal as dbDeleteMeal, deleteTupper as dbDeleteTupper,
  exportJSON, loadAll, putMeal, putTupper, replaceAll, validateImport,
} from './lib/db';
import type { AppData, Meal } from './types';

type Screen = { name: 'list' } | { name: 'detail'; mealId: string };
type SheetState =
  | { kind: 'meal-new' } | { kind: 'meal-edit'; meal: Meal } | { kind: 'tuppers' } | null;

const byOrder = (a: Meal, b: Meal) => (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER);

function MealCard({
  meal, index, onOpen, onEdit, onSwipeDelete,
}: {
  meal: Meal;
  index: number;
  onOpen: () => void; onEdit: () => void; onSwipeDelete: () => void;
}) {
  const math = mealMath(meal);
  const finished = isFinished(meal);
  const { Icon, avatarClass } = resolveMealVisual(meal);
  const { offsetX, dragging, swipeProps, suppressClick } = useSwipeDelete(onSwipeDelete);
  const open = () => { if (!suppressClick()) onOpen(); };
  const progress = finished ? 100 : Math.min(100, Math.max(0, ((meal.currentDay - 1) / Math.max(1, meal.dias)) * 100));

  return (
    <div
      className="animate-rise relative overflow-hidden rounded-card"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="absolute inset-0 flex items-center justify-end bg-error-container pr-6 text-on-error-container" aria-hidden>
        <Trash2 size={26} />
      </div>
      <article
        {...swipeProps}
        className="relative rounded-card bg-surface-container p-3.5 shadow-card ring-1 ring-outline-variant/25 [touch-action:pan-y]"
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: dragging ? 'none' : 'transform 240ms cubic-bezier(0.22,1,0.36,1)',
        }}
      >
        <div className="flex items-center gap-1">
          <button type="button" onClick={open} className="flex min-w-0 flex-1 items-center gap-2.5 text-left" aria-label={`Ver ${meal.name}`}>
            <span className={`flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full ${avatarClass}`}>
              <Icon size={21} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base leading-tight font-extrabold">{meal.name}</span>
              <span className="block text-xs text-on-surface-variant">
                {finished ? 'Terminada' : <>Día <span className="font-bold text-on-surface tabular-nums">{Math.min(meal.currentDay, meal.dias)} de {meal.dias}</span></>}
              </span>
            </span>
          </button>
          <span className="flex shrink-0 gap-1.5">
            <button type="button" data-no-swipe aria-label={`Editar ${meal.name}`} onClick={onEdit}
              className="flex min-h-10 min-w-10 items-center justify-center rounded-full bg-surface-container-high text-primary transition active:scale-90">
              <Pencil size={17} />
            </button>
            <button type="button" data-no-swipe aria-label={`Eliminar ${meal.name}`} onClick={onSwipeDelete}
              className="flex min-h-10 min-w-10 items-center justify-center rounded-full bg-surface-container-high text-error transition active:scale-90">
              <Trash2 size={17} />
            </button>
          </span>
        </div>

        <button type="button" onClick={open} className="mt-2.5 block w-full text-left" aria-label={`Ver detalle de ${meal.name}`}>
          <span className="flex items-end justify-between gap-2">
            <span className="min-w-0">
              {finished ? (
                <span className="text-2xl font-extrabold text-primary">Terminada</span>
              ) : math.objetivoHoy != null ? (
                <AnimatedGrams value={math.objetivoHoy} className="text-[2rem] leading-none font-extrabold text-primary" unitClassName="text-lg" />
              ) : (
                <span className="text-base font-semibold text-error">{math.error ?? 'Falta cargar el peso'}</span>
              )}
              <span className="mt-0.5 block text-[11px] font-semibold text-on-surface-variant">En la balanza hoy</span>
            </span>
          </span>

          <span className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {math.porcion != null && !finished && (
              <>
                <span className="rounded-full bg-surface-container-high px-2.5 py-1 text-[11px] font-semibold text-on-surface-variant">
                  Porción <span className="font-extrabold text-on-surface tabular-nums">{fmt(math.porcion)} g</span>
                </span>
                <span className="rounded-full bg-surface-container-high px-2.5 py-1 text-[11px] font-semibold text-on-surface-variant">
                  Tara <span className="font-extrabold text-on-surface tabular-nums">{fmt(meal.tara)} g</span>
                </span>
              </>
            )}
            {finished && (
              <span className="rounded-full bg-primary-container px-2.5 py-1 text-[11px] font-extrabold text-on-primary-container">Completada</span>
            )}
            <span className="ml-auto text-[11px] font-semibold text-on-surface-variant tabular-nums">
              Día {Math.min(meal.currentDay, meal.dias)}/{meal.dias}
            </span>
          </span>
          <span className="mt-2 block h-1 overflow-hidden rounded-full bg-surface-container-high" aria-hidden>
            <span
              className="block h-full rounded-full bg-primary transition-[width] duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </span>
        </button>
      </article>
    </div>
  );
}

export default function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: 'list' });
  const [sheet, setSheet] = useState<SheetState>(null);
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('balanza-theme') === 'dark'; } catch { return false; }
  });
  const [undoMeal, setUndoMeal] = useState<Meal | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Meal | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const snackTimer = useRef<number>(0);

  useEffect(() => { loadAll().then(setData).catch(() => setData({ tuppers: [], meals: [] })); }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('balanza-theme', dark ? 'dark' : 'light'); } catch { /* noop */ }
  }, [dark]);

  useEffect(() => () => window.clearTimeout(snackTimer.current), []);

  const showUndo = (meal: Meal) => {
    setUndoMeal(meal); setNotice(null);
    window.clearTimeout(snackTimer.current);
    snackTimer.current = window.setTimeout(() => setUndoMeal(null), 6000);
  };
  const showNotice = (msg: string) => {
    setUndoMeal(null); setNotice(msg);
    window.clearTimeout(snackTimer.current);
    snackTimer.current = window.setTimeout(() => setNotice(null), 6000);
  };

  const saveMeal = (meal: Meal) => {
    const isNew = !(data?.meals.some((m) => m.id === meal.id) ?? false);
    if (isNew && meal.sortOrder == null) meal = { ...meal, sortOrder: data?.meals.length ?? 0 };
    void putMeal(meal);
    setData((d) => d && ({
      ...d,
      meals: d.meals.some((m) => m.id === meal.id)
        ? d.meals.map((m) => (m.id === meal.id ? meal : m))
        : [...d.meals, { ...meal, sortOrder: meal.sortOrder ?? d.meals.length }],
    }));
  };

  const saveTupper = (t: import('./types').Tupper) => {
    void putTupper(t);
    setData((d) => {
      if (!d) return d;
      const exists = d.tuppers.some((x) => x.id === t.id);
      return {
        tuppers: exists ? d.tuppers.map((x) => (x.id === t.id ? t : x)) : [...d.tuppers, t],
        meals: d.meals.map((m) => {
          if (m.tupperId !== t.id) return m;
          const updated = { ...m, tara: t.tara };
          void putMeal(updated);
          return updated;
        }),
      };
    });
  };

  const deleteTupper = (id: string, reassignTo: string | null) => {
    void dbDeleteTupper(id);
    setData((d) => {
      if (!d) return d;
      const target = reassignTo ? d.tuppers.find((t) => t.id === reassignTo) : null;
      return {
        tuppers: d.tuppers.filter((t) => t.id !== id),
        meals: d.meals.map((m) => {
          if (m.tupperId !== id || !target) return m;
          const updated = { ...m, tupperId: target.id, tara: target.tara };
          void putMeal(updated);
          return updated;
        }),
      };
    });
    showNotice('Tupper eliminado.');
  };

  const removeMeal = (meal: Meal) => {
    void dbDeleteMeal(meal.id);
    setData((d) => d && ({ ...d, meals: d.meals.filter((m) => m.id !== meal.id) }));
    if (screen.name === 'detail') setScreen({ name: 'list' });
    showUndo(meal);
  };

  const restoreMeal = () => {
    if (!undoMeal) return;
    saveMeal(undoMeal);
    setUndoMeal(null);
    showNotice(`«${undoMeal.name}» restaurada.`);
  };

  const onImport = async (file: File) => {
    try {
      const parsed = validateImport(JSON.parse(await file.text()));
      await replaceAll(parsed);
      setData(parsed);
      setScreen({ name: 'list' });
      showNotice('Datos importados correctamente.');
    } catch (e) {
      showNotice(e instanceof Error ? e.message : 'No se pudo importar el archivo.');
    }
  };

  const onExport = () => {
    if (!data) return;
    const blob = new Blob([exportJSON(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'balanza-backup.json'; a.click();
    URL.revokeObjectURL(url);
  };

  const sortedMeals = data ? [...data.meals].sort(byOrder) : [];

  const selected = screen.name === 'detail' && data
    ? data.meals.find((m) => m.id === screen.mealId) : undefined;

  if (!data) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md items-center justify-center px-4">
        <p className="animate-pulse text-lg font-bold text-on-surface-variant">Cargando…</p>
      </main>
    );
  }

  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-md overflow-x-clip px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <AnimatedBackground />
      <div className="relative">
      {screen.name === 'list' && (
        <div className="animate-rise pb-6">
          <header className="flex items-center gap-2 rounded-[24px] bg-surface-container/90 px-2.5 py-2 shadow-card backdrop-blur">
            <span className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
              <Scale size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm leading-tight font-extrabold">
                {sortedMeals.filter((m) => !isFinished(m)).length} en curso
              </p>
              <p className="truncate text-[11px] leading-tight text-on-surface-variant">
                {sortedMeals.length} {sortedMeals.length === 1 ? 'comida' : 'comidas'} en total
              </p>
            </div>
            <button type="button" onClick={() => setDark((d) => !d)}
              aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-high text-primary transition active:scale-[0.95]">
              <span key={dark ? 'sun' : 'moon'} className="animate-tick flex">{dark ? <Sun size={20} /> : <Moon size={20} />}</span>
            </button>
            <button type="button" onClick={() => setSheet({ kind: 'tuppers' })}
              aria-label="Administrar tuppers"
              className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-surface-container-high px-3 text-sm font-bold text-primary transition active:scale-[0.95]">
              <Box size={18} /> Tuppers
            </button>
          </header>

          <button type="button" onClick={() => setSheet({ kind: 'meal-new' })}
            className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-base font-extrabold text-on-primary shadow-card transition active:scale-[0.98]">
            <Plus size={22} /> Nueva comida
          </button>

          <section className="mt-3 space-y-2.5" aria-label="Comidas activas">
            {sortedMeals.length === 0 && (
              <div className="rounded-card bg-surface-container-low p-8 text-center">
                <UtensilsCrossed className="mx-auto mb-3 text-on-surface-variant" size={36} />
                <p className="font-bold">Todavía no hay comidas</p>
                <p className="mt-1 text-on-surface-variant">Tocá «Nueva comida» para empezar.</p>
              </div>
            )}
            {sortedMeals.map((meal, i) => (
              <MealCard
                key={meal.id}
                meal={meal}
                index={i}
                onOpen={() => setScreen({ name: 'detail', mealId: meal.id })}
                onEdit={() => setSheet({ kind: 'meal-edit', meal })}
                onSwipeDelete={() => setConfirmDelete(meal)}
              />
            ))}
          </section>

          <footer className="mt-5 flex gap-2">
            <button type="button" onClick={onExport}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-surface-container-high px-3 text-sm font-bold text-on-surface transition active:scale-[0.97]">
              <Download size={18} /> Exportar JSON
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-surface-container-high px-3 text-sm font-bold text-on-surface transition active:scale-[0.97]">
              <Upload size={18} /> Importar JSON
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden"
              aria-label="Archivo JSON para importar"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void onImport(f); e.target.value = ''; }} />
          </footer>
        </div>
      )}

      {screen.name === 'detail' && selected && (
        <MealDetail
          meal={selected}
          onBack={() => setScreen({ name: 'list' })}
          onChange={saveMeal}
          onEdit={() => setSheet({ kind: 'meal-edit', meal: selected })}
          onDelete={() => setConfirmDelete(selected)}
        />
      )}
      {screen.name === 'detail' && !selected && (
        <div className="animate-rise">
          <p className="rounded-card bg-surface-container-low p-6 text-on-surface-variant">Esa comida ya no está.</p>
          <button type="button" onClick={() => setScreen({ name: 'list' })}
            className="mt-4 flex min-h-14 w-full items-center justify-center rounded-full bg-primary font-extrabold text-on-primary transition active:scale-[0.98]">
            Volver a comidas
          </button>
        </div>
      )}

      {(sheet?.kind === 'meal-new' || sheet?.kind === 'meal-edit') && (
        <Sheet
          title="" ariaLabel={sheet.kind === 'meal-new' ? 'Nueva comida' : 'Editar comida'}
          headerAction={
            <button type="submit" form="meal-form"
              className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-extrabold text-on-primary shadow-card transition active:scale-[0.95]">
              <Save size={17} /> Guardar
            </button>
          }
          onClose={() => setSheet(null)}
        >
          <MealForm
            initial={sheet.kind === 'meal-edit' ? sheet.meal : null}
            tuppers={data.tuppers}
            existingNames={data.meals.filter((m) => m.id !== (sheet.kind === 'meal-edit' ? sheet.meal.id : undefined)).map((m) => m.name)}
            onCreateTupper={saveTupper}
            onSave={(meal) => {
              saveMeal(meal); setSheet(null);
              if (sheet.kind === 'meal-new') setScreen({ name: 'detail', mealId: meal.id });
              else showNotice('Comida actualizada.');
            }}
          />
        </Sheet>
      )}
      {sheet?.kind === 'tuppers' && (
        <Sheet title="Mis tuppers" onClose={() => setSheet(null)}>
          <TuppersManager tuppers={data.tuppers} meals={data.meals}
            onSaveTupper={saveTupper} onDeleteTupper={deleteTupper} />
        </Sheet>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={`¿Borrar «${confirmDelete.name}»?`}
          body="Podés deshacerlo desde el aviso de abajo."
          confirmLabel="Borrar"
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => { const m = confirmDelete; setConfirmDelete(null); removeMeal(m); }}
        />
      )}

      {undoMeal && <Snackbar message={`«${undoMeal.name}» eliminada.`} onUndo={restoreMeal} onClose={() => setUndoMeal(null)} />}
      {!undoMeal && notice && <Snackbar message={notice} onClose={() => setNotice(null)} />}
      </div>
    </div>
  );
}
