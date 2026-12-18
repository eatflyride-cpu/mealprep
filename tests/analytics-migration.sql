-- 4.7: global price history and household analytics records.
create table mp_food.price_history47(
 id bigint generated always as identity primary key,
 k text not null, pack jsonb not null
);
alter table mp_food.price_history47 enable row level security;
revoke all on mp_food.price_history47 from public,anon,authenticated;
create index price_history47_key on mp_food.price_history47(k,id desc);
insert into mp_food.price_history47(k,pack) select k,pack from mp_food.prices;
create function mp_food.record_price47() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then
   insert into mp_food.price_history47(k,pack) values(new.k,new.pack);
 elsif new.pack is distinct from old.pack then
   insert into mp_food.price_history47(k,pack) values(new.k,new.pack);
 end if;
 return new;
end $$;
create trigger record_price47 after insert or update on mp_food.prices for each row execute function mp_food.record_price47();
create or replace function public.mp43_catalog() returns jsonb language sql stable security definer set search_path='' as $$
 select public.mp41_catalog()||jsonb_build_object(
 'prices',coalesce((select jsonb_object_agg(k,pack) from mp_food.prices),'{}'::jsonb),
 'priceHistory',coalesce((select jsonb_agg(pack||jsonb_build_object('key',k) order by id desc) from (select id,k,pack from mp_food.price_history47 order by id desc limit 5000) p),'[]'::jsonb))
$$;
revoke all on function public.mp43_catalog() from public,anon;
grant execute on function public.mp43_catalog() to authenticated;
alter table mp_house.items drop constraint items_kind_check;
alter table mp_house.items add constraint items_kind_check check(kind in ('recipe','plan','shopping','stock','analytics'));
alter table mp_house.items add constraint analytics47_body_check check(kind<>'analytics' or coalesce(
 jsonb_typeof(body->'amount')='number' and (body->>'amount')::numeric between 0 and 1000000
 and body->>'type' in ('purchase','cook','meal')
 and body->>'date' ~ '^\d{4}-\d{2}-\d{2}$'
 and (body->>'type'='purchase' or ((body->>'amount')::numeric>0 and trunc((body->>'amount')::numeric)=(body->>'amount')::numeric and body->>'recipe' is not null))
 and (body->>'type'<>'meal' or body->>'member' is not null),false));
create function mp_house.validate_analytics47() returns trigger language plpgsql set search_path='' as $validate$
begin
 if new.kind<>'analytics' then return new; end if;
 perform (new.body->>'date')::date;
 if new.body->>'type' in ('cook','meal') and not exists(select 1 from mp_house.items r where r.gid=new.gid and r.kind='recipe' and r.id::text=new.body->>'recipe') then raise exception 'Rezept fehlt';end if;
 if new.body->>'type'='meal' and not exists(select 1 from mp_house.members m where m.gid=new.gid and m.uid::text=new.body->>'member') then raise exception 'Mitglied fehlt';end if;
 if new.body->'cost' is not null and jsonb_typeof(new.body->'cost') not in ('null','number') then raise exception 'Kosten prüfen';end if;
 if jsonb_typeof(new.body->'cost')='number' and (new.body->>'cost')::numeric not between 0 and 1000000 then raise exception 'Kosten prüfen';end if;
 return new;
end $validate$;
create trigger validate_analytics47 before insert or update on mp_house.items for each row execute function mp_house.validate_analytics47();
notify pgrst,'reload schema';