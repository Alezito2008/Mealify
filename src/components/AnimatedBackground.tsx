const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

/**
 * Fondo animado en CSS puro (clases bg-aurora/bg-drift-* en index.css):
 * aurora cónica en rotación lenta + dos blobs en deriva + grano fino.
 * Sin librerías: cero riesgo de duplicar React en dev.
 */
export default function AnimatedBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="bg-aurora absolute -top-44 -right-24 h-[380px] w-[380px] rounded-full opacity-35 blur-2xl dark:opacity-15"
        style={{
          background:
            'conic-gradient(from 0deg, transparent 0deg, var(--primary-container) 70deg, rgb(253 230 138 / 0.85) 140deg, transparent 215deg, rgb(254 205 211 / 0.7) 290deg, transparent 360deg)',
        }}
      />
      <div
        className="bg-drift-a absolute top-[32%] -left-32 h-64 w-64 rounded-full opacity-40 blur-3xl dark:opacity-15"
        style={{ background: 'var(--primary-container)' }}
      />
      <div
        className="bg-drift-b absolute right-[-7rem] bottom-[8%] h-56 w-56 rounded-full opacity-35 blur-3xl dark:opacity-10"
        style={{ background: 'rgb(254 205 211)' }}
      />
      <div
        className="absolute inset-x-0 top-0 h-56"
        style={{
          background:
            'radial-gradient(ellipse 80% 100% at 50% 0%, var(--primary-container) 0%, transparent 70%)',
          opacity: 0.28,
        }}
      />
      <div className="absolute inset-0 opacity-[0.05] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
    </div>
  );
}
