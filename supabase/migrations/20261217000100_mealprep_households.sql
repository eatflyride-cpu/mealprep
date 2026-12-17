-- Mealprep 3.2.1. All writes are serialized per household, with per-item revisions.
create schema if not exists mp_house;
revoke all on schema mp_house from public, anon, authenticated;
create table if not exists mp_house.groups (
 id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 60),
 owner_id uuid not null references auth.users(id) on delete restrict,
 rev bigint not null default 0
);
create table if not exists mp_house.members (
 gid uuid references mp_house.groups on delete cascade,
 uid uuid references auth.users on delete cascade, nickname text not null check(length(nickname) between 1 and 50),
 primary key(gid,uid)
);
create index if not exists mp_members_user on mp_house.members(uid);
create table if not exists mp_house.invites (
 gid uuid primary key references mp_house.groups on delete cascade,
 digest bytea unique not null, expires timestamptz not null
);
create table if not exists mp_house.items (
 gid uuid references mp_house.groups on delete cascade, id uuid default gen_random_uuid(),
 kind text not null check(kind in ('recipe','plan','shopping','stock')),
 body jsonb not null, rev bigint not null default 1, created timestamptz default now(),
 primary key(gid,id)
);
-- Only revision signals leave via Realtime. No list, member or invitation data in the stream.
create table if not exists public.mp_house_signal (
 gid uuid primary key references mp_house.groups on delete cascade, rev bigint not null
);
alter table public.mp_house_signal enable row level security;
revoke all on public.mp_house_signal from public,anon,authenticated;
grant select on public.mp_house_signal to authenticated;
create or replace function public.mp_house_member(g uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from mp_house.members where gid=g and uid=auth.uid())
$$;
revoke all on function public.mp_house_member(uuid) from public,anon;
grant execute on function public.mp_house_member(uuid) to authenticated;
drop policy if exists mp_watch on public.mp_house_signal;
create policy mp_watch on public.mp_house_signal for select to authenticated using(public.mp_house_member(gid));
do $$ begin
 if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables)
 and not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='mp_house_signal') then
   alter publication supabase_realtime add table public.mp_house_signal;
 end if;
