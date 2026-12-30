import { useEffect, useRef, useState } from 'react';

const prefersReduced =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Conteo numérico suave (rAF, ease-out) hacia `target`. Respeta reduced-motion. */
export function useAnimatedNumber(target: number | null, duration = 650): number | null {
  const [value, setValue] = useState<number | null>(target);
  const fromRef = useRef<number | null>(target);
  const rafRef = useRef(0);

  useEffect(() => {
    if (target == null) { setValue(null); fromRef.current = null; return; }
    const from = fromRef.current;
    if (from == null || prefersReduced || from === target) {
      setValue(target); fromRef.current = target; return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic ~ spring corto
      const v = from + (target - from) * eased;
      setValue(v); fromRef.current = v;
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return value;
}
