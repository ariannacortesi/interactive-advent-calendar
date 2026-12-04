import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { ADMIN_ID, OUTSIDER_ID, PLAYER_ID, asRole, createDatabase, rpc } from '../scripts/db-harness';

type Option = {id:string;label:string};
type Letter = {day:number;kind:string;status:string;options:Option[];solution?:string[];answer?:string[];deadline:string;attemptId:string;budget:number;reward:number;body:string};
type State = {role:string;budget:number;quizCompleted:number;introSeen:boolean;finalSeen:boolean;endingSeen:boolean;days:{day:number;status:string;kind:string|null}[]};
type AdminDay = {day:number;kind:string;title:string;body:string;unlockDate:string;published:boolean;timeLimit:number|null;options:Option[];solution:string[];links:{label:string;url:string}[];progress:{options:Option[];solution:string[];status:string;reward:number}};
type Dashboard = {days:AdminDay[];audit:unknown[];stats:{budget:number;correct:number;quizCompleted:number};settings:{competitiveClosed:boolean;dialogs:Record<string,string>}};
let db: PGlite;
const player = <T=State>(name:string,args:Record<string,unknown>={}) => rpc<T>(db,PLAYER_ID,name,args);
const admin = <T=Dashboard>(name='admin_dashboard',args:Record<string,unknown>={}) => rpc<T>(db,ADMIN_ID,name,args);
const action = (name:string,payload:Record<string,unknown>={}) => admin('admin_action',{p_action:name,p_payload:{reason:'Test automatico',...payload}});
const open = (day:number) => player<Letter>('open_day',{p_day:day});
const submit = (day:number,answer:string[]) => player<Letter>('submit_answer',{p_day:day,p_answer:answer});
async function solution(day:number) { const dash=await admin();return dash.days.find(d=>d.day===day)!.solution; }
async function unlockAll() { await db.exec("update public.calendar_days set unlock_date='2020-12-01'"); }

beforeAll(async()=>{db=await createDatabase();},30000);
afterAll(async()=>{await db?.close();});
beforeEach(async()=>{
  await action('reset_all',{confirm:true});
  await db.exec("update public.calendar_days set unlock_date=make_date(2099,12,day),published=true; update public.game_settings set year=2026,timezone='Europe/Rome';");
});

describe('real PostgreSQL authorization and private content',()=>{
  it('contains exactly 25 days, 11 single quizzes, 2 rankings and 65 euros',async()=>{
    const {days}=await admin();
    expect(days).toHaveLength(25);
    expect(days.filter(d=>d.kind==='single')).toHaveLength(11);
    expect(days.filter(d=>d.kind==='ranking')).toHaveLength(2);
    const r=await db.query<{total:number}>('select sum(reward)::integer total from public.calendar_days');
    expect(r.rows[0].total).toBe(65);
  });
  it('rejects anonymous and authenticated non-allowlisted identities',async()=>{
    await expect(rpc(db,null,'game_state')).rejects.toThrow();
    await expect(rpc(db,OUTSIDER_ID,'game_state')).rejects.toThrow(/autorizzato/);
    expect((await player('game_state')).role).toBe('player');
    expect((await rpc<State>(db,ADMIN_ID,'game_state')).role).toBe('admin');
  });
  it('denies every administrative endpoint to the player and gameplay to admin',async()=>{
    await expect(player('admin_dashboard')).rejects.toThrow(/autorizzato/);
    await expect(player('admin_save_day',{p_day:{day:2}})).rejects.toThrow(/autorizzato/);
    await expect(player('admin_action',{p_action:'freeze',p_payload:{confirm:true}})).rejects.toThrow(/autorizzato/);
    await expect(rpc(db,ADMIN_ID,'open_day',{p_day:1})).rejects.toThrow(/autorizzato/);
  });
  it('denies direct reads/writes, solution snapshots, role escalation and private helpers',async()=>{
    for(const table of ['calendar_days','quiz_options','quiz_solutions','quiz_attempts','game_settings','profiles','external_links','player_state','day_progress','admin_audit','budget_adjustments','unlock_overrides']){
      await expect(asRole(db,PLAYER_ID,`select * from public.${table}`)).rejects.toThrow(/permission denied/);
    }
    await expect(asRole(db,PLAYER_ID,"update public.profiles set role='admin'")).rejects.toThrow(/permission denied/);
    await expect(asRole(db,PLAYER_ID,'select app_private.day_content(2)')).rejects.toThrow(/permission denied/);
    const r=await db.query<{n:number}>("select count(*)::integer n from pg_tables where schemaname='public' and not rowsecurity");
    expect(r.rows[0].n).toBe(0);
  });
  it('does not send future content, options, solutions or links in game_state',async()=>{
    const state=await player('game_state');
    expect(state.days.every(d=>d.status==='locked'&&d.kind===null)).toBe(true);
    const serialized=JSON.stringify(state);
    expect(serialized).not.toMatch(/Inverno|DEMO_PRIVATE_ANSWER|DEMO_LOCATION|example|quiz_solutions/);
    await expect(open(2)).rejects.toThrow(/non è ancora disponibile/);
    await expect(open(26)).rejects.toThrow(/inesistente/);
  });
  it('allows missed days independently and external links only after unlock',async()=>{
    await action('unlock',{day:4});
    const day=await open(4);
    expect(day.status).toBe('opened');
    expect(day).toHaveProperty('links');
    expect(await open(4)).toMatchObject({day:4,status:'opened'});
    await expect(open(1)).rejects.toThrow(/disponibile/);
  });
});

