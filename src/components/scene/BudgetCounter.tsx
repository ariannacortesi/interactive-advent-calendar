import { useEffect, useRef, useState } from 'react';

export function BudgetCounter({ value, reward = false }: { value: number; reward?: boolean }) {
  const [display, setDisplay] = useState(value);
  const previous = useRef(value);
  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || value === from) { setDisplay(value); return; }
    const start = performance.now();
    let frame = 0;
    const animate = (now: number) => {
      const progress = Math.min((now - start) / 1200, 1);
      setDisplay(from + (value - from) * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <aside className={`budget-counter${reward ? ' budget-rewarding' : ''}`} aria-label={`Il budget del tuo regalo: ${value} euro`}>
    <svg className="coin-pouch" viewBox="0 0 65 75" aria-hidden="true">
      <defs><linearGradient id="pouch-cloth" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#dfc18b" /><stop offset="1" stopColor="#a07a4b" /></linearGradient></defs>
      <path d="M22 22 16 7 27 11 33 3 39 11 48 8 43 23Q61 42 56 58Q53 70 31 70Q9 68 8 56Q6 40 22 22Z" fill="url(#pouch-cloth)" stroke="#886943" strokeWidth="1.4" />
      <path d="M24 22Q19 42 19 56M39 24Q48 43 47 59M33 11v10" stroke="#9a774a" strokeWidth="1" opacity=".6" />
      <path d="M20 23Q32 27 45 22M21 26Q34 30 45 25" stroke="#6a7852" strokeWidth="2.5" strokeLinecap="round" /><path d="M43 24q13-11 13-3t-13 3q9 7 11 17M43 24q4 11-3 18" stroke="#65754e" strokeWidth="1.6" fill="none" />
      <ellipse cx="32" cy="49" rx="12" ry="13" fill="#cfad64" stroke="#e9cf8c" /><path d="M37 42q-9-5-11 5t11 9M23 47h11m-11 5h10" stroke="#826c3d" strokeWidth="1.7" strokeLinecap="round" />
      <ellipse cx="53" cy="68" rx="8" ry="3" fill="#d6b978" stroke="#a58b51" /><path d="M45 65q8 4 16 0v3q-8 5-16 0Z" fill="#c2a361" stroke="#a58b51" /><ellipse cx="53" cy="65" rx="8" ry="3" fill="#e4c783" stroke="#a58b51" />
    </svg>
    <div><span className="budget-caption">Il tuo regalo</span><span className="budget-value" aria-hidden="true">{new Intl.NumberFormat('it-IT', { maximumFractionDigits: display % 1 ? 1 : 0 }).format(display)} <small>€</small></span></div>
    {reward && <span className="reward-flight" aria-hidden="true">+5 €</span>}
  </aside>;
}
