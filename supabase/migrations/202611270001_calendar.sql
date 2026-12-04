-- Private two-person Advent calendar. All mutations use one serialized RPC transaction.
-- No client has direct table access, including the administrator: explicit RPCs are audited.
create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null unique check (role in ('player','admin')),
  created_at timestamptz not null default now(),
  preferences jsonb not null default '{}'
);
create table public.calendar_days (
  day integer primary key check (day between 1 and 25),
  unlock_date date not null,
  kind text not null check (kind in ('single','ranking','evening','connection','surprise','christmas')),
  title text not null check (length(title) between 1 and 200),
  body text not null check (length(body) between 1 and 10000),
  time_limit integer check (time_limit between 5 and 600),
  reward integer not null default 0 check (reward in (0,5)),
  visual jsonb not null default '{}',
  published boolean not null default true,
  check ((kind in ('single','ranking') and time_limit is not null and reward = 5)
    or (kind not in ('single','ranking') and time_limit is null and reward = 0))
);
create table public.quiz_options (
  id uuid primary key default gen_random_uuid(),
  day integer not null references public.calendar_days(day) on delete cascade,
  label text not null check (length(label) between 1 and 1000)
);
create table public.quiz_solutions (
  day integer primary key references public.calendar_days(day) on delete cascade,
  solution text[] not null
);
create table public.external_links (
  id uuid primary key default gen_random_uuid(),
  day integer not null references public.calendar_days(day) on delete cascade,
  label text not null check (length(label) between 1 and 200),
  url text not null check (url ~ '^https://[^[:space:]]+$' and length(url) <= 2000),
  position integer not null default 0
);
create table public.game_settings (
  id boolean primary key default true check (id),
  year integer not null default 2026 check (year between 2026 and 2100),
  timezone text not null default 'Europe/Rome',
  standard_reward integer not null default 5 check (standard_reward = 5),
  dialogs jsonb not null default '{}',
  competitive_closed boolean not null default false,
  final_budget integer check(final_budget >= 0),
  check ((competitive_closed and final_budget is not null) or (not competitive_closed and final_budget is null))
);
insert into public.game_settings(id) values(true);
create table public.player_state (
  player_id uuid primary key references public.profiles(id) on delete cascade,
  intro_seen boolean not null default false,
  final_seen boolean not null default false,
  ending_seen boolean not null default false,
  last_activity timestamptz not null default now()
);
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  day integer not null references public.calendar_days(day),
  started_at timestamptz not null,
  deadline timestamptz not null,
  submitted_at timestamptz,
  option_order text[] not null,
  answer text[],
  result text not null default 'in_progress' check (result in ('in_progress','correct','incorrect','expired')),
  reward integer not null default 0 check (reward in (0,5)),
  snapshot jsonb not null,
  unique(player_id,day),
  check (deadline > started_at),
  check ((result='in_progress' and submitted_at is null and reward=0) or (result<>'in_progress' and submitted_at is not null)),
  check (reward=0 or result='correct')
);
create table public.day_progress (
  player_id uuid not null references public.profiles(id) on delete cascade,
  day integer not null references public.calendar_days(day),
  status text not null check (status in ('in_progress','opened','correct','incorrect','expired')),
  opened_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key(player_id,day)
);
create table public.unlock_overrides (
  player_id uuid not null references public.profiles(id) on delete cascade,
  day integer not null references public.calendar_days(day),
  created_at timestamptz not null default now(),
  primary key(player_id,day)
);
create table public.budget_adjustments (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null check (amount between -1000 and 1000),
  reason text not null check (length(reason) between 3 and 1000),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles(id)
);
create table public.admin_audit (
  id bigint generated always as identity primary key,
  actor uuid not null references public.profiles(id),
  action text not null,
  details jsonb not null,
  created_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['profiles','calendar_days','quiz_options','quiz_solutions','external_links','game_settings','player_state','quiz_attempts','day_progress','unlock_overrides','budget_adjustments','admin_audit'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
  end loop;
end $$;
revoke all on sequence public.admin_audit_id_seq from public, anon, authenticated;

create function app_private.require_role(p_role text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := auth.uid(); v_role text;
begin
  select role into v_role from public.profiles where id=v_id;
  if v_id is null or v_role is null or (p_role is not null and v_role<>p_role) then
    raise exception 'Accesso non autorizzato.' using errcode='42501';
  end if;
  return v_id;
end $$;

create function app_private.lock_game() returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Every state-changing RPC takes this lock first. This includes freeze and resets.
  perform id from public.game_settings where id=true for update;
end $$;

create function app_private.touch(p_player uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.player_state(player_id,last_activity) values(p_player,clock_timestamp())
  on conflict(player_id) do update set last_activity=excluded.last_activity;
$$;

create function app_private.is_available(p_player uuid,p_day integer) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select d.published and (
    d.unlock_date <= (clock_timestamp() at time zone s.timezone)::date
    or exists(select 1 from public.unlock_overrides o where o.player_id=p_player and o.day=p_day)
  ) from public.calendar_days d cross join public.game_settings s where d.day=p_day and s.id=true),false);
$$;

create function app_private.budget(p_player uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select case when competitive_closed then final_budget else
    coalesce((select sum(reward) from public.quiz_attempts where player_id=p_player),0)::integer +
    coalesce((select sum(amount) from public.budget_adjustments where player_id=p_player),0)::integer end
  from public.game_settings where id=true;
$$;

create function app_private.expire_attempts(p_player uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.quiz_attempts set result='expired',submitted_at=deadline,reward=0
  where player_id=p_player and result='in_progress' and deadline<=clock_timestamp();
  update public.day_progress p set status=a.result,completed_at=a.submitted_at
  from public.quiz_attempts a where a.player_id=p_player and p.player_id=a.player_id and p.day=a.day
    and a.result<>'in_progress' and p.status='in_progress';
end $$;

create function app_private.day_content(p_day integer) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('day',d.day,'kind',d.kind,'title',d.title,'body',d.body,'timeLimit',d.time_limit,
    'unlockDate',d.unlock_date,'published',d.published,
    'options',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'label',o.label) order by o.id) from public.quiz_options o where o.day=d.day),'[]'::jsonb),
    'solution',coalesce((select to_jsonb(q.solution) from public.quiz_solutions q where q.day=d.day),'[]'::jsonb),
    'links',coalesce((select jsonb_agg(jsonb_build_object('label',l.label,'url',l.url) order by l.position,l.id) from public.external_links l where l.day=d.day),'[]'::jsonb))
  from public.calendar_days d where d.day=p_day;
