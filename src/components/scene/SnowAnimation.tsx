import type { CSSProperties } from 'react';

export function SnowAnimation({ intense = false }: { intense?: boolean }) {
  return <div className={`snow-animation${intense ? ' snow-intense' : ''}`} aria-hidden="true">
    {Array.from({ length: intense ? 43 : 28 }, (_, i) => <i key={i} style={{
      '--snow-x': `${(i * 53 + 9) % 100}%`,
      '--snow-size': `${i % 4 + 2}px`,
      '--snow-time': `${18 + i % 13}s`,
      '--snow-delay': `${-((i * 7) % 29)}s`,
      '--snow-opacity': .23 + (i % 5) * .12,
    } as CSSProperties} />)}
  </div>;
}
