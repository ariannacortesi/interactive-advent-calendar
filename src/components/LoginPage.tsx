import { useState } from 'react';
import { authenticationService, isConfigured } from '../services/api';
import { ChristmasScene } from './scene';
import { Holly } from './AnimatedLetter';
export function LoginPage({ admin, onLogin }: { admin: boolean; onLogin: (role: 'admin' | 'player') => void }) {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [pending, setPending] = useState(false); const [error, setError] = useState('');
  async function login(event: React.FormEvent) {
    event.preventDefault(); setError(''); setPending(true);
    try { const role = await authenticationService.login(email, password); if (admin && role !== 'admin') { await authenticationService.logout(); throw new Error('Questo piccolo laboratorio è riservato ad Admin.'); } onLogin(role); }
    catch (e) { setError((e as Error).message); } finally { setPending(false); }
  }
  async function local(role: 'admin' | 'player') { setPending(true); try { await authenticationService.localLogin(role); onLogin(role); } catch (e) { setError((e as Error).message); } finally { setPending(false); } }
  return <ChristmasScene><div className="login-scene"><div className="login-topnote">UN DICEMBRE TUTTO NOSTRO</div><article className="invitation"><div className="envelope-stitch"/><Holly/><p className="invitation-kicker">{admin ? 'Il laboratorio di Admin' : 'a little'}</p><h1>{admin ? 'Dietro la magia' : <>Christmas<br/><em>for you</em></>}</h1><p className="invitation-note">{admin ? 'Ogni sorpresa comincia da qui.' : 'Una piccola sorpresa di Natale, solo per te.'}</p><div className="wax-seal" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="m20 7 3.5 8 8.5 1-6.5 6 1.5 9-7-4.5-7 4.5 1.5-9L8 16l8.5-1Z" fill="none" stroke="currentColor" strokeWidth="1.4"/></svg></div>
      {__LOCAL_PREVIEW__ ? <div className="local-invitation"><p>Laboratorio locale<br/><small>Le prove restano su questo computer.</small></p><button className="ink-button" disabled={pending} onClick={() => void local(admin ? 'admin' : 'player')}>{admin ? 'Entra nel laboratorio' : 'Apri il tuo invito'}</button><a className="text-button" href={admin ? '/' : '/admin'}>{admin ? 'Il calendario' : 'Il laboratorio di Admin'}</a></div> : <form onSubmit={login}><label>Email dell’invito<input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} disabled={pending}/></label><label>La nostra parola segreta<input type="password" autoComplete="current-password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} disabled={pending}/></label><button className="ink-button" type="submit" disabled={pending || !isConfigured}>{pending ? 'Un momento…' : admin ? 'Entra nel laboratorio' : 'Apri il tuo invito'}</button></form>}
      {!isConfigured && <p className="configuration-note">Il tuo invito è quasi pronto. Occorre collegare Supabase seguendo il README del progetto.</p>}{error && <p className="form-error" role="alert">{error}</p>}<p className="invitation-footer">1 — 25 DICEMBRE 2026</p>
    </article><p className="login-bottomnote">Fatto di attese, piccole cose e un po’ di noi.</p></div></ChristmasScene>;
}
