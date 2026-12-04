import { dateTime, euro, kindNames, statusNames } from './types';
import type { AdminDay } from './types';

export function ProgressMonitor({ days, timezone, onEdit }: { days: AdminDay[]; timezone: string; onEdit: (day: number) => void }) {
  return <section className="admin-panel" aria-labelledby="progress-title">
    <div className="admin-section-heading"><div><span className="admin-eyebrow">Un giorno alla volta</span><h2 id="progress-title">Il suo dicembre</h2></div>
      <p>Le risposte restano legate alla versione del quiz giocata.</p></div>
    <div className="admin-table-scroll" role="region" aria-label="Progressi delle 25 giornate" tabIndex={0}>
      <table className="admin-progress-table"><thead><tr><th>Giorno</th><th>Lettera</th><th>Disponibilità</th><th>Stato</th><th>La sua risposta</th><th>Soluzione</th><th>Tempo</th><th>Ricompensa</th><th><span className="admin-sr-only">Modifica</span></th></tr></thead>
        <tbody>{days.map(day => {
          const p = day.progress;
          const options = p?.options?.length ? p.options : day.options;
          const label = (ids: string[] | null | undefined) => ids?.length ? ids.map(id => options.find(option => option.id === id)?.label ?? id).join(' · ') : '—';
          return <tr key={day.day}>
            <th scope="row"><span className="admin-day-number">{day.day}</span><small>{day.unlockDate}</small></th>
            <td><strong>{day.title || kindNames[day.kind]}</strong><small>{kindNames[day.kind]}</small></td>
            <td>{!day.published ? 'Non pubblicato' : p?.available ? 'Disponibile' : 'Futuro'}</td>
            <td><span className={`admin-status admin-status-${p?.status ?? 'locked'}`}>{statusNames[p?.status ?? 'locked'] ?? p?.status}</span></td>
            <td className="admin-answer-cell">{label(p?.answer)}</td>
            <td className="admin-answer-cell">{label(p?.solution?.length ? p.solution : day.solution)}</td>
            <td>{p?.secondsUsed != null ? `${Math.max(0, Math.round(p.secondsUsed))} s` : '—'}
              {p?.startedAt && <small>Inizio: {dateTime(p.startedAt, timezone)}</small>}
              {p?.submittedAt && <small>Invio: {dateTime(p.submittedAt, timezone)}</small>}
              {p?.status === 'in_progress' && <small>Scadenza: {dateTime(p.deadline, timezone)}</small>}</td>
            <td>{euro(p?.reward ?? 0)}</td>
            <td><button className="admin-text-button" onClick={() => onEdit(day.day)} aria-label={`Modifica lettera del ${day.day} dicembre`}>Modifica</button></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  </section>;
}
