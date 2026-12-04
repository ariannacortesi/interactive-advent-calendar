import { useId } from 'react';
import type { CSSProperties } from 'react';
import type { DaySummary } from '../../types';

const papers = [
  { base: '#8c3d38', light: '#b76050', ink: '#f5ddb4', ribbon: '#dbc08a', edge: '#794335' },
  { base: '#cfba8b', light: '#e4d4ac', ink: '#5d755e', ribbon: '#8e3f39', edge: '#96825a' },
  { base: '#486c59', light: '#7c9471', ink: '#e1d6b6', ribbon: '#cba15b', edge: '#395749' },
  { base: '#e2d9b9', light: '#f1e9cd', ink: '#879b82', ribbon: '#9f4b40', edge: '#a5a184' },
  { base: '#7f9790', light: '#a8b8a5', ink: '#e5e5cd', ribbon: '#ecdbac', edge: '#536d65' },
  { base: '#a16a4b', light: '#c7956c', ink: '#efd9b2', ribbon: '#3e6650', edge: '#805638' },
  { base: '#b35d4d', light: '#cd8b6b', ink: '#f0dab4', ribbon: '#4a6951', edge: '#925745' },
];

const statusLabels: Record<string, string> = {
  locked: 'ancora da aspettare', available: 'pronto da scartare', in_progress: 'quiz in corso',
  opened: 'già aperto', correct: 'risposta corretta', incorrect: 'risposta errata', expired: 'tempo scaduto',
};

