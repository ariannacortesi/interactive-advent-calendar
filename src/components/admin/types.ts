export interface AdminOption { id: string; label: string }
export interface AdminLink { label: string; url: string }
export interface AdminProgress {
  status: string;
  answer: string[] | null;
  solution: string[] | null;
  options?: AdminOption[];
  startedAt: string | null;
  submittedAt: string | null;
  deadline: string | null;
  reward: number;
  secondsUsed: number | null;
  available: boolean;
}
export interface AdminDay {
  day: number;
  kind: 'single' | 'ranking' | 'evening' | 'connection' | 'surprise' | 'christmas';
  title: string;
  body: string;
  timeLimit: number | null;
  unlockDate: string;
  published: boolean;
  options: AdminOption[];
  solution: string[];
  links: AdminLink[];
  progress?: AdminProgress;
}
export interface AdminData {
  settings: {
    year: number;
    timezone: string;
    competitiveClosed: boolean;
    finalBudget: number | null;
    dialogs: Record<string, string>;
  };
  stats: {
    budget: number;
    maxBudget: number;
    quizCompleted: number;
    correct: number;
    incorrect: number;
    expired: number;
    available: number;
    opened: number;
    lastActivity: string | null;
  };
  days: AdminDay[];
  audit: Array<{ id: string | number; createdAt: string; action: string; details: Record<string, unknown> }>;
}
export const kindNames: Record<AdminDay['kind'], string> = {
  single: 'Quiz', ranking: 'Ordinamento', evening: 'Serata insieme',
  connection: 'Conosciamoci meglio', surprise: 'Sorpresa', christmas: 'Natale',
};
export const statusNames: Record<string, string> = {
  locked: 'Da sbloccare', available: 'Da aprire', in_progress: 'Quiz in corso',
  opened: 'Lettera letta', correct: 'Risposta corretta', incorrect: 'Risposta errata', expired: 'Tempo scaduto',
};
export const euro = (value: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 }).format(value);
export const dateTime = (value: string | null | undefined, timezone = 'Europe/Rome') => value
  ? new Intl.DateTimeFormat('it-IT', { dateStyle: 'short', timeStyle: 'short', timeZone: timezone }).format(new Date(value)) : '—';
