import { useEffect, useRef, useState } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy, sortableKeyboardCoordinates, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { LetterData, QuizOption } from '../types';

export function CountdownTimer({ deadline, serverNow, onExpire, settled = false }: { deadline: string; serverNow: string; onExpire: () => void; settled?: boolean }) {
  const [remaining, setRemaining] = useState(0);
  const anchor = useRef({ start: 0, duration: 0 });
  const callback = useRef(onExpire);
  callback.current = onExpire;
  useEffect(() => {
    anchor.current = { start: performance.now(), duration: Math.max(0, Date.parse(deadline) - Date.parse(serverNow)) };
    let fired = false;
    function tick() {
      const ms = Math.max(0, anchor.current.duration - (performance.now() - anchor.current.start));
      setRemaining(Math.ceil(ms / 1000));
      if (ms === 0 && !fired && !settled) { fired = true; callback.current(); }
    }
    tick(); const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [deadline, serverNow, settled]);
  return <div className={`countdown ${remaining <= 10 && !settled ? 'countdown-urgent' : ''}`} role="timer" aria-label={`${remaining} secondi rimanenti`}><svg viewBox="0 0 24 28" aria-hidden="true"><path d="M4 2h16M4 26h16M6 3c0 6 2 8 6 11-4 3-6 5-6 11m12-22c0 6-2 8-6 11 4 3 6 5 6 11" fill="none" stroke="currentColor" strokeWidth="1.4"/><path d="m8 22 4-5 4 5Z" fill="currentColor"/></svg><span>{settled ? 'Terminato' : `${remaining} s`}</span></div>;
}

export function SingleChoiceQuiz({ options, answer, onChange, disabled, solution }: { options: QuizOption[]; answer: string[]; onChange: (ids: string[]) => void; disabled: boolean; solution?: string[] }) {
  return <fieldset className="quiz-options" disabled={disabled}><legend className="sr-only">Scegli una risposta</legend>{options.map((option, index) => <label key={option.id} className={`quiz-option ${answer[0] === option.id ? 'selected' : ''} ${solution?.includes(option.id) ? 'solution' : ''}`}>
    <input type="radio" name="answer" value={option.id} checked={answer[0] === option.id} onChange={() => onChange([option.id])}/><span className="option-letter">{String.fromCharCode(65 + index)}</span><span>{option.label}</span>{solution?.includes(option.id) && <span className="sr-only">Risposta corretta</span>}
  </label>)}</fieldset>;
}

function RankingItem({ option, index, move, disabled }: { option: QuizOption; index: number; move: (from: number, to: number) => void; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: option.id, disabled });
  return <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 5 : undefined }} className={`ranking-item ${isDragging ? 'dragging' : ''}`}>
    <span className="rank-number">{index + 1}</span><button type="button" className="drag-handle" {...attributes} {...listeners} disabled={disabled} aria-label={`Trascina ${option.label}`}><svg viewBox="0 0 12 20" aria-hidden="true">{[4,10,16].map(y => <g key={y}><circle cx="3" cy={y} r="1.3"/><circle cx="9" cy={y} r="1.3"/></g>)}</svg></button><span className="rank-label">{option.label}</span>
    <span className="rank-controls"><button type="button" aria-label={`Sposta ${option.label} su`} disabled={disabled || index === 0} onClick={() => move(index, index - 1)}>↑</button><button type="button" aria-label={`Sposta ${option.label} giù`} disabled={disabled || index === 3} onClick={() => move(index, index + 1)}>↓</button></span>
  </li>;
}

export function RankingQuiz({ options, answer, onChange, disabled }: { options: QuizOption[]; answer: string[]; onChange: (ids: string[]) => void; disabled: boolean }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const ids = answer.length === 4 ? answer : options.map(o => o.id);
  const move = (from: number, to: number) => { if (!disabled) onChange(arrayMove(ids, from, to)); };
  return <div className="ranking-quiz"><p className="quiz-instruction">Dalla preferita alla meno preferita.<br/>Trascina il piccolo manico o usa i pulsanti su e giù.</p><DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => { if (over && active.id !== over.id) move(ids.indexOf(String(active.id)), ids.indexOf(String(over.id))); }}><SortableContext items={ids} strategy={verticalListSortingStrategy}><ol className="ranking-list">{ids.map((id, i) => <RankingItem key={id} option={options.find(o => o.id === id)!} index={i} move={move} disabled={disabled}/>)}</ol></SortableContext></DndContext></div>;
}

export function QuizResult({ letter }: { letter: LetterData }) {
  const names = (ids?: string[]) => ids?.map(id => letter.options.find(o => o.id === id)?.label || id) || [];
  return <section className={`quiz-result result-${letter.status}`} aria-live="polite"><p className="result-title">{letter.status === 'correct' ? 'Proprio così, amore.' : letter.status === 'expired' ? 'Il tempo è volato via…' : 'Questa volta ti ho sorpreso.'}</p>
    {letter.status === 'correct' ? <p>{letter.reward > 0 ? 'Altri 5 € per il tuo regalo di Natale.' : 'Risposta corretta. Il budget è già stato congelato.'}</p> : <><p>La tua risposta: {names(letter.answer).join(' · ') || 'nessuna risposta inviata'}</p><p className="solution-heading">{letter.kind === 'ranking' ? 'Ecco l’ordine giusto:' : 'La risposta giusta è:'}</p><ol className={letter.kind === 'ranking' ? 'solution-list' : 'solution-list single-solution'}>{names(letter.solution).map((label, i) => <li key={i}>{label}</li>)}</ol></>}
  </section>;
}
