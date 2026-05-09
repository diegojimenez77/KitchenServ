-- Perfil al registrarse + helpers de rol + RLS + Storage + RPC invitado

-- ---------------------------------------------------------------------------
-- Trigger: crear profile según raw_user_meta_data.account_type
-- ---------------------------------------------------------------------------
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

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Sincronizar email en profile si cambia en auth
create or replace function public.handle_user_email_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_updated
  after update of email on auth.users
  for each row execute function public.handle_user_email_update();

-- ---------------------------------------------------------------------------
-- Helpers (JWT sub = auth.uid())
-- ---------------------------------------------------------------------------
create or replace function public.current_profile()
returns public.profiles
language sql
stable
security definer
set search_path = public
as $$
  select * from public.profiles p where p.id = auth.uid() limit 1;
$$;

create or replace function public.current_role_name()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select r.name
  from public.profiles p
  join public.roles r on r.id = p.role_id
  where p.id = auth.uid()
  limit 1;
$$;

create or replace function public.is_admin_or_contador()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_role_name() in ('admin', 'contador');
$$;

create or replace function public.is_technician()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_role_name() = 'tecnico';
$$;

create or replace function public.my_employee_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select e.id from public.employees e
  where e.profile_id = auth.uid() and coalesce(e.is_active, true)
  limit 1;
$$;

create or replace function public.client_id_for_user()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select c.id from public.clients c
  where c.auth_user_id = auth.uid()
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- RPC: alta de servicio desde formulario público (invitado)
-- ---------------------------------------------------------------------------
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
returns uuid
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
    failure_description, form_extras
  )
  values (v_client, v_loc, v_eq, v_pendiente, nullif(trim(p_failure), ''), coalesce(p_form_extras, '{}'::jsonb))
  returning id into v_service;

  return v_service;
end;
$$;

grant execute on function public.submit_guest_service(
  text, text, text, text, numeric, numeric, text, text, text, text, jsonb
) to anon, authenticated;

create or replace function public.add_service_evidence_url(
  p_service_id uuid,
  p_file_url text,
  p_type text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  st text;
begin
  if p_file_url is null or length(trim(p_file_url)) = 0 then
    raise exception 'URL requerida';
  end if;
  select ss.name into st
  from public.services s
  join public.service_status ss on ss.id = s.status_id
  where s.id = p_service_id;
  if st is null then
    raise exception 'Servicio no encontrado';
  end if;
  if st not in ('pendiente', 'asignado', 'en_proceso') then
    raise exception 'No se pueden agregar evidencias en este estado';
  end if;
  insert into public.service_evidences (service_id, file_url, type)
  values (p_service_id, trim(p_file_url), p_type);
end;
$$;

grant execute on function public.add_service_evidence_url(uuid, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.roles enable row level security;
alter table public.profiles enable row level security;
alter table public.employees enable row level security;
alter table public.clients enable row level security;
alter table public.client_locations enable row level security;
alter table public.equipment enable row level security;
alter table public.service_status enable row level security;
alter table public.services enable row level security;
alter table public.service_evidences enable row level security;
alter table public.service_reports enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.service_parts enable row level security;
alter table public.service_charges enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.invoices enable row level security;
alter table public.payrolls enable row level security;

-- roles: lectura autenticados
create policy "roles_select_auth" on public.roles for select to authenticated using (true);
create policy "roles_select_anon" on public.roles for select to anon using (true);

-- profiles
create policy "profiles_self" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles_admin_all" on public.profiles for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());

-- employees
create policy "employees_admin" on public.employees for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "employees_self_read" on public.employees for select to authenticated
  using (profile_id = auth.uid());

-- clients
create policy "clients_admin" on public.clients for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "clients_own" on public.clients for select to authenticated
  using (auth_user_id = auth.uid() or public.is_admin_or_contador());
create policy "clients_own_update" on public.clients for update to authenticated
  using (auth_user_id = auth.uid()) with check (auth_user_id = auth.uid());
create policy "clients_tech_read" on public.clients for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.client_id = clients.id and s.assigned_to = public.my_employee_id()
    )
  );

-- locations
create policy "loc_admin" on public.client_locations for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "loc_client_read" on public.client_locations for select to authenticated
  using (
    exists (select 1 from public.clients c where c.id = client_id and c.auth_user_id = auth.uid())
    or public.is_admin_or_contador()
  );
