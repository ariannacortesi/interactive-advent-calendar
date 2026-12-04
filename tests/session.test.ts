import { beforeEach, expect, test, vi } from 'vitest';

const auth = vi.hoisted(() => ({ getSession: vi.fn(), rpc: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth, rpc: auth.rpc }) }));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubGlobal('__LOCAL_PREVIEW__', false);
  vi.stubGlobal('__PUBLIC_DEMO__', false);
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'sb_publishable_example');
});

test('a missing session never sends a game request anonymously', async () => {
  auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
  const { rpc } = await import('../src/services/api');
  await expect(rpc('game_state')).rejects.toMatchObject({ code: 'NOSESSION' });
  expect(auth.rpc).not.toHaveBeenCalled();
});

test('game requests carry the current user token, including after refresh', async () => {
  auth.getSession.mockResolvedValueOnce({ data: { session: { access_token: 'first-user-token' } }, error: null })
    .mockResolvedValueOnce({ data: { session: { access_token: 'refreshed-user-token' } }, error: null });
  const setHeader = vi.fn().mockResolvedValue({ data: { role: 'player' }, error: null });
  auth.rpc.mockReturnValue({ setHeader });
  const { rpc } = await import('../src/services/api');
  await rpc('game_state');
  await rpc('game_state');
  expect(setHeader.mock.calls).toEqual([
    ['Authorization', 'Bearer first-user-token'],
    ['Authorization', 'Bearer refreshed-user-token'],
  ]);
});
