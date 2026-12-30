import { useState } from 'react';
import { Save } from 'lucide-react';
import { parseNum, uid } from '../lib/calc';
import type { Tupper } from '../types';
import { Field, GramsField, TopErrorToast, inputClass, primaryBtn } from './ui';

/** Alta / edición de un tupper (sin lógica de borrado acá). */
export default function TupperForm({
  initial, onSave,
}: { initial?: Tupper | null; onSave: (t: Tupper) => void }) {
  const [nombre, setNombre] = useState(initial?.name ?? '');
  const [tara, setTara] = useState(initial ? String(initial.tara) : '');
  const [errors, setErrors] = useState<string[]>([]);

  const guardar = () => {
    const errs: string[] = [];
    const g = parseNum(tara);
    if (!nombre.trim()) errs.push('Ponéle un nombre al tupper.');
    if (g == null || g < 0) errs.push('La tara tiene que ser un número válido (≥ 0 g).');
    setErrors(errs);
    if (errs.length) return;
    onSave({ id: initial?.id ?? uid(), name: nombre.trim(), tara: g! });
  };

  return (
    <>
      <TopErrorToast errors={errors} onClose={() => setErrors([])} />
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); guardar(); }} noValidate>
      <Field label="Nombre">
        <input className={inputClass} placeholder="Ej. Grande" value={nombre}
          onChange={(e) => setNombre(e.target.value)} />
      </Field>
      <Field label="Tara">
        <GramsField>
          <input className={`${inputClass} pr-10 tabular-nums`} type="number" min="0" step="any" inputMode="decimal" placeholder="0" value={tara}
            onChange={(e) => setTara(e.target.value)} />
        </GramsField>
      </Field>
      <button type="submit" className={`${primaryBtn} w-full`}>
        <Save size={22} /> {initial ? 'Guardar cambios' : 'Guardar tupper'}
      </button>
      </form>
    </>
  );
}
