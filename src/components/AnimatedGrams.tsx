import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { fmt } from '../lib/calc';

/** Número gigante con conteo animado + pulso al cambiar de valor/día. */
export default function AnimatedGrams({
  value, className = '', unitClassName = '',
}: { value: number | null; className?: string; unitClassName?: string }) {
  const shown = useAnimatedNumber(value);
  if (value == null) return null;
  return (
    <span key={value} className={`inline-flex items-baseline tabular-nums ${className}`}>
      <span className="animate-tick inline-block">{fmt(shown ?? value)}</span>
      <span className={`ml-2 font-bold text-on-surface-variant ${unitClassName}`}>g</span>
    </span>
  );
}
