import { useEffect, useRef, useState } from 'react';
import type { GameAPI, LetterData } from '../types';
import { kindLabels } from '../config';
import { CountdownTimer, QuizResult, RankingQuiz, SingleChoiceQuiz } from './Quiz';

export function Holly({ className = '' }: { className?: string }) {
  return <svg className={`holly ${className}`} viewBox="0 0 140 60" fill="none" aria-hidden="true"><path d="M12 43Q47 45 71 29Q98 15 129 18" stroke="#927444" strokeWidth="1.5"/><path d="M62 33Q42 7 20 16L26 24 17 29 29 34 26 41Q44 43 62 33Z" fill="#597359" stroke="#38563f"/><path d="M75 28Q91 1 113 5L109 15 122 19 110 25 114 34Q92 37 75 28Z" fill="#6f8461" stroke="#38563f"/><path d="m26 25 33 8m20-8 31-10" stroke="#c7b77c"/><circle cx="66" cy="31" r="5" fill="#933d3b"/><circle cx="75" cy="35" r="5" fill="#ac4b43"/><circle cx="71" cy="25" r="5" fill="#822f33"/><circle cx="65" cy="29" r="1" fill="#e8b7a1"/><circle cx="74" cy="33" r="1" fill="#e8b7a1"/></svg>;
}

export function AnimatedLetter({ day, letter, closing, api, onUpdate, onClose, onError, error, onRetry, autoClose = false }: { day: number; letter: LetterData | null; closing: boolean; api: GameAPI; onUpdate: (letter: LetterData) => void; onClose: () => void; onError: (message: string) => void; error?: string; onRetry: () => void; autoClose?: boolean }) {
  const [answer, setAnswer] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const submitGuard = useRef(false);
  const final = letter && ['correct', 'incorrect', 'expired'].includes(letter.status);
  const isQuiz = letter && ['single', 'ranking'].includes(letter.kind);
  const refresh = async () => { if (!letter || submitGuard.current) return; try { onUpdate(await api.open(day)); } catch { onError('La connessione si è persa tra i fiocchi. Il tempo continua: riconnettiamoci.'); } };
  const refreshRef = useRef(refresh); refreshRef.current = refresh;
  useEffect(() => { setAnswer(letter?.answer || (letter?.kind === 'ranking' ? letter.options.map(x => x.id) : [])); setTimedOut(false); }, [letter?.attemptId, day]);
  useEffect(() => { if (letter?.answer && final) setAnswer(letter.answer); }, [letter, final]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; root.current?.focus();
    const visible = () => { if (document.visibilityState === 'visible') void refreshRef.current(); };
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('online', visible);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('visibilitychange', visible); window.removeEventListener('online', visible); previous?.focus(); };
  }, []);
  useEffect(() => {
    if (letter?.status !== 'correct' || closing || !autoClose) return;
    const timer = setTimeout(onClose, 1450);
    return () => clearTimeout(timer);
  }, [letter?.status, closing, onClose, autoClose]);
  async function submit() {
    if (!letter || submitGuard.current || final || timedOut) return;
    submitGuard.current = true; setSending(true);
    try { onUpdate(await api.submit(day, answer)); }
    catch { onError('La risposta non è ancora confermata. Riprova: il server conserverà un solo risultato.'); }
    finally { setSending(false); submitGuard.current = false; }
  }
  function trap(event: React.KeyboardEvent) {
    if (event.key === 'Escape' && !closing && !sending && letter) { onClose(); return; }
    if (event.key !== 'Tab') return;
    const focusable = root.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]');
    if (!focusable?.length) { event.preventDefault(); return; }
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === root.current)) { last.focus(); event.preventDefault(); }
    else if (!event.shiftKey && (document.activeElement === last || document.activeElement === root.current)) { first.focus(); event.preventDefault(); }
  }
  return <div className={`letter-backdrop ${closing ? 'letter-backdrop-closing' : ''}`}><div ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="letter-title" className={`letter-sheet ${closing ? 'letter-folding' : ''} ${!letter ? 'letter-unfolding' : ''}`} onKeyDown={trap}>
    <div className="letter-fold-middle"/><div className="letter-fold-top"/><div className="letter-fold-bottom"/>
    <div className="letter-content">
      <div className="letter-topline"><span>{String(day).padStart(2, '0')} dicembre</span>{isQuiz && letter.deadline && <CountdownTimer deadline={letter.deadline} serverNow={letter.serverNow} settled={Boolean(final)} onExpire={() => { setTimedOut(true); void refreshRef.current(); }}/>}</div>
      <Holly/>
      {!letter ? <div className="letter-loading"><h2 id="letter-title">Una letterina per te…</h2>{error ? <><p role="alert">{error}</p><button className="ink-button" onClick={onRetry}>Riprova ad aprire</button><button className="text-button" onClick={onClose}>Riponi la lettera</button></> : <p>Un momento di magia.</p>}</div> : <>
        <p className="letter-eyebrow">{kindLabels[letter.kind]}</p><h2 id="letter-title">{letter.title}</h2><div className="letter-body">{letter.body}</div>
        {isQuiz && <><div className="letter-divider"/>{letter.kind === 'single' ? <SingleChoiceQuiz options={letter.options} answer={answer} onChange={setAnswer} disabled={Boolean(final || sending || timedOut)} solution={letter.solution}/> : <RankingQuiz options={letter.options} answer={answer} onChange={setAnswer} disabled={Boolean(final || sending || timedOut)}/>}
          {final ? <QuizResult letter={letter}/> : <><button className="ink-button confirm-answer" onClick={submit} disabled={sending || timedOut || answer.length === 0}>{sending ? 'Affido la risposta all’elfo…' : timedOut ? 'Il tempo è terminato…' : 'È la mia risposta!'}</button><p className="letter-footnote">Un solo tentativo. Fidati del tuo cuore.</p></>}
        </>}
        {letter.links?.length > 0 && <div className="letter-links">{letter.links.map((link, i) => <a href={link.url} key={i} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 28 24" aria-hidden="true"><path d="M2 3Q8 0 14 5Q20 0 26 3V21Q20 18 14 23Q8 18 2 21Z M14 5V23" fill="none" stroke="currentColor" strokeWidth="1.2"/><path d="m5 7 6 1m-6 3 6 1m6-4 6-1m-6 5 6-1" stroke="currentColor"/></svg><span>{link.label}</span></a>)}</div>}
        {!isQuiz && <div className="letter-signature">con amore,<br/><span>la tua Admin</span></div>}
        {error && <div className="letter-error" role="alert"><p>{error}</p><button className="text-button" onClick={() => void refresh()}>Ritrova la connessione</button></div>}
        <button className={`close-letter ${!isQuiz || final ? 'ink-button' : 'text-button'}`} onClick={onClose} disabled={closing || sending}>{isQuiz && !final ? 'Riponi (il tempo continua)' : 'Custodisci la letterina'}</button>
      </>}
      <div className="letter-flourish" aria-hidden="true">✧</div>
    </div>
  </div></div>;
}
