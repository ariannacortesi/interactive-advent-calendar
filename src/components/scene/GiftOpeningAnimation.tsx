import { useEffect, useRef, type CSSProperties } from 'react';
import { GiftArt } from './GiftBox';

export function GiftOpeningAnimation({ day, onComplete, origin }: { day: number; onComplete: () => void; origin?: { x: number; y: number } }) {
  const callback = useRef(onComplete);
  callback.current = onComplete;
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timeout = window.setTimeout(() => callback.current(), reduced ? 50 : 1100);
    return () => window.clearTimeout(timeout);
  }, []);
  return <div className="gift-opening-stage" role="status" aria-label={`Sto scartando il pacchetto del ${day} dicembre`}>
    <div className="gift-opening-object" style={{ '--origin-x': `${origin ? origin.x - window.innerWidth / 2 : 0}px`, '--origin-y': `${origin ? origin.y - window.innerHeight / 2 : 60}px` } as CSSProperties}><div className="emerging-letter"><span>A little Christmas for you</span></div><GiftArt day={day} /></div>
    <span className="opening-caption">Un piccolo momento di magia…</span>
  </div>;
}
