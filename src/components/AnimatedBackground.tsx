import { useState } from 'react';
import { MeshGradient } from '@paper-design/shaders-react';

/**
 * Fondo animado con @paper-design/shaders-react (WebGL):
 * degradado fluido tipo "mesh" de colores pastel cálidos y poco
 * saturados (crema, salvia, arena, arcilla), lavado por una capa
 * translúcida de var(--surface) que lo integra al tema: en modo
 * claro queda apenas perceptible sobre el fondo; en oscuro se
 * oscurece solo y deja un resplandor tenue. Fijo al viewport,
 * así acompaña el scroll en vez de estirarse con el contenido.
 */
const COLORS = ['#f3ecdf', '#8fc3a9', '#e3c88f', '#e2aa92', '#a9c6bb'];

export default function AnimatedBackground() {
  const [reducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <MeshGradient
        colors={COLORS}
        speed={reducedMotion ? 0 : 0.45}
        distortion={0.7}
        swirl={0.12}
        grainOverlay={0.05}
        style={{ width: '100%', height: '100%' }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, color-mix(in srgb, var(--surface) var(--bg-wash-edge), transparent) 0%, color-mix(in srgb, var(--surface) var(--bg-wash-center), transparent) 45%, color-mix(in srgb, var(--surface) var(--bg-wash-edge), transparent) 100%)',
        }}
      />
    </div>
  );
}
