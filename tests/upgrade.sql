create table mp_food.admins(user_id uuid primary key references auth.users on delete cascade);
create table mp_food.food_meta(
 ingredient_id bigint primary key references mp_food.ingredients on delete cascade,
 aliases text[] not null, weights jsonb not null, rev bigint not null
);
alter table mp_food.admins enable row level security;
alter table mp_food.food_meta enable row level security;
revoke all on mp_food.admins,mp_food.food_meta from public,anon,authenticated;

create function public.mp41_catalog() returns jsonb language sql stable security definer set search_path='' as $$
 select public.mp4_catalog() || jsonb_build_object(
 'admin',exists(select from mp_food.admins where user_id=auth.uid()),
 'meta',(select jsonb_object_agg(i.name||'|'||i.basis,jsonb_build_object('aliases',m.aliases,'weights',m.weights,'rev',m.rev))
 from mp_food.food_meta m join mp_food.ingredients i on i.id=m.ingredient_id where i.scope='catalog'))
$$;
create function public.mp41_edit(food jsonb,expected bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare nm text:=food->>'name'; b text:=food->>'basis'; a text[]; w jsonb:=food->'weights'; v jsonb:=food->'values'; fid bigint; revision bigint;
begin
 if not exists(select from mp_food.admins where user_id=auth.uid()) then raise insufficient_privilege;end if;
 if (b in ('g','ml','stk','el','tl','zehe') and nm is not null and jsonb_typeof(w)='object' and jsonb_array_length(v)=4 and jsonb_array_length(food->'aliases')<=20) is not true then raise exception 'Eingaben prüfen';end if;
 a:=array(select jsonb_array_elements_text(food->'aliases'));
 if exists(select from unnest(a||array[nm]) t where t is null or length(t) not between 1 and 100 or t<>lower(trim(t)) or t like '%|%')
 or exists(select from jsonb_each(w) x where x.key not in ('ml','stk','el','tl','zehe') or jsonb_typeof(x.value)<>'number' or x.value::numeric not between 0.0001 and 100000)
 or exists(select from jsonb_array_elements(v) t where jsonb_typeof(t)<>'number' or t::numeric not between 0 and 100000)
 then raise exception 'Werte prüfen';end if;
 lock table mp_food.food_meta in share row exclusive mode;
 select i.id,coalesce(m.rev,0) into fid,revision from mp_food.ingredients i left join mp_food.food_meta m on m.ingredient_id=i.id where i.scope='catalog' and i.name=nm and i.basis=b;
 if coalesce(revision,-1) is distinct from expected then raise exception 'Eintrag geändert oder bereits vorhanden';end if;
 if exists(select from mp_food.ingredients i left join mp_food.food_meta m on m.ingredient_id=i.id where i.scope='catalog' and i.name<>nm and (array[i.name]||m.aliases) && (array[nm]||a)) then raise exception 'Name bereits vergeben';end if;
 if fid is null then insert into mp_food.ingredients(scope,name,basis) values('catalog',nm,b) returning id into fid;end if;
 insert into mp_food.nutrition values(fid,(v->>0)::numeric,(v->>1)::numeric,(v->>2)::numeric,(v->>3)::numeric,false)
 on conflict(ingredient_id) do update set kcal=excluded.kcal,protein=excluded.protein,carbs=excluded.carbs,fat=excluded.fat,estimated=false;
 insert into mp_food.food_meta values(fid,a,w,coalesce(revision,0)+1)
 on conflict(ingredient_id) do update set aliases=excluded.aliases,weights=excluded.weights,rev=excluded.rev;
 return public.mp41_catalog();
end $$;
revoke all on function public.mp41_catalog(),public.mp41_edit(jsonb,bigint) from public,anon;
grant execute on function public.mp41_catalog(),public.mp41_edit(jsonb,bigint) to authenticated;
notify pgrst,'reload schema';