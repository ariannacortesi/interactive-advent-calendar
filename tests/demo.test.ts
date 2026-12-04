import { afterEach, expect, test, vi } from 'vitest';
import { createDemo } from '../src/services/demo';
afterEach(() => vi.useRealTimers());
test('all demo days are available and visitor state is isolated', async () => {
  const first=createDemo(),second=createDemo();
  expect((await first.state()).days.every(d=>d.status==='available')).toBe(true);
  await first.open(2);
  const solved=await first.submit(2,['demo-2-0']);
  expect(solved.reward).toBe(5);
  await first.submit(2,['demo-2-0']);
  expect((await first.state()).budget).toBe(5);
  expect((await second.state()).budget).toBe(0);
  expect((await second.state()).days[1].status).toBe('available');
  expect((await createDemo().state()).budget).toBe(0);
});
test('demo quiz deadlines and stable option order survive reopening', async () => {
  vi.useFakeTimers();
  const api=createDemo(), opened=await api.open(2);
  expect((await api.open(2)).options).toEqual(opened.options);
  vi.advanceTimersByTime(61000);
  expect((await api.submit(2,['demo-2-0'])).status).toBe('expired');
  expect((await api.state()).budget).toBe(0);
});
