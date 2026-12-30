import { useState } from 'react';
import { Box, Pencil, Plus, Trash2, ArrowLeft, TriangleAlert } from 'lucide-react';
import type { Meal, Tupper } from '../types';
import TupperForm from './TupperForm';
import { inputClass, primaryBtn, tonalBtn } from './ui';

interface Props {
  tuppers: Tupper[];
  meals: Meal[];
  onSaveTupper: (t: Tupper) => void;
  /** reassignTo: null si no está en uso. */
  onDeleteTupper: (id: string, reassignTo: string | null) => void;
}

type Mode = { kind: 'list' } | { kind: 'new' } | { kind: 'edit'; tupper: Tupper } | { kind: 'delete'; tupper: Tupper };

export default function TuppersManager({ tuppers, meals, onSaveTupper, onDeleteTupper }: Props) {
  const [mode, setMode] = useState<Mode>({ kind: 'list' });
  const [reassign, setReassign] = useState('');
  const countOf = (id: string) => meals.filter((m) => m.tupperId === id).length;

  if (mode.kind === 'new' || mode.kind === 'edit') {
    return (
      <div className="animate-rise">
        <button type="button" onClick={() => setMode({ kind: 'list' })}
          className="mb-3 flex min-h-12 items-center gap-1 rounded-full px-2 font-bold text-primary transition active:scale-95">
          <ArrowLeft size={20} /> Tuppers
        </button>
        <TupperForm
          initial={mode.kind === 'edit' ? mode.tupper : null}
          onSave={(t) => { onSaveTupper(t); setMode({ kind: 'list' }); }}
        />
      </div>
    );
  }

  if (mode.kind === 'delete') {
    const t = mode.tupper;
    const n = countOf(t.id);
    const others = tuppers.filter((x) => x.id !== t.id);
    const target = others.find((x) => x.id === reassign) ?? others[0];
    return (
      <div className="animate-rise space-y-4">
        <button type="button" onClick={() => setMode({ kind: 'list' })}
          className="flex min-h-12 items-center gap-1 rounded-full px-2 font-bold text-primary transition active:scale-95">
          <ArrowLeft size={20} /> Tuppers
        </button>
        <div className="rounded-3xl bg-error-container px-5 py-4 text-on-error-container">
          <p className="flex items-center gap-2 font-extrabold"><TriangleAlert size={20} /> Borrar “{t.name}”</p>
          <p className="mt-1">
            {n > 0
              ? <>Lo usan <strong>{n} {n === 1 ? 'comida' : 'comidas'}</strong>. Elegí otro tupper para esas comidas: se les va a recalcular la tara.</>
              : 'No está en uso. Se elimina sin afectar comidas.'}
          </p>
        </div>
        {n > 0 && (
          others.length > 0 ? (
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-on-surface-variant">Usar en su lugar</span>
              <select className={`${inputClass} appearance-none`} value={target?.id ?? ''}
                onChange={(e) => setReassign(e.target.value)} aria-label="Tupper de reemplazo">
                {others.map((o) => <option key={o.id} value={o.id}>{o.name} · tara {o.tara} g</option>)}
              </select>
            </label>
          ) : (
            <p className="rounded-3xl bg-surface-container px-5 py-4 font-semibold text-on-surface-variant">
              No hay otro tupper para reemplazarlo. Creá uno primero y después borrá este.
            </p>
          )
        )}
        <div className="flex gap-3">
          <button type="button" onClick={() => setMode({ kind: 'list' })} className={`${tonalBtn} flex-1`}>Cancelar</button>
          <button type="button" disabled={n > 0 && !target}
            onClick={() => { onDeleteTupper(t.id, n > 0 ? (target?.id ?? null) : null); setMode({ kind: 'list' }); }}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-error px-5 font-extrabold text-on-error transition active:scale-[0.97] disabled:opacity-40">
            <Trash2 size={20} /> Borrar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-rise space-y-3">
      {tuppers.length === 0 && (
        <p className="rounded-card bg-surface-container p-6 text-center text-on-surface-variant">
          Todavía no hay tuppers guardados. Creá el primero.
        </p>
      )}
      {tuppers.map((t) => {
        const n = countOf(t.id);
        return (
          <div key={t.id} className="flex items-center gap-3 rounded-card bg-surface-container p-4 shadow-card">
            <span className="flex min-h-12 min-w-12 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
              <Box size={24} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-extrabold">{t.name}</p>
              <p className="text-sm text-on-surface-variant">
                Tara <span className="font-bold text-on-surface tabular-nums">{t.tara} g</span>
                {' · '}{n} {n === 1 ? 'comida' : 'comidas'}
              </p>
            </div>
            <button type="button" aria-label={`Editar ${t.name}`} onClick={() => setMode({ kind: 'edit', tupper: t })}
              className="flex min-h-12 min-w-12 items-center justify-center rounded-full bg-surface-container-high text-primary transition active:scale-95">
              <Pencil size={20} />
            </button>
            <button type="button" aria-label={`Borrar ${t.name}`}
              onClick={() => { setReassign(''); setMode({ kind: 'delete', tupper: t }); }}
              className="flex min-h-12 min-w-12 items-center justify-center rounded-full bg-surface-container-high text-error transition active:scale-95">
              <Trash2 size={20} />
            </button>
          </div>
        );
      })}
      <button type="button" onClick={() => setMode({ kind: 'new' })} className={`${primaryBtn} mt-2 w-full`}>
        <Plus size={22} /> Nuevo tupper
      </button>
    </div>
  );
}
