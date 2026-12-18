create schema auth;
create role anon;
create role authenticated;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('app.uid',true)::uuid$$;
create publication supabase_realtime;
\i supabase/migrations/20261217000100_mealprep_households.sql
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
create table public.mealprep_data(user_id uuid,category text,item_id text,data jsonb,revision bigint default 1,updated_at timestamptz default now(),deleted_at timestamptz,primary key(user_id,category,item_id));
insert into public.mealprep_data(user_id,category,item_id,data) values('00000000-0000-0000-0000-000000000001','settings','snapshot-v3','{"recipes":[{"id":"r","name":"Test","portions":1,"ingredients":[{"qty":5,"unit":"g","name":"Skyr"}],"steps":["Mix"]}]}');
\i supabase/migrations/20261217103917_mealprep_food_v4.sql
\i supabase/migrations/20261217104816_mealprep_ingredients_v41.sql
\i supabase/migrations/20261217110342_mealprep_pricing_admin_v43.sql
\i tests/upgrade.sql
insert into mp_food.admins values('00000000-0000-0000-0000-000000000001');
set role authenticated;
do $$
declare g uuid; t text; v jsonb;begin
 perform set_config('app.uid','00000000-0000-0000-0000-000000000001',true);
 assert jsonb_array_length(public.mp43_catalog()->'foods')=136;
 assert public.mp43_catalog()#>>'{prices,skyr|g,eur}'='1.29';
 v:=public.mp41_edit('{"name":"test","values":[100,10,5,4],"basis":"g","weights":{"stk":50},"aliases":["demo"]}',-1);
 assert v->>'admin'='true' and v->'meta'->'test|g'->>'rev'='1';
 v:=public.mp43_manage('price','{"key":"test|g","body":{"qty":500,"eur":3}}');
 assert v->'prices'->'test|g'->>'eur'='3';
 v:=public.mp43_manage('list','{}');
 assert jsonb_array_length(v->'roles')=1;
 v:=public.mp43_manage('publish','{"key":"xyz","body":{"id":"xyz","name":"X","portions":2,"steps":["kochen"],"ingredients":[{"name":"Test","unit":"g","qty":200}]}}');
 assert jsonb_array_length(v->'recipes')=39;
 v:=public.mp43_manage('list','{}');
 perform public.mp43_manage('archive',jsonb_build_object('key','xyz','expected',v->'versions'->>'xyz'));
 perform public.mp41_edit('{"name":"second","values":[100,10,5,4],"basis":"g","weights":{},"aliases":[]}',-1);
 perform public.mp43_manage('merge','{"key":"test|g","target":"second|g"}');
 perform public.mp43_manage('grant','{"key":"00000000-0000-0000-0000-000000000002"}');
 perform public.mp43_manage('revoke','{"key":"00000000-0000-0000-0000-000000000002"}');
 v:=public.mp4_read();
 assert v->'data'->'recipes'->0->>'name'='Test';
 assert jsonb_array_length(public.mp4_catalog()->'recipes')=38;
 assert public.mp4_save(1,(v->>'updated_at')::timestamptz,'{}','["r"]','{}') is not null;
 assert public.mp4_save(9,(v->>'updated_at')::timestamptz,'{}','["r"]','{}') is null;
 g:=(public.mp_household('create','{"title":"Test","nick":"A"}')->>'id')::uuid;
 t:=public.mp_household('invite',jsonb_build_object('group',g))->>'code';
 perform set_config('app.uid','00000000-0000-0000-0000-000000000002',true);
 perform public.mp43_manage('suggest','{"body":{"name":"Vorschlag"}}');
 begin perform public.mp43_manage('publish','{}');raise exception 'leak';exception when insufficient_privilege then null;end;
 begin perform public.mp41_edit('{}',0);raise exception 'leak';exception when insufficient_privilege then null;end;
 assert public.mp4_read() is null;assert not public.mp_house_member(g);
 begin perform public.mp_household('read',jsonb_build_object('group',g));raise exception 'leak';exception when others then if sqlerrm<>'Kein Zugriff' then raise;end if;end;
 perform public.mp_household('join',jsonb_build_object('nick','B','code',t));
 assert public.mp_house_member(g);
 perform public.mp_household('write',jsonb_build_object('group',g,'changes','[{"kind":"shopping","body":{"name":"Reis","qty":1}}]'::jsonb));
 v:=public.mp_household('read',jsonb_build_object('group',g));
 assert jsonb_array_length(v->'items')=1;
 perform set_config('app.uid','00000000-0000-0000-0000-000000000001',true);
 perform public.mp_household('permission',jsonb_build_object('group',g,'id','00000000-0000-0000-0000-000000000002','level','read','rev',v->'rev'));
 v:=public.mp_household('read',jsonb_build_object('group',g));
 perform public.mp_household('budget',jsonb_build_object('group',g,'amount',50,'rev',v->'rev'));
 v:=public.mp_household('read',jsonb_build_object('group',g));
 perform public.mp_household('food',jsonb_build_object('group',g,'key','reis|g','food','{"qty":500,"eur":2,"values":[]}'::jsonb,'rev',v->'rev'));
 perform set_config('app.uid','00000000-0000-0000-0000-000000000002',true);
 v:=public.mp_household('read',jsonb_build_object('group',g));
 assert jsonb_array_length(v#>'{settings,history}')>0;
 assert v->>'level'='read' and v#>>'{settings,budget}'='50' and v#>>'{settings,foods,reis|g,eur}'='2';
 begin perform public.mp_household('write',jsonb_build_object('group',g,'changes','[{"kind":"shopping","body":{"name":"Reis","qty":1}}]'::jsonb));raise exception 'leak';exception when others then if sqlerrm<>'Nur Leserechte' then raise;end if;end;
 perform public.mp_household('leave',jsonb_build_object('group',g));
 assert not public.mp_house_member(g);
end $$;
reset role;
\i tests/analytics-migration.sql
do $$ begin
 assert (select count(*) from mp_food.price_history47)=(select count(*) from mp_food.prices);
 assert not has_table_privilege('authenticated','mp_food.price_history47','select');
 assert not has_function_privilege('anon','public.mp43_catalog()','execute');
end $$;
begin;
update mp_food.prices set pack=jsonb_set(pack,'{eur}','7'::jsonb) where k='skyr|g';
do $$ begin assert (select count(*) from mp_food.price_history47 where k='skyr|g')>=2;end $$;
rollback;

set role authenticated;
do $$
declare g uuid;v jsonb;t text;
begin
 perform set_config('app.uid','00000000-0000-0000-0000-000000000001',true);
 g:=(public.mp_household('create','{"title":"Analytics test","nick":"A"}')->>'id')::uuid;
 perform public.mp_household('write',jsonb_build_object('group',g,'changes','[{"kind":"analytics","body":{"name":"Einkauf","type":"purchase","date":"2026-12-18","amount":12.5}}]'::jsonb));
 v:=public.mp_household('read',jsonb_build_object('group',g));
 assert v->'items'->0->'body'->>'amount'='12.5';
 begin
  perform public.mp_household('write',jsonb_build_object('group',g,'changes','[{"kind":"analytics","body":{"name":"Einkauf","type":"purchase","date":"2026-12-18","amount":-1}}]'::jsonb));
  raise exception 'Invalid purchase accepted';
 exception when check_violation then null;end;
 t:=public.mp_household('invite',jsonb_build_object('group',g))->>'code';
 perform set_config('app.uid','00000000-0000-0000-0000-000000000002',true);
 begin perform public.mp_household('read',jsonb_build_object('group',g));raise exception 'leak';exception when others then if sqlerrm<>'Kein Zugriff' then raise;end if;end;
 perform public.mp_household('join',jsonb_build_object('nick','B','code',t));
 perform set_config('app.uid','00000000-0000-0000-0000-000000000001',true);
 v:=public.mp_household('read',jsonb_build_object('group',g));
 perform public.mp_household('permission',jsonb_build_object('group',g,'id','00000000-0000-0000-0000-000000000002','level','read','rev',v->'rev'));
 perform set_config('app.uid','00000000-0000-0000-0000-000000000002',true);
 begin perform public.mp_household('write',jsonb_build_object('group',g,'changes','[{"kind":"analytics","body":{"name":"Einkauf","type":"purchase","date":"2026-12-18","amount":12.5}}]'::jsonb));raise exception 'leak';exception when others then if sqlerrm<>'Nur Leserechte' then raise;end if;end;
end $$;
reset role;
