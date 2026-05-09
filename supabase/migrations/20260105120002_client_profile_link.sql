-- Enlaza automáticamente usuarios con rol cliente a la tabla clients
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
  rname text;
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

  select name into rname from public.roles where id = r_id;

  if rname = 'cliente' then
    insert into public.clients (auth_user_id, name, email, phone)
    values (
      new.id,
      coalesce(nullif(trim(new.raw_user_meta_data->>'company_name'), ''), fn, split_part(new.email, '@', 1)),
      new.email,
      nullif(trim(ph), '')
    )
    on conflict (auth_user_id) do update set
      name = excluded.name,
      email = excluded.email,
      phone = coalesce(excluded.phone, public.clients.phone);
  end if;

  return new;
end;
$$;