describe('server attempts, deadlines and rewards',()=>{
  it('persists introduction and ending flags, with server eligibility checks',async()=>{
    expect((await player('game_state')).introSeen).toBe(false);
    await player('mark_seen',{p_key:'intro'});
    expect((await player('game_state')).introSeen).toBe(true);
    await expect(player('mark_seen',{p_key:'ending'})).rejects.toThrow();
    await expect(player('mark_seen',{p_key:'final'})).rejects.toThrow();
    await action('unlock',{day:25});await open(25);await player('mark_seen',{p_key:'ending'});
    expect((await player('game_state')).endingSeen).toBe(true);
  });
  it('creates one attempt, stable option order and deadline across refresh',async()=>{
    await unlockAll();
    const first=await open(2);const second=await open(2);
    expect(first.options).toEqual(second.options);
    expect(first.deadline).toBe(second.deadline);expect(first.attemptId).toBe(second.attemptId);
    expect(first.solution).toBeUndefined();expect(first.status).toBe('in_progress');
    expect((await player('game_state')).days.find(d=>d.day===2)?.status).toBe('in_progress');
  });
  it('has ranking initial orders different from solutions and requires full exact sequence',async()=>{
    await unlockAll();
    for(const day of [11,16]){
      const q=await open(day),correct=await solution(day);
      expect(q.options.map(o=>o.id)).not.toEqual(correct);
      await expect(submit(day,[correct[0],correct[0],correct[2],correct[3]])).rejects.toThrow(/non valida/);
      const wrong=await submit(day,[correct[1],correct[0],correct[2],correct[3]]);
      expect(wrong.status).toBe('incorrect');expect(wrong.reward).toBe(0);expect(wrong.solution).toEqual(correct);
    }
  });
  it('rejects fabricated option IDs, malformed cardinality and unsolicited reward fields',async()=>{
    await unlockAll();await open(2);
    await expect(submit(2,['bad-id'])).rejects.toThrow(/non valida/);
    await expect(submit(2,[])).rejects.toThrow(/non valida/);
    await expect(rpc(db,PLAYER_ID,'submit_answer',{p_day:2,p_answer:await solution(2),isCorrect:true})).rejects.toThrow(/parametri/);
    expect((await player('game_state')).budget).toBe(0);
  });
  it('awards exactly 5 once and returns immutable recorded results on duplicate submission',async()=>{
    await unlockAll();await open(2);const correct=await solution(2);
    const result=await submit(2,correct);expect(result).toMatchObject({status:'correct',reward:5,budget:5});
    const again=await submit(2,['invalid-even-after-completion']);
    expect(again.status).toBe('correct');expect(again.answer).toEqual(correct);expect(again.budget).toBe(5);
    expect((await open(2)).status).toBe('correct');
  });
  it('handles simultaneous duplicate requests atomically',async()=>{
    await unlockAll();
    const opens=await Promise.all(Array.from({length:6},()=>open(2)));
    expect(new Set(opens.map(x=>x.attemptId)).size).toBe(1);
    const correct=await solution(2);
    const answers=await Promise.all(Array.from({length:8},()=>submit(2,correct)));
    expect(answers.every(x=>x.budget===5&&x.status==='correct')).toBe(true);
    const r=await db.query<{n:number}>('select count(*)::integer n from public.quiz_attempts');expect(r.rows[0].n).toBe(1);
  });
  it('expires at the authoritative deadline, reveals solution and never pays late answers',async()=>{
    await unlockAll();await open(2);
    await db.exec("update public.quiz_attempts set started_at=clock_timestamp()-interval '61 seconds',deadline=clock_timestamp()-interval '1 second' where day=2");
    const expired=await submit(2,await solution(2));
    expect(expired).toMatchObject({status:'expired',reward:0,budget:0});expect(expired.solution).toHaveLength(1);
    expect((await open(2)).status).toBe('expired');
  });
  it('marks a closed-browser attempt expired when state is fetched',async()=>{
    await unlockAll();await open(3);
    await db.exec("update public.quiz_attempts set started_at=clock_timestamp()-interval '61 seconds',deadline=clock_timestamp()-interval '1 second' where day=3");
    expect((await player('game_state')).days.find(d=>d.day===3)?.status).toBe('expired');
  });
  it('opens every letter and validates all 13 answers to exactly 65 euros',async()=>{
    await unlockAll();const {days}=await admin();
    for(const day of days){
      const letter=await open(day.day);expect(letter.body).toBe(day.body);
      if(['single','ranking'].includes(day.kind)) expect((await submit(day.day,day.solution)).status).toBe('correct');
      else expect(letter).toMatchObject({status:'opened',reward:0});
    }
    const state=await player('game_state');expect(state.budget).toBe(65);expect(state.quizCompleted).toBe(13);
    expect((await admin()).stats.correct).toBe(13);
  });
});

