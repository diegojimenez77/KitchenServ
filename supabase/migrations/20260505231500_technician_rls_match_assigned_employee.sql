-- Permitir que el técnico vea servicios asignados aunque assigned_to coincida con
-- cualquier fila de employees enlazada a su auth uid (evita mismatch con my_employee_id()/duplicados).

create or replace function public.assigned_employee_belongs_to_current_user(service_assigned_to uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select service_assigned_to is not null
  and exists (
    select 1 from public.employees e
    where e.id = service_assigned_to
      and e.profile_id = auth.uid()
      and coalesce(e.is_active, true)
  );
$$;

grant execute on function public.assigned_employee_belongs_to_current_user(uuid) to authenticated;

-- services

drop policy if exists "svc_tech" on public.services;
drop policy if exists "svc_tech_update" on public.services;
drop policy if exists "svc_client_read" on public.services;

create policy "svc_tech" on public.services for select to authenticated
  using (
    public.is_technician()
    and public.assigned_employee_belongs_to_current_user(assigned_to)
  );

create policy "svc_tech_update" on public.services for update to authenticated
  using (
    public.is_technician()
    and public.assigned_employee_belongs_to_current_user(assigned_to)
  )
  with check (
    public.is_technician()
    and public.assigned_employee_belongs_to_current_user(assigned_to)
  );

create policy "svc_client_read" on public.services for select to authenticated
  using (
    client_id = public.client_id_for_user()
    or public.is_admin_or_contador()
    or (
      public.is_technician()
      and public.assigned_employee_belongs_to_current_user(assigned_to)
    )
  );

-- clients / locations / equipment (lectura técnico)

drop policy if exists "clients_tech_read" on public.clients;
create policy "clients_tech_read" on public.clients for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.client_id = clients.id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  );

drop policy if exists "loc_tech_read" on public.client_locations;
create policy "loc_tech_read" on public.client_locations for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.location_id = client_locations.id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  );

drop policy if exists "eq_tech_read" on public.equipment;
create policy "eq_tech_read" on public.equipment for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.equipment_id = equipment.id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  );

-- evidencias

drop policy if exists "ev_tech" on public.service_evidences;
drop policy if exists "ev_tech_ins" on public.service_evidences;

create policy "ev_tech" on public.service_evidences for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  );

create policy "ev_tech_ins" on public.service_evidences for insert to authenticated
  with check (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  );

-- service_reports

drop policy if exists "rep_tech" on public.service_reports;
drop policy if exists "rep_tech_rw" on public.service_reports;
drop policy if exists "rep_tech_upd" on public.service_reports;

create policy "rep_tech" on public.service_reports for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  );

create policy "rep_tech_rw" on public.service_reports for insert to authenticated
  with check (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  );

create policy "rep_tech_upd" on public.service_reports for update to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  )
  with check (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  );

-- inventario relacionado al servicio

drop policy if exists "svc_parts_tech_read" on public.service_parts;
create policy "svc_parts_tech_read" on public.service_parts for select to authenticated
  using (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  );

-- RPC evidencias autenticado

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
        and public.assigned_employee_belongs_to_current_user(assigned)
      )
    ) then
      raise exception 'No autorizado para registrar evidencia en este servicio';
    end if;
  end if;

  insert into public.service_evidences (service_id, file_url, type)
  values (p_service_id, trim(p_file_url), p_type);
end;
$$;