$$;

create function app_private.letter(p_player uuid,p_day integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.quiz_attempts%rowtype; v_content jsonb; v_status text; v_ordered jsonb;
begin
  select * into a from public.quiz_attempts where player_id=p_player and day=p_day;
  if found then
    v_content := a.snapshot;
    select jsonb_agg(o.value order by ord.n) into v_ordered
    from unnest(a.option_order) with ordinality ord(id,n)
    join jsonb_array_elements(v_content->'options') o(value) on o.value->>'id'=ord.id;
    v_content := (v_content - 'solution' - 'unlockDate' - 'published') || jsonb_build_object(
      'options',v_ordered,'attemptId',a.id,'deadline',a.deadline,'status',a.result,
      'answer',coalesce(to_jsonb(a.answer),'[]'::jsonb),'reward',a.reward);
    if a.result<>'in_progress' then v_content := v_content || jsonb_build_object('solution',a.snapshot->'solution'); end if;
  else
    v_content := app_private.day_content(p_day) - 'solution' - 'unlockDate' - 'published';
    select status into v_status from public.day_progress where player_id=p_player and day=p_day;
    v_content := v_content || jsonb_build_object('status',coalesce(v_status,'opened'),'reward',0);
  end if;
  return v_content || jsonb_build_object('serverNow',clock_timestamp(),'budget',app_private.budget(p_player),
    'competitiveClosed',(select competitive_closed from public.game_settings where id=true));
end $$;

create function public.game_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_role text; s public.game_settings%rowtype; ps public.player_state%rowtype;
begin
  v_id := app_private.require_role();
  perform app_private.lock_game();
  select role into v_role from public.profiles where id=v_id;
  if v_role='player' then
    perform app_private.touch(v_id);
    perform app_private.expire_attempts(v_id);
  end if;
  select * into s from public.game_settings where id=true;
  select * into ps from public.player_state where player_id=v_id;
  return jsonb_build_object('role',v_role,'serverNow',clock_timestamp(),'year',s.year,'timezone',s.timezone,
    'budget',app_private.budget(v_id),'maxBudget',65,'competitiveClosed',s.competitive_closed,
    'introSeen',coalesce(ps.intro_seen,false),'finalSeen',coalesce(ps.final_seen,false),'endingSeen',coalesce(ps.ending_seen,false),
    'quizCompleted',(select count(*) from public.quiz_attempts where player_id=v_id and result<>'in_progress'),
    'quizTotal',13,'dialogs',s.dialogs,
    'finalEligible',s.competitive_closed or ((select count(*) from public.quiz_attempts where player_id=v_id and result<>'in_progress')=13
      and (clock_timestamp() at time zone s.timezone)::date >= make_date(s.year,12,19)),
    'days',(select jsonb_agg(jsonb_build_object('day',d.day,
      'status',case when p.status is not null then p.status when app_private.is_available(v_id,d.day) then 'available' else 'locked' end,
      'kind',case when p.status is not null or app_private.is_available(v_id,d.day) then d.kind else null end) order by d.day)
      from public.calendar_days d left join public.day_progress p on p.day=d.day and p.player_id=v_id));
end $$;

create function public.open_day(p_day integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; d public.calendar_days%rowtype; a public.quiz_attempts%rowtype;
  v_snapshot jsonb; v_order text[]; v_solution text[]; v_started timestamptz;
begin
  v_id:=app_private.require_role('player');
  perform app_private.lock_game();
  perform app_private.touch(v_id);
  perform app_private.expire_attempts(v_id);
  select * into d from public.calendar_days where day=p_day;
  if not found then raise exception 'Pacchetto inesistente.' using errcode='22023'; end if;
  -- A previously opened package remains readable after an administrator reschedules it.
  if not app_private.is_available(v_id,p_day) and not exists(select 1 from public.day_progress where player_id=v_id and day=p_day) then
    raise exception 'Questo pacchetto non è ancora disponibile.' using errcode='42501';
  end if;
  if d.kind in ('single','ranking') then
    select * into a from public.quiz_attempts where player_id=v_id and day=p_day;
    if not found then
      v_snapshot:=app_private.day_content(p_day);
      select array_agg(id::text order by random()) into v_order from public.quiz_options where day=p_day;
      select solution into v_solution from public.quiz_solutions where day=p_day;
      if cardinality(v_order)<>4 or v_solution is null then raise exception 'Quiz non configurato.'; end if;
      if d.kind='ranking' and v_order=v_solution then v_order:=v_order[2:4]||v_order[1:1]; end if;
      -- Only now is the attempt started, immediately before returning the question.
      v_started:=clock_timestamp();
      insert into public.quiz_attempts(player_id,day,started_at,deadline,option_order,snapshot)
      values(v_id,p_day,v_started,v_started+make_interval(secs=>d.time_limit),v_order,v_snapshot);
      insert into public.day_progress(player_id,day,status,opened_at) values(v_id,p_day,'in_progress',v_started);
    end if;
  else
    insert into public.day_progress(player_id,day,status,opened_at,completed_at)
    values(v_id,p_day,'opened',clock_timestamp(),clock_timestamp()) on conflict do nothing;
  end if;
  return app_private.letter(v_id,p_day);
end $$;

create function public.submit_answer(p_day integer,p_answer text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; a public.quiz_attempts%rowtype; v_solution text[]; v_result text; v_now timestamptz; v_reward integer;
begin
  v_id:=app_private.require_role('player');
  perform app_private.lock_game();
  perform app_private.touch(v_id);
  perform app_private.expire_attempts(v_id);
  select * into a from public.quiz_attempts where player_id=v_id and day=p_day for update;
  if not found then raise exception 'Apri prima il pacchetto.' using errcode='22023'; end if;
  if a.result<>'in_progress' then return app_private.letter(v_id,p_day); end if;
  v_now:=clock_timestamp();
  if a.deadline<=v_now then
    v_result:='expired'; v_reward:=0;
  else
    if p_answer is null or array_ndims(p_answer)<>1 or
      cardinality(p_answer)<>(case when a.snapshot->>'kind'='ranking' then 4 else 1 end) or
      (select count(distinct x) from unnest(p_answer) x)<>cardinality(p_answer) or
      not (p_answer <@ a.option_order) then
      raise exception 'Risposta non valida.' using errcode='22023';
    end if;
    select array_agg(value order by n) into v_solution from jsonb_array_elements_text(a.snapshot->'solution') with ordinality t(value,n);
    v_result:=case when p_answer=v_solution then 'correct' else 'incorrect' end;
    v_reward:=case when v_result='correct' and not (select competitive_closed from public.game_settings where id=true) then 5 else 0 end;
  end if;
  update public.quiz_attempts set answer=case when v_result='expired' then null else p_answer end,
    result=v_result,reward=v_reward,submitted_at=case when v_result='expired' then deadline else v_now end
  where id=a.id;
  update public.day_progress set status=v_result,completed_at=v_now where player_id=v_id and day=p_day;
  return app_private.letter(v_id,p_day);
end $$;

create function public.mark_seen(p_key text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  v_id:=app_private.require_role('player'); perform app_private.lock_game(); perform app_private.touch(v_id);
  if p_key='intro' then update public.player_state set intro_seen=true where player_id=v_id;
  elsif p_key='final' then
    if not (select competitive_closed from public.game_settings where id=true) and
      ((select count(*) from public.quiz_attempts where player_id=v_id and result<>'in_progress')<>13 or
      (clock_timestamp() at time zone (select timezone from public.game_settings where id=true))::date <
        make_date((select year from public.game_settings where id=true),12,19)) then
      raise exception 'La fase competitiva non è ancora conclusa.' using errcode='22023';
    end if;
    update public.player_state set final_seen=true where player_id=v_id;
  elsif p_key='ending' then
    if not exists(select 1 from public.day_progress where player_id=v_id and day=25 and status='opened') then
      raise exception 'Apri prima il pacchetto di Natale.' using errcode='22023'; end if;
    update public.player_state set ending_seen=true where player_id=v_id;
  else raise exception 'Stato non valido.' using errcode='22023'; end if;
end $$;

create function public.admin_dashboard() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; v_player uuid; s public.game_settings%rowtype; v_days jsonb;
begin
  v_admin:=app_private.require_role('admin'); perform app_private.lock_game();
  select id into v_player from public.profiles where role='player';
  perform app_private.expire_attempts(v_player);
  select * into s from public.game_settings where id=true;
  select jsonb_agg(app_private.day_content(d.day)||jsonb_build_object('progress',jsonb_build_object(
    'status',coalesce(p.status,case when app_private.is_available(v_player,d.day) then 'available' else 'locked' end),
    'available',app_private.is_available(v_player,d.day),'answer',coalesce(to_jsonb(a.answer),'[]'::jsonb),
    'solution',coalesce(a.snapshot->'solution',app_private.day_content(d.day)->'solution'),
    'options',coalesce(a.snapshot->'options',app_private.day_content(d.day)->'options'),
    'startedAt',a.started_at,'submittedAt',a.submitted_at,'deadline',a.deadline,
    'secondsUsed',case when a.submitted_at is null then null else round(extract(epoch from (a.submitted_at-a.started_at))) end,
    'reward',coalesce(a.reward,0))) order by d.day) into v_days
  from public.calendar_days d left join public.day_progress p on p.day=d.day and p.player_id=v_player
    left join public.quiz_attempts a on a.day=d.day and a.player_id=v_player;
  return jsonb_build_object('serverNow',clock_timestamp(),
    'settings',jsonb_build_object('year',s.year,'timezone',s.timezone,'competitiveClosed',s.competitive_closed,'finalBudget',s.final_budget,'dialogs',s.dialogs),
    'stats',jsonb_build_object('budget',app_private.budget(v_player),'maxBudget',65,
      'quizCompleted',(select count(*) from public.quiz_attempts where player_id=v_player and result<>'in_progress'),
      'correct',(select count(*) from public.quiz_attempts where player_id=v_player and result='correct'),
      'incorrect',(select count(*) from public.quiz_attempts where player_id=v_player and result='incorrect'),
      'expired',(select count(*) from public.quiz_attempts where player_id=v_player and result='expired'),
      'available',(select count(*) from public.calendar_days d where d.kind in ('single','ranking') and app_private.is_available(v_player,d.day)
        and not exists(select 1 from public.quiz_attempts a where a.player_id=v_player and a.day=d.day and a.result<>'in_progress')),
      'opened',(select count(*) from public.day_progress where player_id=v_player),
      'lastActivity',(select last_activity from public.player_state where player_id=v_player)),
    'days',v_days,'audit',coalesce((select jsonb_agg(jsonb_build_object('id',id,'createdAt',created_at,'action',action,'details',details) order by id desc)
      from public.admin_audit),'[]'::jsonb));
end $$;

create function public.admin_save_day(p_day jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; v_day integer; v_kind text; v_option jsonb; v_link jsonb; v_ids text[]; v_solution text[]; v_before jsonb; v_n integer:=0;
begin
  v_admin:=app_private.require_role('admin'); perform app_private.lock_game();
  v_day:=(p_day->>'day')::integer;
  select kind into v_kind from public.calendar_days where day=v_day;
  if not found or p_day->>'kind' is distinct from v_kind then raise exception 'Non modificare la tipologia del giorno.' using errcode='22023'; end if;
  v_before:=app_private.day_content(v_day);
  if v_kind in ('single','ranking') then
    if jsonb_typeof(p_day->'options')<>'array' or jsonb_array_length(p_day->'options')<>4 then raise exception 'Servono quattro opzioni.' using errcode='22023'; end if;
    select array_agg(value->>'id') into v_ids from jsonb_array_elements(p_day->'options');
    if cardinality(v_ids)<>4 or (select count(distinct x) from unnest(v_ids) x)<>4 then raise exception 'ID opzioni non validi.' using errcode='22023'; end if;
    select array_agg(value order by n) into v_solution from jsonb_array_elements_text(p_day->'solution') with ordinality t(value,n);
    if cardinality(v_solution) is distinct from (case when v_kind='ranking' then 4 else 1 end) or
      (select count(distinct x) from unnest(v_solution) x)<>cardinality(v_solution) or not (v_solution <@ v_ids) then
      raise exception 'Soluzione non valida.' using errcode='22023'; end if;
  end if;
  update public.calendar_days set title=p_day->>'title',body=p_day->>'body',unlock_date=(p_day->>'unlockDate')::date,
    time_limit=case when v_kind in ('single','ranking') then (p_day->>'timeLimit')::integer else null end,
    published=coalesce((p_day->>'published')::boolean,true) where day=v_day;
  if v_kind in ('single','ranking') then
    delete from public.quiz_options where day=v_day;
    for v_option in select value from jsonb_array_elements(p_day->'options') loop
      insert into public.quiz_options(id,day,label) values((v_option->>'id')::uuid,v_day,v_option->>'label');
    end loop;
    update public.quiz_solutions set solution=v_solution where day=v_day;
  end if;
  if jsonb_typeof(coalesce(p_day->'links','[]'::jsonb))<>'array' or jsonb_array_length(coalesce(p_day->'links','[]'::jsonb))>10 then raise exception 'Collegamenti non validi.'; end if;
  delete from public.external_links where day=v_day;
  for v_link in select value from jsonb_array_elements(coalesce(p_day->'links','[]'::jsonb)) loop
    insert into public.external_links(day,label,url,position) values(v_day,v_link->>'label',v_link->>'url',v_n); v_n:=v_n+1;
  end loop;
  insert into public.admin_audit(actor,action,details) values(v_admin,'save_day',jsonb_build_object('day',v_day,'before',v_before,'after',app_private.day_content(v_day)));
  return app_private.day_content(v_day);
end $$;

create function public.admin_action(p_action text,p_payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; v_player uuid; v_day integer; v_before jsonb; v_amount integer; v_reason text; v_year integer; v_timezone text;
begin
  v_admin:=app_private.require_role('admin'); perform app_private.lock_game();
  select id into v_player from public.profiles where role='player';
  v_reason:=trim(coalesce(p_payload->>'reason',''));
  if p_action in ('reset_quiz','reset_all','freeze') and coalesce((p_payload->>'confirm')::boolean,false)<>true then
    raise exception 'Conferma esplicita richiesta.' using errcode='22023'; end if;
  if p_action<>'settings' and length(v_reason)<3 then raise exception 'Indica il motivo dell’operazione.' using errcode='22023'; end if;
  v_before:=jsonb_build_object('budget',app_private.budget(v_player));
  if p_action='settings' then
    v_year:=coalesce((p_payload->>'year')::integer,(select year from public.game_settings where id=true));
    v_timezone:=coalesce(p_payload->>'timezone',(select timezone from public.game_settings where id=true));
    if not exists(select 1 from pg_catalog.pg_timezone_names where name=v_timezone) then raise exception 'Fuso orario non valido.'; end if;
    if p_payload ? 'dialogs' and (jsonb_typeof(p_payload->'dialogs')<>'object' or length((p_payload->'dialogs')::text)>30000 or
      exists(select 1 from jsonb_each(p_payload->'dialogs') where jsonb_typeof(value)<>'string')) then raise exception 'Dialoghi non validi.'; end if;
    v_before:=(select to_jsonb(s) from public.game_settings s where id=true);
    update public.game_settings set year=v_year,timezone=v_timezone,dialogs=coalesce(p_payload->'dialogs',dialogs) where id=true;
    if v_year<>(v_before->>'year')::integer then
      update public.calendar_days set unlock_date=make_date(v_year,extract(month from unlock_date)::integer,extract(day from unlock_date)::integer);
    end if;
  elsif p_action='reset_quiz' then
    v_day:=(p_payload->>'day')::integer;
    if not exists(select 1 from public.calendar_days where day=v_day and kind in ('single','ranking')) then raise exception 'Quiz inesistente.'; end if;
    if app_private.budget(v_player)-coalesce((select reward from public.quiz_attempts where player_id=v_player and day=v_day),0)<0 then
      raise exception 'Il reset renderebbe il budget negativo. Registra prima una rettifica compensativa.' using errcode='22023'; end if;
    v_before:=v_before||jsonb_build_object('attempt',(select to_jsonb(a) from public.quiz_attempts a where player_id=v_player and day=v_day));
    -- A reset removes the original reward, also after freezing, and records the subtraction.
    update public.game_settings set final_budget=final_budget-coalesce((select reward from public.quiz_attempts where player_id=v_player and day=v_day),0) where id=true and competitive_closed;
    delete from public.quiz_attempts where player_id=v_player and day=v_day;
    delete from public.day_progress where player_id=v_player and day=v_day;
    update public.player_state set final_seen=false where player_id=v_player;
  elsif p_action='reset_all' then
    v_before:=v_before||jsonb_build_object('attempts',coalesce((select jsonb_agg(to_jsonb(a)) from public.quiz_attempts a where player_id=v_player),'[]'::jsonb));
    delete from public.quiz_attempts where player_id=v_player;
    delete from public.day_progress where player_id=v_player;
    delete from public.budget_adjustments where player_id=v_player;
    delete from public.unlock_overrides where player_id=v_player;
    delete from public.player_state where player_id=v_player;
    update public.game_settings set competitive_closed=false,final_budget=null where id=true;
  elsif p_action='unlock' then
    v_day:=(p_payload->>'day')::integer;
    insert into public.unlock_overrides(player_id,day) values(v_player,v_day) on conflict do nothing;
  elsif p_action='adjust_budget' then
    v_amount:=(p_payload->>'amount')::integer;
    if v_amount is null or v_amount=0 or app_private.budget(v_player)+v_amount<0 then raise exception 'Rettifica non valida.'; end if;
    insert into public.budget_adjustments(player_id,amount,reason,created_by) values(v_player,v_amount,v_reason,v_admin);
    update public.game_settings set final_budget=final_budget+v_amount where id=true and competitive_closed;
  elsif p_action='freeze' then
    update public.game_settings set final_budget=app_private.budget(v_player),competitive_closed=true where id=true and not competitive_closed;
  else raise exception 'Operazione non valida.' using errcode='22023'; end if;
  insert into public.admin_audit(actor,action,details) values(v_admin,p_action,jsonb_build_object('request',p_payload,'before',v_before,'budgetAfter',app_private.budget(v_player)));
  return jsonb_build_object('ok',true,'budget',app_private.budget(v_player));
end $$;

-- PostgreSQL grants EXECUTE to PUBLIC by default. Revoke every helper and RPC first.
revoke all on all functions in schema app_private from public, anon, authenticated;
revoke all on function public.game_state(), public.open_day(integer), public.submit_answer(integer,text[]), public.mark_seen(text), public.admin_dashboard(), public.admin_save_day(jsonb), public.admin_action(text,jsonb) from public, anon, authenticated;
grant execute on function public.game_state(), public.open_day(integer), public.submit_answer(integer,text[]), public.mark_seen(text), public.admin_dashboard(), public.admin_save_day(jsonb), public.admin_action(text,jsonb) to authenticated;
