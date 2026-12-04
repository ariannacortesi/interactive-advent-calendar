import { useCallback, useEffect, useState } from 'react';
import { adminService } from '../../services/api';
import { CalendarEditor } from './CalendarEditor';
import { ProgressMonitor } from './ProgressMonitor';
import { AdminSettings } from './AdminSettings';
import { ExtraordinaryActions } from './ExtraordinaryActions';
import { dateTime, euro, kindNames } from './types';
import type { AdminData, AdminDay } from './types';
import '../../styles/admin.css';

type Tab = 'progress' | 'letters' | 'settings' | 'audit';
const auditNames: Record<string, string> = { settings: 'Impostazioni aggiornate', reset_quiz: 'Quiz ripristinato', reset_all: 'Progressi azzerati', unlock: 'Pacchetto sbloccato', adjust_budget: 'Rettifica del budget', freeze: 'Budget congelato', save_day: 'Lettera aggiornata', update_day: 'Lettera aggiornata' };
function auditReason(details: Record<string, unknown>) {
  if (typeof details.reason === 'string') return details.reason;
  if (details.request && typeof details.request === 'object' && 'reason' in details.request && typeof details.request.reason === 'string') return details.request.reason;
  return null;
}

export function AdminDashboard({ onPreview, onLogout }: { onPreview: () => void; onLogout: () => void }) {
  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState<Tab>('progress');
  const [selectedDay, setSelectedDay] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editorRevision, setEditorRevision] = useState(0);
  const [editorDirty, setEditorDirty] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<{ tab?: Tab; day?: number; action?: 'preview' | 'logout' } | null>(null);
  const load = useCallback(async () => {
    const next = await adminService.dashboard() as AdminData;
    setData(next); setError('');
  }, []);
  useEffect(() => { let active = true; adminService.dashboard().then(next => { if (active) setData(next as AdminData); }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Il laboratorio non è raggiungibile. Riprova.'); }); return () => { active = false; }; }, []);
  useEffect(() => {
    if (!editorDirty) return;
    const prevent = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [editorDirty]);
  async function refresh() { setBusy(true); try { await load(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Aggiornamento non riuscito.'); } finally { setBusy(false); } }
  async function action(name: string, payload: Record<string, unknown>) {
    setBusy(true);
    try { await adminService.action(name, payload); await load(); }
    finally { setBusy(false); }
  }
  async function saveDay(day: AdminDay) {
    setBusy(true);
    try { const { progress: _progress, ...content } = day; await adminService.saveDay(content); await load(); }
    finally { setBusy(false); }
  }
  function navigate(target: { tab?: Tab; day?: number; action?: 'preview' | 'logout' }, discard = false) {
    if (editorDirty && !discard) { setPendingNavigation(target); return; }
    setPendingNavigation(null); setEditorDirty(false);
    if (target.action === 'preview') { onPreview(); return; }
    if (target.action === 'logout') { onLogout(); return; }
    if (target.tab) setTab(target.tab);
    if (target.day !== undefined) { setSelectedDay(target.day); setEditorRevision(v => v + 1); }
  }
  function edit(day: number) { navigate({ day, tab: 'letters' }); }
  return <main className="admin-shell">
    <header className="admin-header"><div><span className="admin-brand">A little Christmas for you</span><p className="admin-eyebrow">Dietro la magia</p><h1>Il laboratorio di Admin</h1><p>Venticinque piccoli pensieri, custoditi qui.</p></div><div className="admin-header-actions"><button className="admin-button" onClick={() => navigate({ action: 'preview' })} disabled={!data || busy}>Prova il calendario</button><button className="admin-text-button" onClick={() => navigate({ action: 'logout' })}>Esci</button></div></header>
    <nav className="admin-tabs" aria-label="Sezioni del laboratorio">{([{ id: 'progress', label: 'I suoi progressi' }, { id: 'letters', label: 'Le 25 lettere' }, { id: 'settings', label: 'Impostazioni' }, { id: 'audit', label: 'Registro' }] as const).map(item => <button key={item.id} type="button" aria-current={tab === item.id ? 'page' : undefined} onClick={() => { if (tab !== item.id) navigate({ tab: item.id }); }}>{item.label}</button>)}</nav>
    {pendingNavigation && <section className="admin-panel admin-unsaved" aria-label="Modifiche non salvate"><h2>Ci sono modifiche non salvate</h2><p>Puoi tornare a salvarle oppure lasciare questa pagina e scartarle.</p><div className="admin-form-actions"><button className="admin-button" onClick={() => setPendingNavigation(null)}>Continua a modificare</button><button className="admin-text-button admin-danger-text" onClick={() => navigate(pendingNavigation, true)}>Scarta le modifiche e continua</button></div></section>}
    {error && <div className="admin-alert" role="alert"><p>{error}</p><button className="admin-button admin-button-subtle" onClick={refresh} disabled={busy}>Riprova</button></div>}
    {!data && !error && <p className="admin-loading" role="status">Apro il quaderno dei preparativi…</p>}
    {data && <>
      {tab === 'progress' && <><div className="admin-overview-heading"><p>Ultima attività: <strong>{dateTime(data.stats.lastActivity, data.settings.timezone)}</strong></p><button className="admin-text-button" onClick={refresh} disabled={busy}>{busy ? 'Aggiornamento…' : 'Aggiorna progressi'}</button></div>
        <section className="admin-stat-grid" aria-label="Riepilogo del giocatore"><div className="admin-budget-stat"><span>Il budget del suo regalo</span><strong>{euro(data.stats.budget)}</strong><small>Massimo quiz: {euro(data.stats.maxBudget)} · {data.settings.competitiveClosed ? 'Budget congelato' : 'Fase competitiva aperta'}</small></div>
          {[
            ['Quiz completati', `${data.stats.quizCompleted} / 13`], ['Risposte corrette', data.stats.correct], ['Risposte errate', data.stats.incorrect], ['Tempo scaduto', data.stats.expired], ['Quiz da recuperare', data.stats.available], ['Pacchetti aperti', `${data.stats.opened} / 25`],
          ].map(([label, value]) => <div className="admin-stat" key={label}><strong>{value}</strong><span>{label}</span></div>)}
        </section><ProgressMonitor days={data.days} timezone={data.settings.timezone} onEdit={edit} /><ExtraordinaryActions data={data} busy={busy} onAction={action} /></>}
      {tab === 'letters' && <><div className="admin-day-selector"><label htmlFor="admin-day-select">Scegli una lettera</label><select id="admin-day-select" value={selectedDay} onChange={e => navigate({ day: Number(e.target.value) })}>{data.days.map(day => <option key={day.day} value={day.day}>{day.day} dicembre · {kindNames[day.kind]} · {day.title}</option>)}</select><p>La soluzione è riservata a questo laboratorio e alla verifica del server.</p></div>
        {data.days.find(day => day.day === selectedDay) && <CalendarEditor key={`${selectedDay}-${editorRevision}`} day={data.days.find(day => day.day === selectedDay)!} saving={busy} onSave={saveDay} onDirtyChange={setEditorDirty} />}</>}
      {tab === 'settings' && <AdminSettings settings={data.settings} busy={busy} onSave={settings => action('settings', settings)} onDirtyChange={setEditorDirty} />}
      {tab === 'audit' && <section className="admin-panel"><div className="admin-section-heading"><div><span className="admin-eyebrow">La memoria del calendario</span><h2>Registro delle modifiche</h2></div><button className="admin-text-button" onClick={refresh} disabled={busy}>Aggiorna</button></div><p className="admin-note">Gli interventi amministrativi conservano data, azione e motivazione. Il registro non viene cancellato dal reset del giocatore.</p>
        {!data.audit.length ? <p className="admin-empty">Nessuna modifica registrata, per ora.</p> : <ol className="admin-audit-list">{data.audit.map(entry => <li key={entry.id}><time dateTime={entry.createdAt}>{dateTime(entry.createdAt, data.settings.timezone)}</time><div><h3>{auditNames[entry.action] ?? entry.action}</h3>{auditReason(entry.details) && <p>{auditReason(entry.details)}</p>}<details><summary>Dettagli dell’intervento</summary><pre>{JSON.stringify(entry.details, null, 2)}</pre></details></div></li>)}</ol>}
      </section>}
    </>}
    <footer className="admin-footer">Fatto di piccoli segreti e grandi attenzioni.</footer>
  </main>;
}

export default AdminDashboard;