export function GiftArt({ day, opened = false }: { day: number; opened?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const p = papers[(day * 3 + Math.floor(day / 5)) % papers.length];
  const pattern = day % 6;
  const top = 24 + day % 4 * 2;
  const left = 6 + day % 3 * 2;
  const right = 94 - day % 3 * 2;
  return <svg className={`gift-art${opened ? ' gift-art-opened' : ''}`} viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={p.light} /><stop offset=".7" stopColor={p.base} /><stop offset="1" stopColor={p.edge} /></linearGradient>
      <linearGradient id={`${uid}-ribbon`} x1="0" y1="0" x2="1" y2="0"><stop stopColor={p.ribbon} /><stop offset=".45" stopColor={p.ribbon} /><stop offset=".55" stopColor="#fff6d8" stopOpacity=".7" /><stop offset=".65" stopColor={p.ribbon} /><stop offset="1" stopColor={p.ribbon} /></linearGradient>
      <pattern id={`${uid}-pattern`} width="25" height="25" patternUnits="userSpaceOnUse" patternTransform={`rotate(${pattern === 0 ? -12 : 0})`}>
        {pattern === 0 && <><path d="M5 0V25M15 0V25" stroke={p.ink} strokeWidth="3" opacity=".65" /><path d="M9 0V25M20 0V25" stroke={p.edge} strokeWidth=".75" /></>}
        {pattern === 1 && <g fill={p.ink} opacity=".8"><circle cx="5" cy="5" r="1.5" /><circle cx="17" cy="17" r="1.8" /><circle cx="3" cy="22" r=".7" /></g>}
        {pattern === 2 && <g stroke={p.ink} strokeWidth="1" fill="none" opacity=".72"><path d="m6 21 6-15m-3 7-4-4m5 2 5-1M9 16l5-1M8 18l-4-4" /><path d="m20 5 2-4m-3 3 4-2" /></g>}
        {pattern === 3 && <g stroke={p.ink} fill="none" opacity=".72"><path d="m8 3 1.2 4 4.3.1-3.4 2.7 1.1 4.2L8 11.5 4.6 14l1.2-4.2L2.4 7.1l4.4-.1Z" strokeWidth=".8" /><circle cx="20" cy="21" r="1" fill={p.ink} /></g>}
        {pattern === 4 && <g stroke={p.ink} strokeWidth=".7" opacity=".6"><path d="M12 4V20M4 12H20M6 6l12 12M6 18 18 6m-8-1 2 2 2-2m-4 14 2-2 2 2M5 10l2 2-2 2m14-4-2 2 2 2" /></g>}
        {pattern === 5 && <g fill="none" stroke={p.ink} opacity=".55"><path d="M0 5Q6 0 12 5T25 5M0 18Q6 13 12 18T25 18" strokeWidth="1.2" /><path d="M7 8v5m12 8v5" strokeWidth=".6" /></g>}
      </pattern>
      <pattern id={`${uid}-grain`} width="17" height="19" patternUnits="userSpaceOnUse"><path d="m2 4 2 .3m7 9 3-.2m-10 3 1 .2m10-14 2 .3" stroke="#fff5d6" strokeWidth=".7" opacity=".25" /><circle cx="9" cy="5" r=".55" fill="#503e2a" opacity=".13" /></pattern>
    </defs>
    <ellipse cx="51" cy="94" rx="43" ry="3" fill="#173e32" opacity=".18" />
    <g className="gift-paper-body">
      <path d={`M${left + 1} ${top + 5}Q48 ${top + 2} ${right} ${top + 4}L${right - 1} 90Q52 94 ${left} 91Z`} fill={`url(#${uid}-paper)`} stroke={p.edge} strokeWidth="1.2" />
      <path d={`M${left + 1} ${top + 5}H${right}V90Q50 94 ${left} 91Z`} fill={`url(#${uid}-pattern)`} />
      <path d={`M${right - 10} ${top + 4} 85 91M${left + 3} ${top + 5} 12 90`} stroke={p.edge} strokeWidth=".6" opacity=".65" />
      <path d={`M${left} 62Q50 59 ${right} 62V69Q50 67 ${left} 70Z`} fill={`url(#${uid}-ribbon)`} />
      <path d={`M44 ${top}H55L57 92H44Z`} fill={`url(#${uid}-ribbon)`} />
      <path d={`M${left + 2} ${top + 4}H${right - 1}V91H${left}Z`} fill={`url(#${uid}-grain)`} />
      <path d={`M${left + 4} 88Q49 90 ${right - 4} 88`} stroke="#fff5d6" strokeWidth=".7" opacity=".35" />
    </g>
    <g className="gift-lid">
      <path d={`M${left - 2} ${top}Q49 ${top - 3} ${right + 2} ${top}L${right + 1} ${top + 10}Q48 ${top + 8} ${left - 2} ${top + 10}Z`} fill={p.light} stroke={p.edge} strokeWidth="1" />
      <path d={`M${left - 1} ${top + 2}H${right + 1}V${top + 7}H${left - 1}Z`} fill={`url(#${uid}-pattern)`} opacity=".8" />
      <path d={`M44 ${top - 2}H55V${top + 9}H44Z`} fill={`url(#${uid}-ribbon)`} />
      <path d={`M${left - 1} ${top + 9}Q48 ${top + 7} ${right + 1} ${top + 9}`} stroke={p.edge} strokeWidth="1.2" opacity=".6" />
      <g className="gift-bow" transform={`translate(50 ${top})`} stroke={p.edge} strokeWidth=".8" strokeLinejoin="round">
        <path d="M-2-1Q-27-1-27-17Q-21-29-4-5Q-6-23 5-24Q18-24 9-11L2-1Z" fill={p.ribbon} />
        <path d="M2-1Q17-29 28-17Q35-3 3 1Z" fill={p.ribbon} />
        <path d="M-4-3Q-22-22-24-14Q-24-7-4-3M4-3Q28-20 26-12Q24-6 4-3" fill={p.edge} opacity=".4" stroke="none" />
        <path d="M-3-1Q-13 10-20 16L-14 15-12 21Q0 7 2 0M3-1Q9 11 20 14L14 18Q4 15-1 2" fill={p.ribbon} />
        <path d="M-5-4Q0-7 5-3L5 2Q0 5-5 1Z" fill={p.ribbon} />
        <path d="M-22-19Q-14-15-7-4M14-18Q20-20 25-17M-2-3 1 1" stroke="#fff4cf" strokeWidth="1.2" opacity=".55" fill="none" />
      </g>
    </g>
    <g className="gift-tag" transform={`translate(${day % 2 ? 57 : 35} 64) rotate(${day % 2 ? -11 : 9})`}>
      <path d="M0-14Q-6-31-7-35" stroke="#c7ac76" strokeWidth="1" fill="none" />
      <path d="M-13-16 10-17 15-10 13 11-13 11Z" fill="#f5e8c9" stroke="#bca47d" strokeWidth=".6" />
      <circle cx="1" cy="-12" r="1.5" fill="#b6a184" />
      <path d="M-10 8H10" stroke="#d9c69f" strokeWidth=".5" />
    </g>
    {opened && <path d="m13 42 2 6 4 1m65-4-2 6-4 1" fill="none" stroke="#f2e7c3" strokeWidth="1.4" opacity=".65" />}
  </svg>;
}

export function GiftBox({ item, onOpen, busy, opening, shaking }: {
  item: DaySummary; onOpen: (day: number) => void; busy?: boolean; opening?: boolean; shaking?: boolean;
}) {
  const opened = ['opened', 'correct', 'incorrect', 'expired'].includes(item.status);
  return <button type="button" className={`gift-box gift-${item.status}${opening ? ' gift-opening' : ''}${shaking ? ' gift-shaking' : ''}`}
    style={{ '--gift-tilt': `${[-3, 2, -1.5, 1, 3, -2][item.day % 6]}deg`, '--gift-lift': `${[0, -4, 2, -2, 3][item.day % 5]}px`, '--gift-delay': `${item.day * .035}s` } as CSSProperties}
    onClick={() => onOpen(item.day)} disabled={busy} aria-label={`${item.day} dicembre, ${statusLabels[item.status] || item.status}`} data-day={item.day} data-status={item.status}>
    <GiftArt day={item.day} opened={opened} />
    <span className={`gift-number gift-number-${item.day % 2 ? 'right' : 'left'}`}>{item.day}</span>
    {item.status === 'correct' && <span className="gift-keepsake" aria-hidden="true"><svg viewBox="0 0 18 18"><path d="m9 1 2 5 5 .6-4 3.4 1.1 5L9 12.4 4.9 15l1-5L2 6.6 5 6Z" /></svg></span>}
  </button>;
}
