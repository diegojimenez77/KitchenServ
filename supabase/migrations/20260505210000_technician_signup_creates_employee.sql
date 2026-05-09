-- Registrar técnico (Auth) debe crear también public.employees para el dropdown de asignación en admin.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  r_id int;
  acc text;
  fn text;
  ph text;
begin
  acc := lower(coalesce(new.raw_user_meta_data->>'account_type', 'cliente'));
  fn := coalesce(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'contact_name',
    split_part(new.email, '@', 1)
  );
  ph := coalesce(new.raw_user_meta_data->>'phone', '');

  select id into r_id from public.roles where name = case acc
    when 'admin' then 'admin'
    when 'technician' then 'tecnico'
    when 'tecnico' then 'tecnico'
    when 'contador' then 'contador'
    when 'cliente' then 'cliente'
    else 'cliente'
  end;

  if r_id is null then
    select id into r_id from public.roles where name = 'cliente' limit 1;
  end if;

  insert into public.profiles (id, full_name, email, phone, role_id)
  values (new.id, fn, new.email, ph, r_id);

  if acc in ('technician', 'tecnico')
     and not exists (select 1 from public.employees e where e.profile_id = new.id)
  then
    insert into public.employees (profile_id, hire_date, is_active)
    values (new.id, timezone('utc', now())::date, true);
  end if;

  return new;
end;
$$;

insert into public.employees (profile_id, hire_date, is_active)
select
  p.id,
  coalesce(timezone('utc', p.created_at)::date, timezone('utc', now())::date),
  true
from public.profiles p
join public.roles r on r.id = p.role_id and r.name = 'tecnico'
where not exists (select 1 from public.employees e where e.profile_id = p.id);
