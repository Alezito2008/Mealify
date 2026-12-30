import { OctagonAlert, X, Undo2 } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import type { ReactNode } from 'react';

/** Descarte por swipe hacia arriba (las notificaciones viven arriba). */
function useSwipeDismiss(onClose: () => void) {
  const [dy, setDy] = useState(0);
  const startRef = useRef<{ y: number; locked: boolean } | null>(null);
  const movedRef = useRef(false);

  const onPointerDown = (e: RPointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    startRef.current = { y: e.clientY, locked: false };
    movedRef.current = false;
  };
  const onPointerMove = (e: RPointerEvent<HTMLElement>) => {
    const s = startRef.current;
    if (!s) return;
    const d = e.clientY - s.y;
    if (!s.locked) {
      if (Math.abs(d) < 6) return;
      s.locked = d < 0;
      if (!s.locked) return;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    movedRef.current = true;
    setDy(Math.min(0, d));
  };
  const finish = () => {
    const was = dy;
    startRef.current = null;
    setDy(0);
    if (was < -28) onClose();
  };
  const onClick = (e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onClose();
  };
  return { dy, props: { onPointerDown, onPointerMove, onPointerUp: finish, onPointerCancel: finish, onClick } };
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-on-surface-variant normal-case tracking-normal">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-on-surface-variant">{hint}</span>}
    </label>
  );
}

/* Cinturón de seguridad de contraste: colores explícitos, nunca transparentes. */
export const inputClass =
  'w-full min-h-11 rounded-3xl border border-outline-variant/50 bg-surface-container-high px-3.5 text-base font-medium text-on-surface placeholder:text-on-surface-variant caret-primary outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/50';

/** Envuelve un input de gramos y le agrega la “g” a la derecha. */
export function GramsField({ children }: { children: ReactNode }) {
  return (
    <div className="relative w-full min-w-0">
      {children}
      <span aria-hidden className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 font-bold text-on-surface-variant">g</span>
    </div>
  );
}

export const primaryBtn =
  'flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 font-extrabold text-on-primary shadow-card transition active:scale-[0.97] disabled:opacity-40';
export const tonalBtn =
  'flex min-h-11 items-center justify-center gap-2 rounded-full bg-surface-container-high px-3.5 font-bold text-on-surface transition active:scale-[0.97]';

export function Sheet({
  title, subtitle, ariaLabel, headerAction, onClose, children,
}: { title: string; subtitle?: string; ariaLabel?: string; headerAction?: ReactNode; onClose: () => void; children: ReactNode }) {
  // Bloquear el scroll del fondo mientras el sheet está abierto.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={ariaLabel ?? title}>
      <button type="button" aria-label="Cerrar" onClick={onClose} className="animate-fade absolute inset-0 bg-scrim" />
      <div className="animate-sheet relative flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-surface-container-low shadow-pop">
        <div className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-outline-variant" aria-hidden />
        <header className="flex shrink-0 items-center gap-2 border-b border-outline-variant/40 px-4 pt-2.5 pb-2.5">
          <div className="min-w-0 flex-1">
            {title && <h2 className="truncate text-base leading-tight font-extrabold tracking-tight">{title}</h2>}
            {subtitle && <p className="truncate text-[13px] text-on-surface-variant">{subtitle}</p>}
          </div>
          {headerAction}
          <button
            type="button" onClick={onClose} aria-label="Cerrar"
            className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-high text-on-surface transition active:scale-[0.95]"
          >
            <X size={20} />
          </button>
        </header>
        <div className="min-w-0 overflow-x-hidden overflow-y-auto px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title, body, confirmLabel, onConfirm, onCancel,
}: { title: string; body: ReactNode; confirmLabel: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-5" role="alertdialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Cancelar" onClick={onCancel} className="animate-fade absolute inset-0 bg-scrim" />
      <div className="animate-snack relative w-full max-w-sm rounded-card bg-surface-container-low p-5 shadow-pop">
        <h3 className="text-lg font-extrabold">{title}</h3>
        <div className="mt-1.5 text-sm text-on-surface-variant">{body}</div>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onCancel} className={`${tonalBtn} flex-1`}>Cancelar</button>
          <button
            type="button" onClick={onConfirm}
            className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-error px-4 font-extrabold text-on-error transition active:scale-[0.97]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Snackbar({
  message, duration = 6000, onUndo, onClose,
}: { message: string; duration?: number; onUndo?: () => void; onClose: () => void }) {
  const { dy, props } = useSwipeDismiss(onClose);
  return (
    <div
      {...props}
      className="fixed inset-x-4 top-[max(0.75rem,env(safe-area-inset-top))] z-[95] mx-auto max-w-md cursor-pointer [touch-action:pan-y]"
      style={{ transform: `translateY(${dy}px)`, opacity: dy < 0 ? Math.max(0.4, 1 + dy / 140) : 1 }}
    >
      <div className="animate-toast relative flex items-center gap-2 overflow-hidden rounded-3xl bg-on-surface px-3.5 py-2.5 text-surface shadow-pop">
        <p className="min-w-0 flex-1 text-sm font-semibold">{message}</p>
        {onUndo && (
          <button
            type="button" onClick={onUndo}
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-surface-container-high px-3 text-sm font-extrabold text-on-surface transition active:scale-[0.95]"
          >
            <Undo2 size={16} /> Deshacer
          </button>
        )}
        <button
          type="button" onClick={onClose} aria-label="Cerrar aviso"
          className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full transition active:scale-95"
        >
          <X size={18} />
        </button>
        <span key={message} aria-hidden className="animate-shrink absolute bottom-0 left-0 h-[3px] w-full origin-left bg-surface opacity-40" style={{ animationDuration: `${duration}ms` }} />
      </div>
    </div>
  );
}

/** Errores de validación: banner flotante ARRIBA, con auto-cierre. */
export function TopErrorToast({ errors, onClose }: { errors: string[]; onClose: () => void }) {
  const { dy, props } = useSwipeDismiss(onClose);
  useEffect(() => {
    if (errors.length === 0) return;
    const t = window.setTimeout(onClose, 5000);
    return () => window.clearTimeout(t);
  }, [errors, onClose]);

  if (errors.length === 0) return null;
  return (
    <div
      {...props}
      className="fixed inset-x-4 top-[max(0.75rem,env(safe-area-inset-top))] z-[90] mx-auto max-w-md cursor-pointer [touch-action:pan-y]"
      style={{ transform: `translateY(${dy}px)`, opacity: dy < 0 ? Math.max(0.4, 1 + dy / 140) : 1 }}
    >
      <div
        role="alert"
        className="animate-toast relative flex items-start gap-2.5 overflow-hidden rounded-3xl bg-error-container px-4 py-3 text-on-error-container shadow-pop"
      >
        <OctagonAlert size={21} className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold">{errors.length === 1 ? 'Revisá esto' : `Revisá estos ${errors.length} datos`}</p>
          <ul className="mt-0.5 space-y-0.5 text-[13px] font-medium">
            {errors.map((e) => <li key={e}>{e}</li>)}
          </ul>
        </div>
        <button
          type="button" onClick={onClose} aria-label="Cerrar aviso de error"
          className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full transition active:scale-90"
        >
          <X size={19} />
        </button>
        <span key={errors.join('|')} aria-hidden className="animate-shrink absolute bottom-0 left-0 h-[3px] w-full origin-left bg-on-error-container opacity-40" />
      </div>
    </div>
  );
}
