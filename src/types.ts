export type DayKind = 'single' | 'ranking' | 'evening' | 'connection' | 'surprise' | 'christmas';
export type DayStatus = 'locked' | 'available' | 'in_progress' | 'opened' | 'correct' | 'incorrect' | 'expired';
export type ElfExpression = 'neutral' | 'happy' | 'sad' | 'mischievous' | 'surprised' | 'proud' | 'waving';
export interface DaySummary { day: number; status: DayStatus; kind?: DayKind }
export interface QuizOption { id: string; label: string }
export interface ExternalLink { label: string; url: string }
export interface GameState {
  role: 'player' | 'admin'; serverNow: string; year: number; timezone: string; budget: number; maxBudget: number;
  competitiveClosed: boolean; introSeen: boolean; finalSeen: boolean; endingSeen: boolean; finalEligible?: boolean; quizCompleted: number; quizTotal: number;
  days: DaySummary[]; dialogs: Record<string, string>;
}
export interface LetterData {
  day: number; kind: DayKind; title: string; body: string; timeLimit: number | null; links: ExternalLink[]; options: QuizOption[];
  attemptId?: string; deadline?: string; serverNow: string; status: DayStatus; answer?: string[]; solution?: string[];
  reward: number; budget: number; competitiveClosed: boolean;
}
export interface GameAPI {
  state(): Promise<GameState>; open(day: number): Promise<LetterData>; submit(day: number, answer: string[]): Promise<LetterData>; seen(key: 'intro' | 'final' | 'ending'): Promise<void>;
}
declare global { const __LOCAL_PREVIEW__: boolean; const __PUBLIC_DEMO__: boolean; }
