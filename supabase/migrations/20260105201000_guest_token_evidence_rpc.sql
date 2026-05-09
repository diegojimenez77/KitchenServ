-- Evidencias vía anon: exige guest_upload_token emitido por submit_guest_service.
-- Sesión autenticada: admin/contador o técnico asignado al servicio.

alter table public.services
  add column if not exists guest_upload_token uuid;

create unique index if not exists idx_services_guest_upload_token
  on public.services (guest_upload_token)
  where guest_upload_token is not null;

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
  p_form_extras jsonb default '{}'::jsonb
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

  insert into public.clients (name, phone, email)
  values (trim(p_client_name), nullif(trim(p_client_phone), ''), nullif(lower(trim(p_client_email)), ''))
  returning id into v_client;

  insert into public.client_locations (client_id, address, latitude, longitude)
  values (v_client, nullif(trim(p_address), ''), p_latitude, p_longitude)
  returning id into v_loc;

  insert into public.equipment (client_id, location_id, brand, model, serial_number)
  values (v_client, v_loc, nullif(trim(p_brand), ''), nullif(trim(p_model), ''), nullif(trim(p_serial), ''))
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
  text, text, text, text, numeric, numeric, text, text, text, text, jsonb
) to anon, authenticated;

drop function if exists public.add_service_evidence_url(uuid, text, text);

create or replace function public.add_service_evidence_url(
  p_service_id uuid,
  p_file_url text,
  p_type text,
  p_guest_token uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  st text;
  tok uuid;
  assigned uuid;
begin
  if p_file_url is null or length(trim(p_file_url)) = 0 then
    raise exception 'URL requerida';
  end if;

  select ss.name, s.guest_upload_token, s.assigned_to
  into st, tok, assigned
  from public.services s
  join public.service_status ss on ss.id = s.status_id
  where s.id = p_service_id;

  if st is null then
    raise exception 'Servicio no encontrado';
  end if;
  if st not in ('pendiente', 'asignado', 'en_proceso') then
    raise exception 'No se pueden agregar evidencias en este estado';
  end if;

  if auth.uid() is null then
    if p_guest_token is null or tok is null or tok <> p_guest_token then
      raise exception 'Token de carga inválido o ausente';
    end if;
  else
    if not (
      public.is_admin_or_contador()
      or (
        public.is_technician()
        and assigned is not null
        and assigned = public.my_employee_id()
      )
    ) then
      raise exception 'No autorizado para registrar evidencia en este servicio';
    end if;
  end if;

  insert into public.service_evidences (service_id, file_url, type)
  values (p_service_id, trim(p_file_url), p_type);
end;
$$;

grant execute on function public.add_service_evidence_url(uuid, text, text, uuid) to anon, authenticated;
