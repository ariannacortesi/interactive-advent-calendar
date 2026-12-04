import type { DayStatus, GameAPI, GameState, LetterData } from '../types';
import { defaultDialogs } from '../config';

// Used with admin-authorized data or explicitly fictional demo data. Never persisted.
export function createPreview(data: any) {
  let date = 25;
  let budget = 0;
  let frozen = false;
  let timeOverride: number | null = null;
  const flags = new Set<string>();
  const letters = new Map<number, LetterData>();
  let forced: 'correct' | 'incorrect' | 'expired' | null = null;
  const now = () => new Date().toISOString();
  const snapshot = (): GameState => ({ role: 'admin', serverNow: now(), year: data.settings.year, timezone: data.settings.timezone, budget, maxBudget: 65, competitiveClosed: frozen, introSeen: flags.has('intro'), finalSeen: flags.has('final'), endingSeen: flags.has('ending'), quizCompleted: [...letters.values()].filter(x => ['correct', 'incorrect', 'expired'].includes(x.status)).length, quizTotal: 13, dialogs: { ...defaultDialogs, ...data.settings.dialogs }, days: data.days.map((d: any) => ({ day: d.day, kind: d.day <= date ? d.kind : undefined, status: (letters.get(d.day)?.status || (d.day <= date ? 'available' : 'locked')) as DayStatus })) });
  const api: GameAPI = {
    state: async () => { const s = snapshot(); return { ...s, finalEligible: frozen || (date >= 19 && s.quizCompleted === 13) }; },
    open: async (day) => {
      if (day > date) throw new Error('Questo pacchetto non è ancora disponibile.');
      const d = data.days.find((x: any) => x.day === day);
      let item = letters.get(day);
      if (!item) {
        const quiz = ['single', 'ranking'].includes(d.kind);
        const options = [...d.options].sort(() => Math.random() - 0.5);
        if (d.kind === 'ranking' && options.every((o: any, i: number) => o.id === d.solution[i])) options.push(options.shift());
        item = { day, kind: d.kind, title: d.title, body: d.body, timeLimit: timeOverride || d.timeLimit, links: d.links, options, status: quiz ? 'in_progress' : 'opened', serverNow: now(), deadline: quiz ? new Date(Date.now() + (timeOverride || d.timeLimit) * 1000).toISOString() : undefined, attemptId: quiz ? crypto.randomUUID() : undefined, reward: 0, budget, competitiveClosed: frozen };
        letters.set(day, item);
      }
      if (item.status === 'in_progress' && Date.parse(item.deadline!) <= Date.now()) {
        item.status = 'expired'; item.solution = d.solution;
      }
      return structuredClone({ ...item, serverNow: now(), budget });
    },
    submit: async (day, answer) => {
      const item = letters.get(day)!;
      if (item.status !== 'in_progress') return api.open(day);
      const d = data.days.find((x: any) => x.day === day);
      const correct = JSON.stringify(answer) === JSON.stringify(d.solution);
      item.status = forced || (Date.parse(item.deadline!) <= Date.now() ? 'expired' : correct ? 'correct' : 'incorrect');
      forced = null;
      item.answer = answer; item.solution = d.solution;
      item.reward = item.status === 'correct' && !frozen ? 5 : 0;
      budget += item.reward;
      return api.open(day);
    },
    seen: async key => { flags.add(key); },
  };
  return { api, setDate: (n: number) => { date = n; }, setTimeLimit: (n: number | null) => { timeOverride = n; }, force: (outcome: typeof forced) => { forced = outcome; }, freeze: () => { frozen = true; }, reset: () => { letters.clear(); flags.clear(); budget = 0; frozen = false; }, setBudget: (n: number) => { budget = Math.max(0, Math.min(65, n)); }, expire: () => { for (const l of letters.values()) if (l.status === 'in_progress') l.deadline = new Date(0).toISOString(); } };
}
export type Preview = ReturnType<typeof createPreview>;
