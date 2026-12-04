export function FinalCelebration() {
  return <div className="final-celebration" aria-hidden="true">
    {Array.from({ length: 17 }, (_, i) => <span key={i} style={{ left: `${12 + (i * 29) % 77}%`, top: `${15 + (i * 19) % 65}%`, animationDelay: `${i * .13}s` }}><svg viewBox="0 0 20 20"><path d="m10 0 2 7 8 3-8 2-2 8-2-8-8-2 8-3Z" fill="currentColor" /></svg></span>)}
  </div>;
}

export function ChristmasEnding() {
  return <div className="christmas-ending" aria-hidden="true"><div className="ending-halo" /><FinalCelebration /></div>;
}
