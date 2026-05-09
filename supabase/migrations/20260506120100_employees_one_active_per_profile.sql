-- Un empleado activo por perfil (evita duplicados operativos)

with ranked as (
  select
    id,
    profile_id,
    row_number() over (
      partition by profile_id
      order by hire_date desc nulls last, id
    ) as rn
  from public.employees
  where profile_id is not null and coalesce(is_active, true)
)
update public.employees e
set is_active = false
from ranked r
where e.id = r.id and r.rn > 1;

create unique index if not exists idx_employees_one_active_per_profile
  on public.employees (profile_id)
  where profile_id is not null and coalesce(is_active, true) = true;
