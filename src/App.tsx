import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { authenticationService, adminService, gameService } from './services/api';
import { createPreview, type Preview } from './services/preview';
import type { ElfExpression, GameAPI, GameState, LetterData } from './types';
import { defaultDialogs, durations } from './config';
import { ChristmasScene, AdventTree, ElfCharacter, BudgetCounter, GiftOpeningAnimation } from './components/scene';
import { LoginPage } from './components/LoginPage';
import { SpeechBubble } from './components/SpeechBubble';
import { AnimatedLetter } from './components/AnimatedLetter';
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export function Calendar({ api, preview, demo, onExit }: { api: GameAPI; preview?: Preview; demo?: boolean; onExit: () => void }) {
  const [state, setState] = useState<GameState | null>(null);
  const [budget, setBudget] = useState(0);
  const [expression, setExpression] = useState<ElfExpression>('neutral');
  const [speech, setSpeech] = useState('');
  const [opening, setOpening] = useState<number | null>(null);
  const [openingOrigin, setOpeningOrigin] = useState<{x:number;y:number}>();
  const [activeDay, setActiveDay] = useState<number | null>(null);
  const [letter, setLetter] = useState<LetterData | null>(null);
  const [closing, setClosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [letterError, setLetterError] = useState('');
  const [reward, setReward] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [ending, setEnding] = useState(false);
  const [freshResult, setFreshResult] = useState(false);
  const reduced = useReducedMotion();
  const sequence = useRef(false);
  const closeGuard = useRef(false);
  const introPending = useRef(false);
  const speechDone = useRef<(() => void) | null>(null);
  const stateRef = useRef(state); stateRef.current = state;
  const letterRef = useRef(letter); letterRef.current = letter;
  const initial = useRef(false);
  const mounted = useRef(true);
  const openRef = useRef<(day: number) => void>(() => {});
  const dialog = (key: keyof typeof defaultDialogs) => stateRef.current?.dialogs?.[key] || defaultDialogs[key];
  function say(text: string, face: ElfExpression, done?: () => void) { setExpression(face); setSpeech(text); speechDone.current = done || null; }
  const refresh = useCallback(async () => {
    const next = await api.state(); if (!mounted.current) return next;
    stateRef.current = next; setState(next); if (!sequence.current) setBudget(next.budget); setError(''); return next;
  }, [api]);

  async function mark(key: 'intro' | 'final' | 'ending') {
    try { await api.seen(key); await refresh(); }
    catch { setError('Non riesco a custodire questo ricordo. Lo ritroverai al prossimo accesso.'); }
  }
  function finalSequence(next: GameState) {
    if (next.finalSeen || !next.finalEligible) return;
    setCelebrating(true);
    say((next.dialogs?.final || defaultDialogs.final).replace('[BUDGET]', String(next.budget)), 'proud', () => { void mark('final'); setCelebrating(false); });
  }
  function showIntro(after?: () => void) {
    introPending.current = true;
    say(dialog('intro'), 'waving', () => { introPending.current = false; void mark('intro'); after?.(); });
  }

  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    void refresh().then(next => {
      if (cancelled || initial.current) return;
      initial.current = true;
      const resume = () => {
        const running = next.days.find(d => d.status === 'in_progress');
        if (running) openRef.current(running.day); else finalSequence(next);
      };
      if (!next.introSeen) showIntro(resume); else resume();
    }).catch(() => { if (!cancelled) setError('La neve ha interrotto il sentiero. Controlla la connessione e riprova.'); });
    const reconnect = () => { if (document.visibilityState === 'visible') void refresh().catch(() => setError('Connessione assente. I tuoi progressi sono al sicuro; il tempo dei quiz continua.')); };
    const offline = () => setError('Connessione assente. I tuoi progressi sono al sicuro; il tempo dei quiz continua.');
    window.addEventListener('online', reconnect); window.addEventListener('offline', offline); document.addEventListener('visibilitychange', reconnect);
    const polling = setInterval(reconnect, 30000);
    return () => { cancelled = true; mounted.current = false; clearInterval(polling); window.removeEventListener('online', reconnect); window.removeEventListener('offline', offline); document.removeEventListener('visibilitychange', reconnect); };
  }, [refresh]);

  function open(day: number) {
    if (sequence.current || activeDay !== null || introPending.current) return;
    const item = stateRef.current?.days.find(d => d.day === day);
    if (!item || item.status === 'locked') {
      setShake(day); say(dialog('locked'), 'mischievous'); setTimeout(() => setShake(null), 700); return;
    }
    const rect = document.querySelector(`[data-day="${day}"]`)?.getBoundingClientRect();
    setOpeningOrigin(rect ? {x:rect.x + rect.width/2,y:rect.y + rect.height/2} : undefined);
    sequence.current = true; setBusy(true); setSpeech(''); setOpening(day); setFreshResult(false); setLetterError('');
  }
  openRef.current = open;
  async function deliver(day: number) {
    try { const result = await api.open(day); setLetter(result); setLetterError(''); }
    catch (e) { setLetterError((e as Error).message); }
  }
  async function giftOpened() {
    if (opening === null) return;
    const day = opening; setOpening(null); setActiveDay(day); setLetter(null);
    await wait(reduced ? 20 : durations.letter);
    await deliver(day);
  }
  const closeLetter = useCallback(async () => {
    if (closeGuard.current) return;
    closeGuard.current = true;
    const last = letterRef.current;
    setClosing(true);
    await wait(reduced ? 30 : durations.fold);
    setActiveDay(null); setLetter(null); setClosing(false); setLetterError('');
    await wait(reduced ? 30 : durations.pause);
    let next: GameState | null = null;
    try { next = await api.state(); setState(next); } catch { setError('Non riesco ad aggiornare il calendario. Il risultato confermato è già custodito.'); }
    if (last?.status === 'correct' && freshResult) {
      say(dialog('correct'), 'happy');
      await wait(reduced ? 20 : durations.expression + durations.speech);
      if (last.reward > 0) { setReward(true); await wait(reduced ? 20 : durations.reward); }
      setBudget(next?.budget ?? last.budget); await wait(reduced ? 20 : durations.budget); setReward(false);
    } else if (last && ['incorrect', 'expired'].includes(last.status)) {
      say(dialog(last.status as 'incorrect' | 'expired'), 'sad');
    } else if (next) setBudget(next.budget);
    sequence.current = false; closeGuard.current = false; setBusy(false);
    if (last?.day === 25 && !next?.endingSeen) {
      setEnding(true); say(dialog('ending'), 'waving', () => { void mark('ending'); if (next) finalSequence(next); });
    } else if (next?.finalEligible && !next.finalSeen) {
      if (last?.status !== 'correct') await wait(reduced ? 20 : 1000);
      finalSequence(next);
    } else if (last?.day === 19 && next && next.quizCompleted < next.quizTotal && !next.competitiveClosed) {
      if (last.status !== 'correct') await wait(reduced ? 20 : 1000);
      say(dialog('backlog'), 'mischievous');
    }
  }, [api, closing, freshResult, reduced]);

  function speechFinished() { setSpeech(''); const done = speechDone.current; speechDone.current = null; done?.(); }
  const dateLabel = state ? new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', timeZone: state.timezone }).format(new Date(state.serverNow)) : '';
  const available = state?.days.filter(d => d.status === 'available').length || 0;
  return <ChristmasScene celebrating={celebrating} ending={ending}>
    {preview && <div className="preview-toolbar"><strong>Anteprima di Admin</strong><label>Dicembre <select aria-label="Giorno simulato" defaultValue="25" onChange={e => { preview.setDate(Number(e.target.value)); void refresh(); }}>{Array.from({ length: 26 }, (_, i) => <option value={i} key={i}>{i === 0 ? 'prima del 1°' : i}</option>)}</select></label><label>Prossimo esito <select aria-label="Esito simulato" onChange={e => preview.force(e.target.value === 'auto' ? null : e.target.value as 'correct' | 'incorrect' | 'expired')}><option value="auto">La mia risposta</option><option value="correct">Corretto</option><option value="incorrect">Errato</option><option value="expired">Scaduto</option></select></label><label>Timer <select aria-label="Timer anteprima" onChange={e => preview.setTimeLimit(Number(e.target.value) || null)}><option value="0">Originale</option><option value="5">5 secondi</option><option value="10">10 secondi</option></select></label><label>Elfo <select aria-label="Espressione elfo" value={expression} onChange={e => setExpression(e.target.value as ElfExpression)}>{['neutral','happy','sad','mischievous','surprised','proud','waving'].map(x => <option key={x}>{x}</option>)}</select></label><label>Budget <input type="range" min="0" max="65" step="5" aria-label="Budget simulato" value={budget} onChange={e => { preview.setBudget(Number(e.target.value)); void refresh(); }}/></label><button onClick={() => { setEnding(true); say(dialog('ending'), 'waving'); }}>Natale</button><button onClick={() => { setCelebrating(true); say(dialog('final').replace('[BUDGET]', String(budget)), 'proud'); }}>Finale quiz</button><button onClick={() => { preview.reset(); setEnding(false); setCelebrating(false); setSpeech(''); void refresh(); }}>Azzera anteprima</button><button onClick={onExit}>Torna al laboratorio</button></div>}
    <div className="calendar-layout">
      <header className="scene-heading"><p>UN DICEMBRE TUTTO NOSTRO</p><h1>A little Christmas<br/><em>for you</em></h1><div className="heading-rule"><span/>1 — 25 DICEMBRE {state?.year || 2026}<span/></div></header>
      <BudgetCounter value={budget} reward={reward}/>
      <div className="tree-stage"><AdventTree days={state?.days || []} onOpen={open} busy={busy || !state} openingDay={opening} shakeDay={shake}/></div>
      <p className="calendar-note">{state ? (available ? `${available === 1 ? 'C’è un pacchetto' : `Ci sono ${available} pacchetti`} da scartare.` : state.days.every(d => d.status === 'locked') ? 'Le cose belle sanno farsi aspettare.' : 'Ogni letterina custodisce un po’ di noi.') : 'Sto preparando la tua sorpresa…'}<span>{state?.days.some(d => ['single','ranking'].includes(d.kind || '') && d.status === 'available') ? 'Nei quiz il tempo parte appena leggi la domanda.' : 'Un piccolo Natale, un giorno alla volta.'}</span></p>
      <div className="elf-corner"><ElfCharacter expression={expression} onClick={() => { if (!sequence.current) showIntro(); }}/>{speech ? <SpeechBubble text={speech} onDone={speechFinished}/> : <p className="elf-whisper">Psst… toccami.<br/>Ho qualcosa da raccontarti.</p>}</div>
      <footer className="scene-footer"><span>{preview ? 'UNA PROVA, NESSUN PROGRESSO REALE' : dateLabel}</span><span>un piccolo momento di magia</span><button onClick={onExit} disabled={busy}>{demo ? 'Ricomincia' : preview ? 'Laboratorio' : 'Chiudi il libro'}</button></footer>
    </div>
    {error && <div className="connection-note" role="alert"><p>{error}</p><button onClick={() => void refresh().catch(() => {})}>Riprova</button></div>}
    {opening !== null && <GiftOpeningAnimation day={opening} origin={openingOrigin} onComplete={() => void giftOpened()}/>}
    {activeDay !== null && <AnimatedLetter day={activeDay} letter={letter} closing={closing} api={api} onUpdate={data => { if (letterRef.current?.status === 'in_progress' && data.status === 'correct') setFreshResult(true); setLetter(data); setLetterError(''); }} onClose={() => void closeLetter()} onError={setLetterError} error={letterError} onRetry={() => void deliver(activeDay)} autoClose={freshResult}/>}
  </ChristmasScene>;
}

