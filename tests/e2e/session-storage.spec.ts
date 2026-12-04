import { expect, test } from '@playwright/test';

test('session survives reload, token refresh replaces it, logout removes it', async ({ page }) => {
  await page.goto('/');
  const first = await page.evaluate(async () => {
    const path = '/src/services/token-storage.ts';
    const { tokenStorage } = await import(/* @vite-ignore */ path);
    await tokenStorage.setItem('test-session', 'first-token');
    return tokenStorage.getItem('test-session');
  });
  expect(first).toBe('first-token');
  await page.reload();
  const results = await page.evaluate(async () => {
    const path = '/src/services/token-storage.ts';
    const { tokenStorage } = await import(/* @vite-ignore */ path);
    const restored = await tokenStorage.getItem('test-session');
    await tokenStorage.setItem('test-session', 'refreshed-token');
    const refreshed = await tokenStorage.getItem('test-session');
    await tokenStorage.removeItem('test-session');
    return { restored, refreshed, removed: await tokenStorage.getItem('test-session') };
  });
  expect(results).toEqual({ restored: 'first-token', refreshed: 'refreshed-token', removed: null });
});
