import type { DaySummary } from '../../types';
import { GiftBox } from './GiftBox';

export function AdventTree({ days, onOpen, busy = false, openingDay = null, shakeDay = null }: {
  days: DaySummary[]; onOpen: (day: number) => void; busy?: boolean; openingDay?: number | null; shakeDay?: number | null;
}) {
  let first = 1;
  return <section className="advent-tree" aria-label="I tuoi venticinque pacchetti di Natale">
    <svg className="tree-star" viewBox="0 0 100 96" aria-hidden="true"><defs><linearGradient id="star-gold" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f9e5a8" /><stop offset=".5" stopColor="#c6a05b" /><stop offset="1" stopColor="#e7ce8c" /></linearGradient></defs><path d="m50 3 12 29 32 3-25 22 7 32-26-17-28 17 8-32L6 35l32-3Z" fill="url(#star-gold)" stroke="#8e7546" strokeWidth="1.3" /><path d="m50 4 0 48 44-17-44 17 26 36-26-36-28 36 28-36L7 35l43 17Z" fill="#fff3bd" fillOpacity=".25" stroke="#9d824e" strokeWidth=".7" /><path d="M50 17V41M18 38l23 10" stroke="#fff2c9" strokeWidth="1.5" opacity=".7" /></svg>
    <div className="tree-halo" aria-hidden="true" />
    <div className="tree-presents">{[1, 2, 3, 4, 5, 6, 4].map((count, row) => {
      const numbers = Array.from({ length: count }, (_, i) => first + i);
      first += count;
      return <div className={`gift-row gift-row-${row + 1}`} key={row}>
        {numbers.map(day => <GiftBox key={day} item={days.find(d => d.day === day) || { day, status: 'locked' }} onOpen={onOpen} busy={busy} opening={openingDay === day} shaking={shakeDay === day} />)}
      </div>;
    })}</div>
    <svg className="tree-footing" viewBox="0 0 500 28" aria-hidden="true"><ellipse cx="250" cy="16" rx="223" ry="10" fill="#667e69" opacity=".13" /><path d="M8 20Q101 4 174 13T324 12T490 19" fill="none" stroke="#f8f0de" strokeWidth="5" strokeLinecap="round" /></svg>
  </section>;
}
