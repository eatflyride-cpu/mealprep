create schema auth;
create role anon;
create role authenticated;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
create publication supabase_realtime;
\i supabase/migrations/20261217000100_mealprep_households.sql
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
set role authenticated;
do $$
declare g uuid; t text; v jsonb;begin
 perform set_config('app.uid','00000000-0000-0000-0000-000000000001',true);
 g:=(public.mp_household('create','{"title":"Test","nick":"A"}')->>'id')::uuid;
 t:=public.mp_household('invite',jsonb_build_object('group',g))->>'code';
 perform set_config('app.uid','00000000-0000-0000-0000-000000000002',true);
 assert not public.mp_house_member(g);
 begin perform public.mp_household('read',jsonb_build_object('group',g));raise exception 'leak';exception when others then if sqlerrm<>'Kein Zugriff' then raise;end if;end;
 perform public.mp_household('join',jsonb_build_object('nick','B','code',t));
 assert public.mp_house_member(g);
 perform public.mp_household('write',jsonb_build_object('group',g,'changes','[{"kind":"shopping","body":{"name":"Reis","qty":1}}]'::jsonb));
 v:=public.mp_household('read',jsonb_build_object('group',g));
 assert jsonb_array_length(v->'items')=1;
 perform public.mp_household('leave',jsonb_build_object('group',g));
 assert not public.mp_house_member(g);
end $$;