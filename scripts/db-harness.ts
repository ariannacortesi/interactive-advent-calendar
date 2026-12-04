/** Local-only PostgreSQL harness. This module is never imported by the browser build. */
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

export const PLAYER_ID = '91b08ac2-eaab-4af8-9c6e-b7adb3892026';
export const ADMIN_ID = 'fc29aa9e-0920-4311-9d6c-193ea6462026';
export const OUTSIDER_ID = 'dd1f93aa-4620-4c57-a903-ae0bd7de2026';
const migrationUrl = new URL('../supabase/migrations/202611270001_calendar.sql', import.meta.url);
const seedUrl = new URL('../supabase/seed.sql', import.meta.url);

export async function createDatabase(dataDir?: string): Promise<PGlite> {
  const db = new PGlite(dataDir);
  await db.waitReady;
  const existing = await db.query<{ exists: boolean }>("select to_regclass('public.calendar_days') is not null as exists");
  if (existing.rows[0].exists) return db;
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
  `);
  await db.exec(await readFile(migrationUrl, 'utf8'));
  await db.exec(await readFile(seedUrl, 'utf8'));
  await db.query('insert into auth.users(id) values ($1),($2),($3)', [PLAYER_ID, ADMIN_ID, OUTSIDER_ID]);
  await db.query("insert into public.profiles(id,role) values ($1,'player'),($2,'admin')", [PLAYER_ID, ADMIN_ID]);
  return db;
}

const endpoints: Record<string, { keys: string[]; casts: string[] }> = {
  game_state: { keys: [], casts: [] },
  open_day: { keys: ['p_day'], casts: ['integer'] },
  submit_answer: { keys: ['p_day', 'p_answer'], casts: ['integer', 'text[]'] },
  mark_seen: { keys: ['p_key'], casts: ['text'] },
  admin_dashboard: { keys: [], casts: [] },
  admin_save_day: { keys: ['p_day'], casts: ['jsonb'] },
  admin_action: { keys: ['p_action', 'p_payload'], casts: ['text', 'jsonb'] },
};

/** Execute the same role-restricted RPC a Supabase-authenticated request executes.
 * PGlite serializes transactions internally; identity is SET LOCAL, never connection-global.
 */
export async function rpc<T = unknown>(db: PGlite, userId: string | null, name: string, args: Record<string, unknown> = {}): Promise<T> {
  const endpoint = endpoints[name];
  if (!endpoint || Object.keys(args).some(key => !endpoint.keys.includes(key))) throw new Error('RPC o parametri non validi.');
  return db.transaction(async tx => {
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [userId ?? '']);
    await tx.exec(`set local role ${userId ? 'authenticated' : 'anon'}`);
    const parameters = endpoint.keys.map((_, i) => `$${i + 1}::${endpoint.casts[i]}`).join(',');
    const values = endpoint.keys.map((key, i) => endpoint.casts[i] === 'jsonb' ? JSON.stringify(args[key] ?? {}) : args[key]);
    const result = await tx.query<{ result: T }>(`select public.${name}(${parameters}) as result`, values);
    return result.rows[0].result;
  });
}

/** Test-only SQL as a restricted role, useful for proving table/solution access is denied. */
export async function asRole(db: PGlite, userId: string | null, sql: string) {
  return db.transaction(async tx => {
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [userId ?? '']);
    await tx.exec(`set local role ${userId ? 'authenticated' : 'anon'}`);
    return tx.query(sql);
  });
}
