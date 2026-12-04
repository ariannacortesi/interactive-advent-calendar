import { useEffect, useId, useState } from 'react';
import { kindNames } from './types';
import type { AdminDay } from './types';

function safeLink(value: string) {
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; }
}

export function CalendarEditor({ day, saving, onSave, onDirtyChange }: { day: AdminDay; saving: boolean; onSave: (day: AdminDay) => Promise<void>; onDirtyChange?: (dirty: boolean) => void }) {
  const [draft, setDraft] = useState<AdminDay>(() => structuredClone(day));
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const formId = useId();
  const quiz = draft.kind === 'single' || draft.kind === 'ranking';
  const changed = JSON.stringify(draft) !== JSON.stringify(day);
  useEffect(() => { onDirtyChange?.(changed && !saved); }, [changed, saved, onDirtyChange]);
  const update = (patch: Partial<AdminDay>) => { setDraft(d => ({ ...d, ...patch })); setError(''); setSaved(false); };
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (quiz && (draft.options.length !== 4 || draft.options.some(option => !option.label.trim()))) { setError('Servono esattamente quattro opzioni compilate.'); return; }
    if (quiz && (draft.solution.length !== (draft.kind === 'ranking' ? 4 : 1) || new Set(draft.solution).size !== draft.solution.length || draft.solution.some(id => !draft.options.some(o => o.id === id)))) { setError('Controlla la soluzione: ogni posizione deve contenere un’opzione diversa.'); return; }
    if (draft.links.some(link => !link.label.trim() || !safeLink(link.url))) { setError('Ogni collegamento deve avere un’etichetta e un indirizzo HTTPS valido, senza credenziali.'); return; }
    try { await onSave(draft); setSaved(true); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Non sono riuscito a salvare la lettera. Riprova.'); }
  }
  return <div className="admin-editor-layout">
    <section className="admin-panel admin-editor" aria-labelledby={`${formId}-title`}>
      <div className="admin-section-heading"><div><span className="admin-eyebrow">La bottega di Admin</span><h2 id={`${formId}-title`}>Lettera del {day.day} dicembre</h2></div><span className="admin-kind">{kindNames[day.kind]}</span></div>
      <p className="admin-note">I tentativi già iniziati conservano domanda, opzioni, soluzione e tempo originali.</p>
      <form onSubmit={submit}>
        <label htmlFor={`${formId}-title-field`}>Titolo</label><input id={`${formId}-title-field`} required maxLength={200} value={draft.title} onChange={e => update({ title: e.target.value })} />
        <label htmlFor={`${formId}-body`}>{quiz ? 'Domanda' : 'Testo della lettera'}</label><textarea id={`${formId}-body`} required rows={7} maxLength={10000} value={draft.body} onChange={e => update({ body: e.target.value })} />
        <div className="admin-form-row"><div><label htmlFor={`${formId}-unlock`}>Data di sblocco</label><input id={`${formId}-unlock`} type="date" required value={draft.unlockDate} onChange={e => update({ unlockDate: e.target.value })} /></div>
          {quiz && <div><label htmlFor={`${formId}-time`}>Tempo, in secondi</label><input id={`${formId}-time`} type="number" min={5} max={600} required value={draft.timeLimit ?? 30} onChange={e => update({ timeLimit: Number(e.target.value) })} /></div>}</div>
        <label className="admin-checkbox"><input type="checkbox" checked={draft.published} onChange={e => update({ published: e.target.checked })} /><span>Pacchetto pubblicato nel calendario</span></label>
        {quiz && <fieldset><legend>Le quattro opzioni</legend>{draft.options.map((option, index) => <div key={option.id} className="admin-option-edit"><label htmlFor={`${formId}-option-${index}`}>Opzione {index + 1}</label><input id={`${formId}-option-${index}`} required maxLength={1000} value={option.label} onChange={e => update({ options: draft.options.map((item, i) => i === index ? { ...item, label: e.target.value } : item) })} /></div>)}</fieldset>}
        {quiz && <fieldset><legend>{draft.kind === 'ranking' ? 'Sequenza corretta, dalla preferita alla meno preferita' : 'Risposta corretta'}</legend>
          {Array.from({ length: draft.kind === 'ranking' ? 4 : 1 }, (_, index) => <div key={index} className="admin-solution-edit"><label htmlFor={`${formId}-solution-${index}`}>{draft.kind === 'ranking' ? `Posizione ${index + 1}` : 'Soluzione'}</label>
            <select id={`${formId}-solution-${index}`} required value={draft.solution[index] ?? ''} onChange={e => { const solution = [...draft.solution]; solution[index] = e.target.value; update({ solution }); }}><option value="" disabled>Seleziona un’opzione</option>{draft.options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></div>)}
        </fieldset>}
        <fieldset><legend>Collegamenti esterni</legend>{draft.links.map((link, index) => <div className="admin-link-edit" key={index}><label htmlFor={`${formId}-link-label-${index}`}>Etichetta {index + 1}</label><input id={`${formId}-link-label-${index}`} required maxLength={200} value={link.label} onChange={e => update({ links: draft.links.map((item, i) => i === index ? { ...item, label: e.target.value } : item) })} /><label htmlFor={`${formId}-link-url-${index}`}>Indirizzo HTTPS</label><input id={`${formId}-link-url-${index}`} required type="url" value={link.url} onChange={e => update({ links: draft.links.map((item, i) => i === index ? { ...item, url: e.target.value } : item) })} /><button className="admin-text-button admin-danger-text" type="button" onClick={() => update({ links: draft.links.filter((_, i) => i !== index) })}>Rimuovi collegamento</button></div>)}
          <button className="admin-button admin-button-subtle" type="button" disabled={draft.links.length >= 10} onClick={() => update({ links: [...draft.links, { label: '', url: 'https://' }] })}>Aggiungi collegamento</button></fieldset>
        {error && <p className="admin-alert" role="alert">{error}</p>}
        {saved && <p className="admin-success" role="status">Lettera salvata. I progressi del giocatore sono rimasti intatti.</p>}
        <div className="admin-form-actions"><button className="admin-button" disabled={saving} type="submit">{saving ? 'Salvataggio…' : 'Salva la lettera'}</button><span>{changed && !saved ? 'Modifiche non salvate' : 'Versione salvata'}</span></div>
      </form>
    </section>
    <aside className="admin-preview" aria-label="Anteprima della lettera prima del salvataggio">
      <p className="admin-eyebrow">Anteprima prima del salvataggio</p>
      <div className="admin-letter-preview"><svg viewBox="0 0 180 36" aria-hidden="true"><path d="M14 24Q52 4 90 21Q132 3 166 24" fill="none" stroke="currentColor" /><path d="M38 17q-12-17-18-7q0 12 18 7m10-3q-4-17 6-12q8 8-6 12m80 2q6-20 14-12q2 12-14 12m18 4q16-14 20-4q-3 10-20 4" fill="#64866e"/><g fill="#8e3735"><circle cx="75" cy="19" r="3"/><circle cx="81" cy="16" r="3"/><circle cx="82" cy="23" r="3"/><circle cx="105" cy="19" r="3"/></g></svg>
        <span className="admin-preview-day">{day.day} dicembre</span><h3>{draft.title}</h3><div className="admin-preview-body">{draft.body}</div>
        {quiz && <><div className="admin-preview-timer">{draft.timeLimit} secondi · +5 € se corretta</div><ol className="admin-preview-options">{draft.options.map(option => <li key={option.id}>{option.label}</li>)}</ol><p className="admin-preview-caption">La disposizione delle opzioni sarà casuale nel quiz.</p></>}
        {draft.links.map((link, index) => <span className="admin-preview-link" key={index}>{link.label || 'Titolo del collegamento'}</span>)}
        <span className="admin-letter-signature">Con amore, Admin</span>
      </div>
    </aside>
  </div>;
}
