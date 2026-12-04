import { useState } from 'react';
import { Calendar } from './App';
import { createDemo } from './services/demo';
import './styles/demo.css';

export default function PublicDemo() {
  const [run, setRun] = useState(() => ({ id: 0, api: createDemo() }));
  const restart = () => setRun(previous => ({ id: previous.id + 1, api: createDemo() }));
  return <div className="public-demo">
    <aside className="demo-notice" aria-label="Informazioni sulla demo">
      <div><strong>Un piccolo Natale da provare</strong><span>Demo libera · 25 pacchetti disponibili · Progressi temporanei, solo tuoi</span></div>
      <button onClick={restart}>Ricomincia</button>
      <a href="https://github.com/ariannacortesi/interactive-advent-calendar" target="_blank" rel="noopener noreferrer">GitHub</a>
    </aside>
    <Calendar key={run.id} api={run.api} demo onExit={restart}/>
  </div>;
}
