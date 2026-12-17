create table mp_food.prices(k text primary key, pack jsonb not null);
create table mp_food.proposals(id uuid primary key default gen_random_uuid(), author uuid references auth.users on delete cascade, body jsonb not null);
create table mp_food.events(id bigint generated always as identity primary key, at timestamptz default now(), actor uuid default auth.uid(), action text, label text);
alter table mp_food.prices enable row level security;
alter table mp_food.proposals enable row level security;
alter table mp_food.events enable row level security;
revoke all on mp_food.prices,mp_food.proposals,mp_food.events from public,anon,authenticated;
create function mp_food.log_food() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into mp_food.events(action,label) select 'Zutat',name from mp_food.ingredients where id=new.ingredient_id;
 return new;
end $$;
create trigger log_food after insert or update on mp_food.food_meta for each row execute function mp_food.log_food();
create function public.mp43_catalog() returns jsonb language sql stable security definer set search_path='' as $$
 select public.mp41_catalog()||jsonb_build_object('prices',coalesce((select jsonb_object_agg(k,pack) from mp_food.prices),'{}'::jsonb))
$$;
create function public.mp43_manage(op text,arg jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); k text:=arg->>'key'; body jsonb:=arg->'body'; dest text:=arg->>'target'; src bigint; tgt bigint; usr uuid; label text; oldpack jsonb; names text[];
begin
 if me is null then raise insufficient_privilege;end if;
 if op='suggest' then
   perform pg_advisory_xact_lock(hashtext(me::text));
   if length(body::text)>100000 or coalesce(length(body->>'name'),0) not between 1 and 200 or (select count(*) from mp_food.proposals where author=me)>=10 then raise exception 'Vorschlag prüfen (max. 10 offen)';end if;
   insert into mp_food.proposals(author,body) values(me,body);
   return 'true';
 end if;
 if op<>'list' then lock table mp_food.admins in share row exclusive mode;end if;
 if not exists(select from mp_food.admins where user_id=me) then raise insufficient_privilege;end if;
 if op='list' then return jsonb_build_object(
   'roles',(select jsonb_agg(user_id) from mp_food.admins),
   'pending',(select jsonb_agg(jsonb_build_object('id',id,'body',p.body)) from mp_food.proposals p),
   'log',(select jsonb_agg(x) from (select at,actor,action,e.label from mp_food.events e order by id desc limit 100)x),
   'versions',(select jsonb_object_agg(key,encode(fingerprint,'hex')) from mp_food.recipes where scope='catalog'));
 end if;
 label:=k;
 if op='grant' or op='revoke' then
   usr:=k::uuid;
   if usr=me then raise exception 'Eigene Rolle bleibt erhalten';end if;
   if op='grant' then insert into mp_food.admins values(usr);else delete from mp_food.admins where user_id=usr;end if;
 elsif op='price' then
   if (k ~ '^[^|]{1,200}[|][^|]{1,40}$' and jsonb_typeof(body->'qty')='number' and jsonb_typeof(body->'eur')='number' and (body->>'qty')::numeric between 0.000001 and 10000000 and (body->>'eur')::numeric between 0 and 1000000) is not true then raise exception 'Preis prüfen';end if;
   select pack into oldpack from mp_food.prices where prices.k=arg->>'key';
   if oldpack->>'date' is distinct from arg->>'expected' then raise exception 'Preis geändert. Bitte neu laden.';end if;
   insert into mp_food.prices values(k,jsonb_build_object('qty',body->'qty','eur',body->'eur','date',clock_timestamp()))
   on conflict on constraint prices_pkey do update set pack=excluded.pack;
 elsif op='publish' or op='archive' then
   if k is null or k!~'^[a-zA-Z0-9_-]{1,100}$' or (select encode(fingerprint,'hex') from mp_food.recipes where scope='catalog' and key=k) is distinct from arg->>'expected' then raise exception 'Rezept geändert. Bitte neu laden.';end if;
   if op='publish' then
     if (body->>'id'=k and length(body->>'name') between 1 and 200 and jsonb_array_length(body->'ingredients')>0 and jsonb_array_length(body->'steps')>0 and length(body::text)<200000) is not true then raise exception 'Rezept prüfen';end if;
     perform mp_food.put('catalog',k,body-array['note','photo','rating']);
     update mp_food.ingredients i set scope='label:'||i.id where scope='catalog' and not exists(select from mp_food.nutrition n where n.ingredient_id=i.id);
     label:=body->>'name';
     if arg->>'proposal' is not null then delete from mp_food.proposals where id=(arg->>'proposal')::uuid;if not found then raise exception 'Bereits geprüft';end if;end if;
   else
     if (select count(*) from mp_food.recipes where scope='catalog')<=1 then raise exception 'Letztes Rezept';end if;
     update mp_food.recipes set scope='archive:'||gen_random_uuid() where scope='catalog' and key=k returning name into label;
   end if;
 elsif op='reject' then
   delete from mp_food.proposals where id=k::uuid returning proposals.body->>'name' into label;
 elsif op='merge' then
   lock table mp_food.food_meta in share row exclusive mode;
   select i.id into src from mp_food.ingredients i join mp_food.nutrition n on n.ingredient_id=i.id where i.scope='catalog' and i.name||'|'||i.basis=k;
   select i.id into tgt from mp_food.ingredients i join mp_food.nutrition n on n.ingredient_id=i.id where i.scope='catalog' and i.name||'|'||i.basis=dest;
   if src is null or tgt is null or src=tgt or split_part(k,'|',2)<>split_part(dest,'|',2) then raise exception 'Zutaten prüfen';end if;
   select array_agg(distinct a) into names from (select split_part(k,'|',1) a union all select unnest(aliases) from mp_food.food_meta where ingredient_id in(src,tgt)) z;
   if cardinality(names)>20 then raise exception 'Zu viele Aliasnamen';end if;
   update mp_food.ingredients set scope='archive:'||src where id=src;
   insert into mp_food.food_meta values(tgt,names,'{}',1) on conflict(ingredient_id) do update set aliases=excluded.aliases,rev=mp_food.food_meta.rev+1;
   insert into mp_food.prices select dest,p.pack from mp_food.prices p where p.k=arg->>'key' on conflict do nothing;
   delete from mp_food.prices p where p.k=arg->>'key';
   label:=k||' → '||dest;
 else raise exception 'Aktion prüfen';end if;
 insert into mp_food.events(action,label) values(op,label);
 return public.mp43_catalog();
end $$;
revoke all on function public.mp43_manage(text,jsonb),public.mp43_catalog() from public,anon;
grant execute on function public.mp43_manage(text,jsonb),public.mp43_catalog() to authenticated;
notify pgrst,'reload schema';