describe('administration, snapshots and frozen competition',()=>{
  it('snapshots options, question, answer and timer so edits never change an existing attempt',async()=>{
    await unlockAll();const q=await open(2);const {days}=await admin();const day=days.find(x=>x.day===2)!;
    const original={...day,options:day.options.map(x=>({...x})),solution:[...day.solution]};
    day.body='Domanda modificata';day.options=day.options.map(o=>({...o,label:`Nuovo ${o.label}`}));
    day.solution=[day.options.find(o=>o.id!==original.solution[0])!.id];day.timeLimit=300;
    await admin('admin_save_day',{p_day:day});
    const restored=await open(2);expect(restored.body).toBe(q.body);expect(restored.options).toEqual(q.options);expect(restored.deadline).toBe(q.deadline);
    expect((await submit(2,original.solution)).status).toBe('correct');
    const historic=(await admin()).days.find(x=>x.day===2)!.progress;
    expect(historic.options).toEqual(original.options);expect(historic.solution).toEqual(original.solution);
    await admin('admin_save_day',{p_day:original});
  });
  it('requires explicit destructive confirmation and records audit, reset subtracts reward',async()=>{
    await unlockAll();await open(2);await submit(2,await solution(2));
    await expect(action('reset_quiz',{day:2})).rejects.toThrow(/Conferma/);
    await action('reset_quiz',{day:2,confirm:true});expect((await player('game_state')).budget).toBe(0);
    expect((await open(2)).status).toBe('in_progress');expect((await admin()).audit.length).toBeGreaterThan(0);
  });
  it('freezes current total; in-flight and later attempts cannot increase it',async()=>{
    await unlockAll();await open(2);await submit(2,await solution(2));await open(3);
    await action('freeze',{confirm:true});
    expect((await submit(3,await solution(3)))).toMatchObject({status:'correct',reward:0,budget:5});
    await open(5);expect((await submit(5,await solution(5)))).toMatchObject({reward:0,budget:5});
    await player('mark_seen',{p_key:'final'});expect((await player('game_state')).finalSeen).toBe(true);
    await action('reset_quiz',{day:2,confirm:true});expect((await player('game_state')).budget).toBe(0);
  });
  it('records manual adjustments, rejects negative total and retains frozen edits',async()=>{
    await action('adjust_budget',{amount:7});expect((await player('game_state')).budget).toBe(7);
    await expect(action('adjust_budget',{amount:-8})).rejects.toThrow(/non valida/);
    await action('freeze',{confirm:true});await action('adjust_budget',{amount:3});expect((await player('game_state')).budget).toBe(10);
  });
  it('does not make a budget negative when resetting an already adjusted reward',async()=>{
    await unlockAll();await open(2);await submit(2,await solution(2));await action('adjust_budget',{amount:-5});
    await expect(action('reset_quiz',{day:2,confirm:true})).rejects.toThrow(/negativo/);
    expect((await player('game_state')).budget).toBe(0);expect((await open(2)).status).toBe('correct');
    await action('adjust_budget',{amount:5});await action('reset_quiz',{day:2,confirm:true});expect((await player('game_state')).budget).toBe(0);
  });
  it('validates timezone, link protocols, categories and solutions server-side',async()=>{
    await expect(action('settings',{timezone:'Mars/Olympus'})).rejects.toThrow(/Fuso/);
    const day=(await admin()).days.find(x=>x.day===4)!;
    await expect(admin('admin_save_day',{p_day:{...day,links:[{label:'Unsafe',url:'javascript:alert(1)'}]}})).rejects.toThrow();
    await expect(admin('admin_save_day',{p_day:{...day,kind:'single'}})).rejects.toThrow(/tipologia/);
    const quiz=(await admin()).days.find(x=>x.day===2)!;
    await expect(admin('admin_save_day',{p_day:{...quiz,solution:['bad-id']}})).rejects.toThrow(/Soluzione/);
    expect((await admin()).days.find(x=>x.day===4)?.links[0].url).toBe('https://example.org/');
  });
  it('keeps previously opened letters accessible after moving the unlock date',async()=>{
    await unlockAll();await open(1);
    const day=(await admin()).days.find(d=>d.day===1)!;day.unlockDate='2099-12-01';await admin('admin_save_day',{p_day:day});
    expect((await open(1)).status).toBe('opened');
  });
});
