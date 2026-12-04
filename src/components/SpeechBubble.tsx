import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
export function SpeechBubble({ text, onDone }: { text: string; onDone: () => void }) {
  const pages = text.split(/\n\n/).filter(Boolean);
  const [page, setPage] = useState(0);
  const [letters, setLetters] = useState(0);
  const reduced = useReducedMotion();
  const current = pages[page] || '';
  useEffect(() => { setPage(0); setLetters(0); }, [text]);
  useEffect(() => {
    if (reduced) { setLetters(current.length); return; }
    setLetters(0);
    const timer = window.setInterval(() => setLetters(n => Math.min(n + 2, current.length)), 33);
    return () => clearInterval(timer);
  }, [page, current, reduced]);
  function advance() {
    if (letters < current.length) setLetters(current.length);
    else if (page < pages.length - 1) setPage(n => n + 1);
    else onDone();
  }
  return <button className="speech-bubble" onClick={advance} aria-label={`${current} ${page + 1 < pages.length ? 'Tocca per continuare' : 'Tocca per chiudere'}`}>
    <span className="speech-name">una parola dall’elfo</span>
    <span className="speech-copy" aria-hidden="true">{current.slice(0, letters)}<span className="speech-caret" /></span>
    <span className="speech-hint">{page + 1} / {pages.length}<span>{letters < current.length ? 'Tocca per leggere tutto' : page + 1 < pages.length ? 'Tocca per continuare' : 'Tocca per chiudere'}</span></span>
  </button>;
}