export default function App() {
  const adminRoute = window.location.pathname.startsWith('/admin');
  const [role, setRole] = useState<'admin' | 'player' | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  useEffect(() => { let active = true; authenticationService.current().then(value => { if (active) setRole(value); }).catch(() => {}).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, []);
  async function logout() { try { await authenticationService.logout(); setRole(null); setPreview(null); } catch (e) { setError((e as Error).message); } }
  async function startPreview() { try { const data = await adminService.dashboard(); setPreview(createPreview(data)); } catch (e) { setError((e as Error).message); } }
  if (loading) return <ChristmasScene><div className="book-loading">Il tuo piccolo Natale si sta svegliando…</div></ChristmasScene>;
  if (!role) return <LoginPage admin={adminRoute} onLogin={setRole}/>;
  if (role === 'player' && adminRoute) return <ChristmasScene><section className="access-denied"><h1>Questo laboratorio è riservato ad Admin.</h1><a className="ink-button" href="/">Torna al tuo calendario</a></section></ChristmasScene>;
  return <>{error && <div className="app-error" role="alert">{error}<button onClick={() => setError('')}>Chiudi</button></div>}<Suspense fallback={<div className="book-loading">Sto aprendo il laboratorio…</div>}>{preview ? <Calendar key="preview" api={preview.api} preview={preview} onExit={() => setPreview(null)}/> : role === 'admin' ? <AdminDashboard onPreview={() => void startPreview()} onLogout={() => void logout()}/> : <Calendar key="game" api={gameService} onExit={() => void logout()}/>}</Suspense></>;
}