end $$;
create or replace function public.mp_household(op text, args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 me uuid := auth.uid();
 g uuid := (args->>'group')::uuid;
 target uuid := (args->>'id')::uuid;
 nick text := btrim(args->>'nick');
 label_text text := btrim(args->>'title');
 owner_uid uuid;
 token text;
 ver bigint;
 item jsonb;
 b jsonb;
 k text;
 cnt integer;
 result jsonb := '{}';
begin
 if me is null then raise exception 'Anmeldung erforderlich'; end if;
 if op='list' then
   return coalesce((select jsonb_agg(jsonb_build_object('id',h.id,'name',h.title,'admin',h.owner_id=me) order by h.title)
    from mp_house.groups h join mp_house.members m on h.id=m.gid where m.uid=me),'[]');
 end if;
 if op='create' then
   insert into mp_house.groups(title,owner_id) values(label_text,me) returning id into g;
   insert into mp_house.members values(g,me,nick);
 elsif op='join' then
   select gid into g from mp_house.invites where digest=sha256(convert_to(lower(btrim(args->>'code')),'UTF8')) and expires>now();
   if g is null then raise exception 'Code ungültig oder abgelaufen'; end if;
 end if;
 select owner_id,rev into owner_uid,ver from mp_house.groups where id=g for update;
 if not found then raise exception 'Kein Zugriff';end if;
 if op='join' then
   delete from mp_house.invites where gid=g and digest=sha256(convert_to(lower(btrim(args->>'code')),'UTF8')) and expires>now();
   if not found then raise exception 'Code bereits verwendet';end if;
   if public.mp_house_member(g) then raise exception 'Bereits Mitglied';end if;
   insert into mp_house.members values(g,me,nick);
 elsif op<>'create' and not public.mp_house_member(g) then raise exception 'Kein Zugriff';
 end if;
 if op='read' then
   if ver=(args->>'rev')::bigint then return jsonb_build_object('same',true);end if;
   return jsonb_build_object('id',g,'name',(select title from mp_house.groups where id=g),
    'rev',ver,'admin',me=owner_uid,
    'inviteUntil',case when me=owner_uid then (select expires from mp_house.invites where gid=g and expires>now()) end,
    'members',(select jsonb_agg(jsonb_build_object('name',nickname,'id',uid,'admin',uid=owner_uid,'self',uid=me) order by nickname) from mp_house.members where gid=g),
    'items',coalesce((select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'body',body,'rev',rev) order by created,id) from mp_house.items where gid=g),'[]'));
 elsif op in ('invite','revoke','rename','transfer','remove','delete') then
   if me<>owner_uid then raise exception 'Nur für Administratoren';end if;
   if op='invite' then
     token:=replace(gen_random_uuid()::text,'-','');
     insert into mp_house.invites values(g,sha256(convert_to(token,'UTF8')),now()+interval '24 hours')
       on conflict(gid) do update set digest=excluded.digest,expires=excluded.expires;
     result:=jsonb_build_object('code',token);
   elsif op='revoke' then delete from mp_house.invites where gid=g;
   elsif op='rename' then update mp_house.groups set title=label_text where id=g;
   elsif op='delete' then
     if ver is distinct from (args->>'rev')::bigint then raise exception 'Stand geändert. Bitte neu laden';end if;
     delete from mp_house.groups where id=g;return '{}';
   else
     if target=me or not exists(select from mp_house.members where gid=g and uid=target) then raise exception 'Mitglied prüfen';end if;
     if op='transfer' then update mp_house.groups set owner_id=target where id=g;
     else delete from mp_house.members where gid=g and uid=target;end if;
     delete from mp_house.invites where gid=g;
   end if;
 elsif op='leave' then
   if me=owner_uid then raise exception 'Bitte zuerst die Leitung übertragen';end if;
   delete from mp_house.members where gid=g and uid=me;
 elsif op='nick' then
   update mp_house.members set nickname=nick where gid=g and uid=me;
 elsif op='write' then
   if jsonb_typeof(args->'changes') is distinct from 'array' or jsonb_array_length(args->'changes') not between 1 and 500 then raise exception 'Ungültige Änderung';end if;
   if args?'base' and ver is distinct from (args->>'base')::bigint then raise exception 'Stand geändert. Bitte neu laden';end if;
   for item in select value from jsonb_array_elements(args->'changes') loop
     b:=item->'body'; k:=item->>'kind';target:=(item->>'id')::uuid;
     if item->>'drop'='true' then
       delete from mp_house.items where gid=g and id=target and kind=k and rev=(item->>'rev')::bigint;
     else
       if jsonb_typeof(b) is distinct from 'object' or octet_length(b::text)>100000 or coalesce(length(btrim(b->>'name')),0) not between 1 and 200 then raise exception 'Eintrag prüfen';end if;
       if k='plan' and not exists(select from mp_house.items where gid=g and kind='recipe' and id=(b->>'recipe')::uuid) then raise exception 'Rezept fehlt';end if;
       if k='recipe' and (jsonb_typeof(b->'ingredients') is distinct from 'array' or jsonb_typeof(b->'steps') is distinct from 'array') then raise exception 'Zutaten und Schritte prüfen';end if;
       if k in ('stock','shopping','plan') and (jsonb_typeof(b->'qty') is distinct from 'number' or (b->>'qty')::numeric not between 0.000001 and 10000000) then raise exception 'Menge prüfen';end if;
       if target is null then
         insert into mp_house.items(gid,kind,body) values(g,k,b);
       else
         update mp_house.items set body=b,rev=rev+1 where gid=g and id=target and kind=k and rev=(item->>'rev')::bigint;
       end if;
     end if;
     get diagnostics cnt=row_count;
     if cnt<>1 then raise exception 'Stand geändert. Bitte neu laden';end if;
   end loop;
   if exists(select from mp_house.items p where p.gid=g and p.kind='plan' and not exists(select from mp_house.items r where r.gid=g and r.kind='recipe' and r.id::text=p.body->>'recipe')) then raise exception 'Rezept zuerst aus dem Plan entfernen';end if;
 elsif op not in ('create','join') or op is null then raise exception 'Aktion unbekannt';
 end if;
 update mp_house.groups set rev=rev+1 where id=g returning rev into ver;
 insert into public.mp_house_signal values(g,ver) on conflict(gid) do update set rev=excluded.rev;
 return result||jsonb_build_object('id',g);
end $$;
revoke all on function public.mp_household(text,jsonb) from public,anon;
grant execute on function public.mp_household(text,jsonb) to authenticated;
notify pgrst,'reload schema';
