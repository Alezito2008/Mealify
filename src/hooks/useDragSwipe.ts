import { useCallback, useRef, useState, type PointerEvent as RPointerEvent } from 'react';

/* ── Swipe horizontal (eliminar) ─────────────────────────────
   Solo hacia la izquierda. Se bloquea si el gesto es vertical
   (para no pelear con el scroll) o si nace en un control marcado
   con data-no-swipe (el resto de la card SÍ inicia el gesto,
   incluyendo botones de navegación). Tras un swipe, el click
   siguiente se suprime con suppressClick(). */
export function useSwipeDelete(onDelete: () => void, threshold = 72) {
  const [offsetX, setOffsetX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startRef = useRef<{ x: number; y: number; locked: boolean | null } | null>(null);
  const swipedRef = useRef(false);

  const suppressClick = () => {
    if (!swipedRef.current) return false;
    swipedRef.current = false;
    return true;
  };

  const onPointerDown = (e: RPointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('[data-no-swipe], [data-drag-handle]')) return;
    swipedRef.current = false;
    startRef.current = { x: e.clientX, y: e.clientY, locked: null };
  };

  const onPointerMove = (e: RPointerEvent<HTMLElement>) => {
    const s = startRef.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (s.locked === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      s.locked = Math.abs(dx) > Math.abs(dy) && dx < 0;
      if (s.locked) { setDragging(true); e.currentTarget.setPointerCapture(e.pointerId); }
      else return;
    }
    if (s.locked) setOffsetX(Math.max(-152, Math.min(0, dx)));
  };

  const finish = () => {
    const was = offsetX;
    startRef.current = null;
    setDragging(false);
    setOffsetX(0);
    if (was < -24) swipedRef.current = true;
    if (was <= -threshold) onDelete();
  };

  return {
    offsetX, dragging, suppressClick,
    swipeProps: { onPointerDown, onPointerMove, onPointerUp: finish, onPointerCancel: finish },
  };
}

/* ── Drag-and-drop vertical con handle ───────────────────────
   El handle captura el puntero; el ítem sigue el dedo y al
   soltar se calcula la nueva posición por centros. */
interface ItemRect { id: string; center: number; }

export function useVerticalSort(ids: string[], onReorder: (fromIndex: number, toIndex: number) => void) {
  const elsRef = useRef(new Map<string, HTMLElement>());
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const stateRef = useRef<{
    id: string; startY: number; from: number; to: number; items: ItemRect[];
  } | null>(null);

  const registerRef = useCallback((id: string) => (el: HTMLElement | null) => {
    if (el) elsRef.current.set(id, el);
    else elsRef.current.delete(id);
  }, []);

  const handleProps = (id: string) => ({
    onPointerDown: (e: RPointerEvent<HTMLElement>) => {
      e.preventDefault();
      const from = ids.indexOf(id);
      if (from < 0) return;
      const items: ItemRect[] = ids
        .map((x) => {
          const el = elsRef.current.get(x);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { id: x, center: r.top + r.height / 2 };
        })
        .filter((x): x is ItemRect => x !== null);
      stateRef.current = { id, startY: e.clientY, from, to: from, items };
      setDragId(id); setDragOffset(0);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: RPointerEvent<HTMLElement>) => {
      const s = stateRef.current;
      if (!s) return;
      const dy = e.clientY - s.startY;
      setDragOffset(dy);
      const self = s.items[s.from];
      if (!self) return;
      const center = self.center + dy;
      let to = s.from;
      s.items.forEach((it, i) => {
        if (i === s.from) return;
        if (s.from < i && center > it.center) to = i;
        if (s.from > i && center < it.center) to = i;
      });
      s.to = to;
    },
    onPointerUp: () => {
      const s = stateRef.current;
      stateRef.current = null;
      setDragId(null); setDragOffset(0);
      if (s && s.to !== s.from) onReorder(s.from, s.to);
    },
    onPointerCancel: () => {
      stateRef.current = null;
      setDragId(null); setDragOffset(0);
    },
  });

  return { dragId, dragOffset, registerRef, handleProps };
}
