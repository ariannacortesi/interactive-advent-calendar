import { useEffect, useId, useState } from 'react';
import type { AdminData } from './types';

const dialogNames: Record<string, string> = {
  intro: 'Il primo incontro', locked: 'Pacchetto futuro', correct: 'Risposta corretta',
  incorrect: 'Risposta errata', expired: 'Tempo scaduto', final: 'Budget finale',
  backlog: 'Quiz ancora da recuperare', ending: 'Saluto di Natale',
};

export function AdminSettings({ settings, busy, onSave, onDirtyChange }: { settings: AdminData['settings']; busy: boolean; onSave: (settings: { year: number; timezone: string; dialogs: Record<string, string> }) => Promise<void>; onDirtyChange?: (dirty: boolean) => void }) {
  const [year, setYear] = useState(settings.year);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [dialogs, setDialogs] = useState({ ...settings.dialogs });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const prefix = useId();
  const dirty = year !== settings.year || timezone !== settings.timezone || JSON.stringify(dialogs) !== JSON.stringify(settings.dialogs);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  async function save(event: React.FormEvent) {
    event.preventDefault(); setMessage(''); setError('');
    try {
      new Intl.DateTimeFormat('it-IT', { timeZone: timezone }).format();
    } catch { setError('Inserisci un fuso orario valido, per esempio Europe/Rome.'); return; }
    try { await onSave({ year, timezone, dialogs }); setMessage('Impostazioni salvate.'); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Salvataggio non riuscito.'); }
  }
  return <section className="admin-panel admin-settings"><div className="admin-section-heading"><div><span className="admin-eyebrow">I piccoli dettagli</span><h2>Calendario e voce dell’elfo</h2></div></div>
    <form onSubmit={save}><div className="admin-form-row"><div><label htmlFor={`${prefix}-year`}>Anno del calendario</label><input id={`${prefix}-year`} type="number" min={2026} max={2100} value={year} onChange={e => setYear(Number(e.target.value))} required /></div><div><label htmlFor={`${prefix}-timezone`}>Fuso orario</label><input id={`${prefix}-timezone`} value={timezone} onChange={e => setTimezone(e.target.value)} autoComplete="off" required /></div></div>
      <p className="admin-note">Lo sblocco dipende sempre dall’ora del server in questo fuso orario. Cambiare anno aggiorna l’anno delle date di tutte le lettere; giorno e mese si modificano nell’editor.</p>
      <fieldset><legend>I dialoghi dell’elfo</legend><p className="admin-note">Una riga vuota separa i paragrafi. Il segnaposto <code>[BUDGET]</code> viene sostituito con la somma finale.</p>
        {Object.entries(dialogs).map(([key, value]) => <div key={key}><label htmlFor={`${prefix}-dialog-${key}`}>{dialogNames[key] ?? key}</label><textarea id={`${prefix}-dialog-${key}`} rows={key === 'intro' ? 7 : 3} maxLength={8000} required value={value} onChange={e => setDialogs(current => ({ ...current, [key]: e.target.value }))} /></div>)}
      </fieldset>
      {error && <p className="admin-alert" role="alert">{error}</p>}{message && <p className="admin-success" role="status">{message}</p>}
      <button className="admin-button" type="submit" disabled={busy}>{busy ? 'Salvataggio…' : 'Salva le impostazioni'}</button>
    </form>
  </section>;
}
