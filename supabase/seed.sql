-- FICTIONAL DEMO CONTENT. Quiz solutions still belong on the server, not in the browser bundle.
-- Seed is intentionally one-time: it refuses to overwrite existing content or progress.
begin;
do $$ begin
  if exists(select 1 from public.calendar_days) then raise exception 'Contenuti già presenti: il seed non sovrascrive il calendario.'; end if;
end $$;

create function app_private.seed_day(n integer,k text,t text,b text,seconds integer default null,labels text[] default null,correct integer[] default null)
returns void language plpgsql set search_path = '' as $$
declare ids text[]:='{}'; opt uuid; i integer; answers text[]:='{}';
begin
  insert into public.calendar_days(day,unlock_date,kind,title,body,time_limit,reward)
  values(n,make_date(2026,12,n),k,t,b,seconds,case when k in ('single','ranking') then 5 else 0 end);
  if labels is not null then
    foreach b in array labels loop
      opt:=gen_random_uuid(); ids:=array_append(ids,opt::text);
      insert into public.quiz_options(id,day,label) values(opt,n,b);
    end loop;
    foreach i in array correct loop answers:=array_append(answers,ids[i]); end loop;
    insert into public.quiz_solutions(day,solution) values(n,answers);
  end if;
end $$;
select app_private.seed_day(1,'evening','Giorno 1','Una serata creativa: prepara biscotti a forma di stella e decorali con fantasia.');
select app_private.seed_day(2,'single','Giorno 2','Quale stagione segue l’autunno?',60,array['Inverno','Primavera','Estate','Autunno'],array[1]);
select app_private.seed_day(3,'single','Giorno 3','Quale colore associamo al cielo sereno?',60,array['Rosso','Verde','Blu','Giallo'],array[3]);
select app_private.seed_day(4,'connection','Giorno 4','Attività dimostrativa del giorno 4: dedica un momento a una piccola pausa invernale.');
select app_private.seed_day(5,'single','Giorno 5','Quanto fa 5 + 1?',60,array['6','7','8','9'],array[1]);
select app_private.seed_day(6,'single','Giorno 6','Quanto fa 6 + 1?',60,array['7','8','9','10'],array[1]);
select app_private.seed_day(7,'evening','Giorno 7','Attività dimostrativa del giorno 7: dedica un momento a una piccola pausa invernale.');
select app_private.seed_day(8,'single','Giorno 8','Quanto fa 8 + 1?',60,array['9','10','11','12'],array[1]);
select app_private.seed_day(9,'single','Giorno 9','Quanto fa 9 + 1?',60,array['10','11','12','13'],array[1]);
select app_private.seed_day(10,'connection','Giorno 10','Attività dimostrativa del giorno 10: dedica un momento a una piccola pausa invernale.');
select app_private.seed_day(11,'ranking','Giorno 11','Ordina questi numeri dal più piccolo al più grande.',45,array['Uno','Due','Tre','Quattro'],array[1,2,3,4]);
select app_private.seed_day(12,'single','Giorno 12','Quanto fa 12 + 1?',60,array['13','14','15','16'],array[1]);
select app_private.seed_day(13,'single','Giorno 13','Quanto fa 13 + 1?',60,array['14','15','16','17'],array[1]);
select app_private.seed_day(14,'evening','Giorno 14','Attività dimostrativa del giorno 14: dedica un momento a una piccola pausa invernale.');
select app_private.seed_day(15,'single','Giorno 15','Quanto fa 15 + 1?',60,array['16','17','18','19'],array[1]);
select app_private.seed_day(16,'ranking','Giorno 16','Ordina questi numeri dal più piccolo al più grande.',45,array['Uno','Due','Tre','Quattro'],array[1,2,3,4]);
select app_private.seed_day(17,'connection','Giorno 17','Attività dimostrativa del giorno 17: dedica un momento a una piccola pausa invernale.');
select app_private.seed_day(18,'single','Giorno 18','Quanto fa 18 + 1?',60,array['19','20','21','22'],array[1]);
select app_private.seed_day(19,'single','Giorno 19','Quanto fa 19 + 1?',60,array['20','21','22','23'],array[1]);
select app_private.seed_day(20,'surprise','Giorno 20','Attività dimostrativa del giorno 20: dedica un momento a una piccola pausa invernale.');
select app_private.seed_day(21,'surprise','Giorno 21','Attività dimostrativa del giorno 21: dedica un momento a una piccola pausa invernale.');
select app_private.seed_day(22,'surprise','Giorno 22','Attività dimostrativa del giorno 22: dedica un momento a una piccola pausa invernale.');
select app_private.seed_day(23,'surprise','Giorno 23','Attività dimostrativa del giorno 23: dedica un momento a una piccola pausa invernale.');
select app_private.seed_day(24,'surprise','Giorno 24','Attività dimostrativa del giorno 24: dedica un momento a una piccola pausa invernale.');
select app_private.seed_day(25,'christmas','Giorno 25','Attività dimostrativa del giorno 25: dedica un momento a una piccola pausa invernale.');
insert into public.external_links(day,label,url,position) values (4,'Collegamento dimostrativo','https://example.org/',0);
update public.game_settings set dialogs='{"intro":"Benvenuto nel calendario dimostrativo! Ogni quiz corretto aggiunge 5 euro al budget virtuale. Apri un pacchetto al giorno e scopri le attività.","locked":"Questo pacchetto si aprirà nei prossimi giorni.","correct":"Risposta corretta!","incorrect":"Non era la risposta corretta. Continua con il prossimo pacchetto!","expired":"Il tempo è terminato.","final":"Calendario completato! Budget virtuale: [BUDGET] €.","backlog":"Ci sono ancora pacchetti da completare.","ending":"Buone feste! Grazie per aver provato il calendario."}'::jsonb where id=true;
drop function app_private.seed_day(integer,text,text,text,integer,text[],integer[]);
commit;
