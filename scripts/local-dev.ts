/** Separate, loopback-only development environment. Never deploy this server. */
import { createServer as httpServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createDatabase, rpc, ADMIN_ID, PLAYER_ID } from './db-harness';

process.env.LOCAL_PREVIEW = '1';
const port = Number(process.env.LOCAL_PORT || 5173);
const apiPort = Number(process.env.LOCAL_API_PORT || 4318);
const origin = `http://127.0.0.1:${port}`;
await mkdir('.local', { recursive: true });
const db = await createDatabase(process.env.LOCAL_EPHEMERAL === '1' ? undefined : resolve('.local/postgres'));
const sessions = new Map<string, { role: 'admin' | 'player'; expires: number }>();
const api = httpServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  const send = (status: number, value: unknown) => { response.writeHead(status); response.end(JSON.stringify(value)); };
  if (!['127.0.0.1', '::ffff:127.0.0.1', '::1'].includes(request.socket.remoteAddress || '')) return send(403, { error: 'Solo ambiente locale.' });
  if (![new URL(origin).host, `127.0.0.1:${apiPort}`].includes(request.headers.host || '')) return send(403, { error: 'Host non consentito.' });
  if (request.method === 'POST' && (request.headers.origin !== origin || !request.headers['content-type']?.startsWith('application/json'))) return send(403, { error: 'Origine non consentita.' });
  const cookie = request.headers.cookie?.split('; ').find(c => c.startsWith('christmas-local='))?.split('=')[1];
  const session = cookie ? sessions.get(cookie) : undefined;
  const role = session && session.expires > Date.now() ? session.role : null;
  try {
    const path = request.url?.split('?')[0];
    if (path === '/local-api/session' && request.method === 'GET') return send(200, { role });
    if (request.method !== 'POST') return send(404, { error: 'Pagina non trovata.' });
    let raw = ''; for await (const chunk of request) { raw += chunk; if (raw.length > 64000) return send(413, { error: 'Richiesta troppo grande.' }); }
    const body = JSON.parse(raw || '{}');
    if (path === '/local-api/login') {
      if (!['admin','player'].includes(body.role)) return send(400, { error: 'Ruolo non valido.' });
      if (cookie) sessions.delete(cookie);
      const token = randomBytes(32).toString('hex');
      sessions.set(token, { role: body.role, expires: Date.now() + 86400000 });
      response.setHeader('Set-Cookie', `christmas-local=${token}; HttpOnly; SameSite=Strict; Path=/local-api; Max-Age=86400`);
      return send(200, { role: body.role });
    }
    if (path === '/local-api/logout') {
      if (cookie) sessions.delete(cookie);
      response.setHeader('Set-Cookie', 'christmas-local=; HttpOnly; SameSite=Strict; Path=/local-api; Max-Age=0');
      return send(200, { ok: true });
    }
    if (!role) return send(401, { error: 'Apri prima il tuo invito.' });
    if (path?.startsWith('/local-api/rpc/')) {
      const result = await rpc(db, role === 'admin' ? ADMIN_ID : PLAYER_ID, path.slice('/local-api/rpc/'.length), body);
      return send(200, result ?? null);
    }
    return send(404, { error: 'Pagina non trovata.' });
  } catch (error) { return send(400, { error: error instanceof Error ? error.message : 'Richiesta non valida.' }); }
});
await new Promise<void>((resolve, reject) => { api.once('error', reject); api.listen(apiPort, '127.0.0.1', resolve); });
const { createServer } = await import('vite');
const vite = await createServer({ server: { port, host: '127.0.0.1', strictPort: true } });
await vite.listen();
console.log(`\nCalendario locale: ${origin}\nLaboratorio: ${origin}/admin\nDatabase di prova: ${process.env.LOCAL_EPHEMERAL === '1' ? 'in memoria' : '.local/postgres'}\n`);
let stopping = false;
async function stop() { if (stopping) return; stopping = true; await vite.close(); api.close(); await db.close(); process.exitCode = 0; }
process.on('SIGINT', () => void stop()); process.on('SIGTERM', () => void stop());