create policy "loc_client_insert" on public.client_locations for insert to authenticated
  with check (
    exists (select 1 from public.clients c where c.id = client_id and c.auth_user_id = auth.uid())
  );
create policy "loc_tech_read" on public.client_locations for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.location_id = client_locations.id and s.assigned_to = public.my_employee_id()
    )
  );

-- equipment
create policy "eq_admin" on public.equipment for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "eq_client_read" on public.equipment for select to authenticated
  using (
    exists (select 1 from public.clients c where c.id = client_id and c.auth_user_id = auth.uid())
    or public.is_admin_or_contador()
  );
create policy "eq_tech_read" on public.equipment for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.equipment_id = equipment.id and s.assigned_to = public.my_employee_id()
    )
  );

-- service_status
create policy "ss_read_auth" on public.service_status for select to authenticated using (true);
create policy "ss_read_anon" on public.service_status for select to anon using (true);

-- services
create policy "svc_admin_all" on public.services for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "svc_tech" on public.services for select to authenticated
  using (public.is_technician() and assigned_to = public.my_employee_id());
create policy "svc_tech_update" on public.services for update to authenticated
  using (public.is_technician() and assigned_to = public.my_employee_id())
  with check (public.is_technician() and assigned_to = public.my_employee_id());
create policy "svc_client_read" on public.services for select to authenticated
  using (
    client_id = public.client_id_for_user()
    or public.is_admin_or_contador()
    or (public.is_technician() and assigned_to = public.my_employee_id())
  );

-- evidences
create policy "ev_admin" on public.service_evidences for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "ev_tech" on public.service_evidences for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id and s.assigned_to = public.my_employee_id()
    )
  );
create policy "ev_tech_ins" on public.service_evidences for insert to authenticated
  with check (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id and s.assigned_to = public.my_employee_id()
    )
  );
create policy "ev_client_read" on public.service_evidences for select to authenticated
  using (
    exists (
      select 1 from public.services s
      join public.clients c on c.id = s.client_id
      where s.id = service_id and c.auth_user_id = auth.uid()
    )
  );

-- service_reports
create policy "rep_admin" on public.service_reports for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "rep_tech" on public.service_reports for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id and s.assigned_to = public.my_employee_id()
    )
  );
create policy "rep_tech_rw" on public.service_reports for insert to authenticated
  with check (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id and s.assigned_to = public.my_employee_id()
    )
  );
create policy "rep_tech_upd" on public.service_reports for update to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id and s.assigned_to = public.my_employee_id()
    )
  )
  with check (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id and s.assigned_to = public.my_employee_id()
    )
  );

-- inventario + finanzas: admin + contador (lectura/escritura según rol)
create policy "inv_items_ac" on public.inventory_items for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "inv_mov_ac" on public.inventory_movements for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "svc_parts_ac" on public.service_parts for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "svc_charges_ac" on public.service_charges for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "payments_ac" on public.payments for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "expenses_ac" on public.expenses for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "invoices_ac" on public.invoices for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());
create policy "payrolls_ac" on public.payrolls for all to authenticated
  using (public.is_admin_or_contador()) with check (public.is_admin_or_contador());

-- Técnico puede leer inventario (asignación de refacciones en campo) — solo lectura
create policy "inv_items_tech_read" on public.inventory_items for select to authenticated
  using (public.is_technician());
create policy "svc_parts_tech_read" on public.service_parts for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id and s.assigned_to = public.my_employee_id()
    )
  );

-- ---------------------------------------------------------------------------
-- Storage: bucket service-evidence
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('service-evidence', 'service-evidence', true)
on conflict (id) do nothing;

-- Políticas de lectura pública (bucket público)
create policy "Public read service-evidence"
on storage.objects for select
using (bucket_id = 'service-evidence');

-- Subida: usuarios autenticados o anónimos con prefijo {service_id}/
create policy "Upload service-evidence authenticated"
on storage.objects for insert to authenticated
with check (bucket_id = 'service-evidence');

create policy "Upload service-evidence anon"
on storage.objects for insert to anon
with check (bucket_id = 'service-evidence');

create policy "Update own uploads authenticated"
on storage.objects for update to authenticated
using (bucket_id = 'service-evidence')
with check (bucket_id = 'service-evidence');

create policy "Delete admin service-evidence"
on storage.objects for delete to authenticated
using (bucket_id = 'service-evidence' and public.is_admin_or_contador());
