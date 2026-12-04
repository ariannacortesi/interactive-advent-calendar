import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { GameAPI, GameState, LetterData } from '../types';

import { tokenStorage } from './token-storage';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const isConfigured = __LOCAL_PREVIEW__ || Boolean(url && key && !url.includes('your-project'));
let client: SupabaseClient | undefined;
if (!__PUBLIC_DEMO__ && !__LOCAL_PREVIEW__ && isConfigured) client = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storage: tokenStorage },
});

async function localRequest(path: string, body?: unknown) {
  const res = await fetch(`/local-api/${path}`, { method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || 'La connessione si è persa tra i fiocchi. Riprova.');
  return result;
}

export async function rpc<T>(name: string, args = {}): Promise<T> {
  if (__LOCAL_PREVIEW__) return localRequest(`rpc/${name}`, args);
  if (!client) throw new Error('Il calendario attende la configurazione di Supabase.');
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError || !sessionData.session?.access_token) {
    throw Object.assign(new Error('La sessione è scaduta. Accedi nuovamente.'), { code: 'NOSESSION' });
  }
  // Every game RPC requires the user's JWT, never the public application key.
  const { data, error } = await client.rpc(name, args)
    .setHeader('Authorization', `Bearer ${sessionData.session.access_token}`);
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data as T;
}

export const authenticationService = {
  async current(): Promise<'player' | 'admin' | null> {
    if (!isConfigured) return null;
    if (__LOCAL_PREVIEW__) return (await localRequest('session')).role;
    const { data } = await client!.auth.getSession();
    if (!data.session) return null;
    return (await rpc<GameState>('game_state')).role;
  },
  async login(email: string, password: string): Promise<'player' | 'admin'> {
    if (!client) throw new Error('Configura le variabili Supabase per aprire il calendario.');
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.code === 'invalid_credentials') throw new Error('La chiave della sorpresa non è quella giusta. Controlla email e password.');
      if (error.code === 'email_not_confirmed') throw new Error('L’email dell’invito deve ancora essere confermata.');
      throw new Error('Non riesco a completare l’accesso. Controlla la connessione e riprova.');
    }
    try { return (await rpc<GameState>('game_state')).role; }
    catch (cause) {
      await client.auth.signOut().catch(() => {});
      const code = cause && typeof cause === 'object' && 'code' in cause ? String(cause.code) : '';
      const reference = /^[A-Z0-9]{4,12}$/.test(code) ? ` (codice ${code})` : '';
      throw new Error(`L’accesso è riuscito, ma non riesco a caricare il calendario${reference}. Comunica questo messaggio ad Admin.`);
    }
  },
  async localLogin(role: 'player' | 'admin') {
    if (!__LOCAL_PREVIEW__) throw new Error('Anteprima locale non disponibile.');
    return localRequest('login', { role });
  },
  async logout() {
    if (__LOCAL_PREVIEW__) await localRequest('logout', {});
    else if (client) { const { error } = await client.auth.signOut(); if (error) throw new Error('Non riesco a chiudere la sessione. Riprova quando torna la connessione.'); }
  },
};

export const gameService: GameAPI = {
  state: () => rpc<GameState>('game_state'),
  open: (day) => rpc<LetterData>('open_day', { p_day: day }),
  submit: (day, answer) => rpc<LetterData>('submit_answer', { p_day: day, p_answer: answer }),
  seen: (key) => rpc<void>('mark_seen', { p_key: key }),
};
export const quizService = { open: gameService.open, submit: gameService.submit };
export const adminService = {
  dashboard: () => rpc<any>('admin_dashboard'),
  saveDay: (day: unknown) => rpc<any>('admin_save_day', { p_day: day }),
  action: (action: string, payload: unknown) => rpc<any>('admin_action', { p_action: action, p_payload: payload }),
};
