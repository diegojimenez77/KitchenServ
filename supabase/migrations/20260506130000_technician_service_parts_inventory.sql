-- Técnico asignado: insertar refacción de servicio y movimiento de salida ligado al servicio

create policy "svc_parts_tech_ins" on public.service_parts for insert to authenticated
  with check (
    public.is_technician()
    and exists (
      select 1 from public.services s
      where s.id = service_id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  );

create policy "inv_mov_tech_ins" on public.inventory_movements for insert to authenticated
  with check (
    public.is_technician()
    and type = 'salida'
    and coalesce(quantity, 0) > 0
    and related_service_id is not null
    and exists (
      select 1 from public.services s
      where s.id = related_service_id
        and public.assigned_employee_belongs_to_current_user(s.assigned_to)
    )
  );
