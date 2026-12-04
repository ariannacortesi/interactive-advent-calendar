import { createPreview } from './preview';
import type { DayKind, GameAPI } from '../types';
import { defaultDialogs } from '../config';

// DEMO_CONTENT_ONLY: fictional public examples, never production content or credentials.
export function createDemo(): GameAPI {
  const kinds: DayKind[] = ['evening','single','single','connection','single','single','evening','single','single','connection','ranking','single','single','evening','single','ranking','connection','single','single','surprise','surprise','surprise','surprise','surprise','christmas'];
  const days = kinds.map((kind, index) => {
    const day = index + 1;
    const quiz = kind === 'single' || kind === 'ranking';
    let title = `Un pensiero per il giorno ${day}`;
    let body = 'Prenditi una pausa: prepara una bevanda calda e guarda le luci fuori dalla finestra.';
    let labels = ['Uno', 'Due', 'Tre', 'Quattro'];
    let correct = 0;
    if (kind === 'single') { title = 'Una piccola sfida'; body = `Quanto fa ${day} + 1?`; labels = [1,2,3,4].map(n => String(day+n)); }
    if (day === 2) { title = 'Il giro delle stagioni'; body = 'Quale stagione segue l’autunno?'; labels = ['Inverno','Primavera','Estate','Autunno']; }
    if (day === 3) { title = 'Un cielo senza nuvole'; body = 'Quale colore associamo al cielo sereno?'; labels = ['Rosso','Verde','Blu','Giallo']; correct = 2; }
    if (kind === 'ranking') { title = 'Ogni cosa al suo posto'; body = 'Ordina questi numeri dal più piccolo al più grande.'; }
    if (kind === 'evening') { title = 'Una serata creativa'; body = 'Prepara biscotti a forma di stella e decorali con fantasia. Oppure disegna su un foglio la tua decorazione natalizia preferita!'; }
    if (kind === 'connection') { title = 'Una domanda gentile'; body = 'Quale piccolo gesto ti ha fatto sorridere questa settimana? Fermati un momento a ricordarlo.'; }
    if (kind === 'surprise') { title = 'Un regalo di tempo'; body = 'La sorpresa di oggi: dieci minuti tutti per te. Scegli una canzone, apri un libro o fai una breve passeggiata.'; }
    if (kind === 'christmas') { title = 'Buone feste!'; body = 'Sei arrivato all’ultimo pacchetto. Grazie per aver esplorato questo piccolo mondo invernale!'; }
    const options = quiz ? labels.map((label, n) => ({ id: `demo-${day}-${n}`, label })) : [];
    return { day, kind, title, body, timeLimit: kind === 'ranking' ? 45 : quiz ? 60 : null, options, solution: kind === 'ranking' ? options.map(o=>o.id) : quiz ? [options[correct].id] : [], links: [] };
  });
  const preview = createPreview({ days, settings: { year: 2026, timezone: 'Europe/Rome', dialogs: { ...defaultDialogs, intro: 'Benvenuto! Qui puoi aprire tutti i 25 pacchetti, provare i quiz e incontrare l’elfo. Il budget è virtuale e nessun dato viene condiviso. Ricaricando la pagina o scegliendo Ricomincia, riparti da zero.' } } });
  return { ...preview.api, state: async () => ({ ...await preview.api.state(), role: 'player' }) };
}
