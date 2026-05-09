-- submit_guest_service: deduplicar por email, cliente vinculado (auth), índice búsqueda email

create index if not exists idx_clients_lower_trim_email
  on public.clients (lower(trim(email)))
  where email is not null and btrim(email) <> '';

drop function if exists public.submit_guest_service(
  text, text, text, text, numeric, numeric, text, text, text, text, jsonb
);

create or replace function public.submit_guest_service(
  p_client_name text,
  p_client_phone text,
  p_client_email text,
  p_address text,
  p_latitude numeric,
  p_longitude numeric,
  p_brand text,
  p_model text,
  p_serial text,
  p_failure text,
  p_form_extras jsonb default '{}'::jsonb,
  p_existing_client_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_client uuid;
  v_loc uuid;
  v_eq uuid;
  v_service uuid;
  v_pendiente int;
  v_token uuid := gen_random_uuid();
begin
  if p_client_name is null or length(trim(p_client_name)) = 0 then
    raise exception 'Nombre de cliente requerido';
  end if;

  select id into v_pendiente from public.service_status where name = 'pendiente' limit 1;

  if p_existing_client_id is not null then
    if auth.uid() is null then
      raise exception 'Para vincular la solicitud a tu cuenta debes iniciar sesión como cliente';
    end if;
    select c.id into v_client
    from public.clients c
    where c.id = p_existing_client_id
      and c.auth_user_id = auth.uid();
    if v_client is null then
      raise exception 'Cliente no encontrado o no vinculado a su usuario';
    end if;
    update public.clients
    set
      name = trim(p_client_name),
      phone = coalesce(nullif(trim(p_client_phone), ''), phone),
      email = coalesce(nullif(lower(trim(p_client_email)), ''), email)
    where id = v_client;
  else
    v_client := null;
    if p_client_email is not null and length(trim(p_client_email)) > 0 then
      select c.id into v_client
      from public.clients c
      where c.email is not null
        and lower(trim(c.email)) = lower(trim(p_client_email))
      limit 1;
    end if;

    if v_client is null then
      insert into public.clients (name, phone, email)
      values (
        trim(p_client_name),
        nullif(trim(p_client_phone), ''),
        nullif(lower(trim(p_client_email)), '')
      )
      returning id into v_client;
    else
      update public.clients
      set
        name = trim(p_client_name),
        phone = case
          when trim(coalesce(p_client_phone, '')) <> '' then trim(p_client_phone)
          else phone
        end,
        email = case
          when trim(coalesce(p_client_email, '')) <> '' then nullif(lower(trim(p_client_email)), '')
          else email
        end
      where id = v_client;
    end if;
  end if;

  insert into public.client_locations (client_id, address, latitude, longitude)
  values (v_client, nullif(trim(p_address), ''), p_latitude, p_longitude)
  returning id into v_loc;

  insert into public.equipment (client_id, location_id, brand, model, serial_number)
  values (
    v_client,
    v_loc,
    nullif(trim(p_brand), ''),
    nullif(trim(p_model), ''),
    nullif(trim(p_serial), '')
  )
  returning id into v_eq;

  insert into public.services (
    client_id, location_id, equipment_id, status_id,
    failure_description, form_extras, guest_upload_token
  )
  values (
    v_client, v_loc, v_eq, v_pendiente,
    nullif(trim(p_failure), ''), coalesce(p_form_extras, '{}'::jsonb), v_token
  )
  returning id into v_service;

  return json_build_object(
    'service_id', v_service,
    'guest_token', v_token
  )::jsonb;
end;
$$;

grant execute on function public.submit_guest_service(
  text, text, text, text, numeric, numeric, text, text, text, text, jsonb, uuid
) to anon, authenticated;
