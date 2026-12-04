import { useId, useState } from 'react';
import type { AdminData } from './types';

type Action = 'unlock' | 'adjust_budget' | 'freeze' | 'reset_quiz' | 'reset_all';
const actionDetails: Record<Action, { title: string; description: string; button: string; destructive: boolean }> = {
  unlock: { title: 'Apri un pacchetto in anticipo', description: 'Il giocatore potrà aprire questa giornata anche prima della data prevista.', button: 'Sblocca il pacchetto', destructive: false },
  adjust_budget: { title: 'Registra una rettifica', description: 'Aggiungi o sottrai una somma al budget. Il motivo e l’importo resteranno nel registro delle modifiche.', button: 'Registra la rettifica', destructive: true },
  freeze: { title: 'Congela il budget finale', description: 'Chiude la fase competitiva. I quiz rimanenti saranno consultabili, senza nuove ricompense. Questa chiusura è definitiva, salvo un reset completo del gioco.', button: 'Congela il budget', destructive: true },
  reset_quiz: { title: 'Ripristina un quiz', description: 'Cancella il tentativo e la relativa ricompensa. Il giocatore potrà riprovare quando la giornata sarà disponibile. Gli altri progressi rimangono.', button: 'Ripristina questo quiz', destructive: true },
  reset_all: { title: 'Azzera tutti i progressi', description: 'Elimina tentativi, ricompense, rettifiche e letture del giocatore. Ripristina introduzione e conclusioni e riapre la fase competitiva. I contenuti e il registro delle modifiche restano.', button: 'Azzera tutti i progressi', destructive: true },
};

export function ExtraordinaryActions({ data, busy, onAction }: { data: AdminData; busy: boolean; onAction: (action: string, payload: Record<string, unknown>) => Promise<void> }) {
  const [selected, setSelected] = useState<Action | null>(null);
  const [day, setDay] = useState(2);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const id = useId();
  const details = selected ? actionDetails[selected] : null;
  function select(action: Action) {
    setSelected(action); setReason(''); setConfirmation(''); setError(''); setMessage('');
    if (action === 'reset_quiz') setDay(data.days.find(d => d.kind === 'single' || d.kind === 'ranking')?.day ?? 2);
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (!selected || !details) return;
    setError('');
    if (details.destructive && confirmation !== 'CONFERMO') { setError('Scrivi CONFERMO per autorizzare questa operazione.'); return; }
    if (reason.trim().length < 4) { setError('Scrivi un motivo di almeno quattro caratteri per il registro.'); return; }
    const payload: Record<string, unknown> = { reason: reason.trim(), confirm: true };
    if (selected === 'unlock' || selected === 'reset_quiz') payload.day = day;
    if (selected === 'adjust_budget') {
      const parsed = Number(amount.replace(',', '.'));
      if (!Number.isInteger(parsed) || parsed === 0 || Math.abs(parsed) > 1000) { setError('Inserisci un importo in euro interi, diverso da zero e compreso tra −1.000 e 1.000 €.'); return; }
      payload.amount = parsed;
    }
    try { await onAction(selected, payload); setSelected(null); setMessage('Operazione registrata. Il riepilogo è aggiornato.'); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Operazione non riuscita. Nessuna conferma dal server.'); }
  }
  return <section className="admin-panel admin-extraordinary"><div className="admin-section-heading"><div><span className="admin-eyebrow">Solo quando serve</span><h2>Gestione straordinaria</h2></div></div>
    <div className="admin-action-choices">{(Object.keys(actionDetails) as Action[]).map(action => <button key={action} className={`admin-button admin-button-subtle ${selected === action ? 'is-selected' : ''}`} onClick={() => select(action)} disabled={busy || (action === 'freeze' && data.settings.competitiveClosed)}>{actionDetails[action].title}</button>)}</div>
    {data.settings.competitiveClosed && <p className="admin-note">La fase competitiva è chiusa. Il budget finale è congelato.</p>}
    {details && selected && <form className="admin-confirmation" onSubmit={submit} aria-label={details.title}><h3>{details.title}</h3><p>{details.description}</p>
      {(selected === 'unlock' || selected === 'reset_quiz') && <><label htmlFor={`${id}-day`}>Giornata</label><select id={`${id}-day`} value={day} onChange={e => setDay(Number(e.target.value))}>{data.days.filter(d => selected === 'unlock' || d.kind === 'single' || d.kind === 'ranking').map(d => <option key={d.day} value={d.day}>{d.day} dicembre — {d.title}</option>)}</select></>}
      {selected === 'adjust_budget' && <><label htmlFor={`${id}-amount`}>Importo in euro interi, negativo per sottrarre</label><input id={`${id}-amount`} type="number" min={-1000} max={1000} step={1} placeholder="Es. 5 oppure -5" value={amount} onChange={e => setAmount(e.target.value)} required /></>}
      <label htmlFor={`${id}-reason`}>Motivo, conservato nel registro</label><textarea id={`${id}-reason`} value={reason} onChange={e => setReason(e.target.value)} required minLength={4} maxLength={1000} rows={2} />
      {details.destructive && <><label htmlFor={`${id}-confirm`}>Scrivi <strong>CONFERMO</strong> per continuare</label><input id={`${id}-confirm`} value={confirmation} onChange={e => setConfirmation(e.target.value)} autoComplete="off" spellCheck={false} required pattern="CONFERMO" /></>}
      {error && <p className="admin-alert" role="alert">{error}</p>}
      <div className="admin-form-actions"><button className={`admin-button ${details.destructive ? 'admin-button-danger' : ''}`} disabled={busy} type="submit">{busy ? 'Attendi…' : details.button}</button><button className="admin-text-button" type="button" disabled={busy} onClick={() => setSelected(null)}>Annulla</button></div>
    </form>}
    {message && <p className="admin-success" role="status">{message}</p>}
  </section>;
}
