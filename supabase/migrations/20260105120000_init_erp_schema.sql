-- KitchenServ ERP: esquema base (desde AGENTS.md) + rol cliente + auth_user_id en clients

create extension if not exists "uuid-ossp";

-- ROLES (incluye cliente para solicitantes con cuenta)
create table public.roles (
  id serial primary key,
  name text unique not null
);

insert into public.roles (name) values
('admin'), ('tecnico'), ('contador'), ('cliente');

-- PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  role_id int references public.roles(id),
  created_at timestamptz default now()
);

-- EMPLOYEES
create table public.employees (
  id uuid primary key default uuid_generate_v4(),
  profile_id uuid references public.profiles(id),
  hire_date date,
  salary_type text check (salary_type in ('weekly','biweekly','monthly')),
  base_salary numeric,
  is_active boolean default true
);

-- CLIENTES (opcional vínculo a usuario Auth)
create table public.clients (
  id uuid primary key default uuid_generate_v4(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  phone text,
  email text,
  rfc text,
  created_at timestamptz default now()
);

create index idx_clients_auth_user on public.clients(auth_user_id);
create index idx_clients_email on public.clients(email);

-- UBICACIONES ("references" es palabra reservada)
create table public.client_locations (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid references public.clients(id) on delete cascade,
  address text,
  city text,
  state text,
  zip_code text,
  latitude numeric,
  longitude numeric,
  "references" text
);

-- EQUIPOS
create table public.equipment (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid references public.clients(id),
  location_id uuid references public.client_locations(id),
  type text,
  brand text,
  model text,
  serial_number text,
  notes text
);

-- ESTADOS
create table public.service_status (
  id serial primary key,
  name text unique
);

insert into public.service_status (name) values
('pendiente'), ('asignado'), ('en_proceso'),
('completado'), ('cancelado'), ('facturado');

-- SERVICIOS
create table public.services (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid references public.clients(id),
  location_id uuid references public.client_locations(id),
  equipment_id uuid references public.equipment(id),
  assigned_to uuid references public.employees(id),
  status_id int references public.service_status(id),
  description text,
  failure_description text,
  priority text,
  scheduled_date timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz default now(),
  created_by uuid references public.profiles(id),
  -- Campos adicionales del formulario landing (JSON flexible)
  form_extras jsonb default '{}'::jsonb
);

create index idx_services_status on public.services(status_id);
create index idx_services_assigned on public.services(assigned_to);
create index idx_services_client on public.services(client_id);

-- EVIDENCIAS (tipos ampliados respecto al doc original)
create table public.service_evidences (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references public.services(id) on delete cascade,
  file_url text not null,
  type text not null check (type in ('before','after','placa','general')),
  uploaded_at timestamptz default now()
);

-- REPORTES
create table public.service_reports (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references public.services(id) on delete cascade,
  diagnosis text,
  solution text,
  recommendations text,
  technician_notes text,
  signed_by_client boolean default false
);

-- INVENTARIO
create table public.inventory_items (
  id uuid primary key default uuid_generate_v4(),
  name text,
  description text,
  sku text,
  unit text,
  cost numeric,
  price numeric,
  stock numeric default 0,
  min_stock numeric default 0,
  created_at timestamptz default now()
);

-- MOVIMIENTOS
create table public.inventory_movements (
  id uuid primary key default uuid_generate_v4(),
  item_id uuid references public.inventory_items(id),
  type text check (type in ('entrada','salida')),
  quantity numeric,
  reason text,
  related_service_id uuid references public.services(id),
  created_at timestamptz default now()
);

-- REFACCIONES
create table public.service_parts (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references public.services(id) on delete cascade,
  item_id uuid references public.inventory_items(id),
  quantity numeric,
  price_at_time numeric
);

-- COSTOS
create table public.service_charges (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references public.services(id) on delete cascade,
  labor_cost numeric,
  parts_cost numeric,
  extra_cost numeric,
  total numeric,
  created_at timestamptz default now()
);

-- PAGOS
create table public.payments (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references public.services(id),
  amount numeric,
  payment_method text,
  payment_date timestamptz,
  status text
);

-- GASTOS
create table public.expenses (
  id uuid primary key default uuid_generate_v4(),
  description text,
  amount numeric,
  category text,
  date timestamptz,
  related_employee_id uuid references public.employees(id)
);

-- FACTURAS
create table public.invoices (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references public.services(id),
  folio text,
  rfc_client text,
  total numeric,
  tax numeric,
  issued_at timestamptz,
  status text
);

-- NOMINA
create table public.payrolls (
  id uuid primary key default uuid_generate_v4(),
  employee_id uuid references public.employees(id),
  period_start date,
  period_end date,
  base_salary numeric,
  bonuses numeric,
  deductions numeric,
  total_paid numeric,
  paid_at timestamptz
);

-- Stock no negativo tras movimiento
create or replace function public.inventory_apply_movement()
returns trigger as $$
declare
  delta numeric;
  new_stock numeric;
begin
  if new.type = 'entrada' then
    delta := new.quantity;
  elsif new.type = 'salida' then
    delta := -new.quantity;
  else
    raise exception 'Tipo de movimiento inválido';
  end if;

  update public.inventory_items
  set stock = coalesce(stock, 0) + delta
  where id = new.item_id
  returning stock into new_stock;

  if new_stock is null then
    raise exception 'Artículo de inventario no encontrado';
  end if;
  if new_stock < 0 then
    raise exception 'Stock insuficiente: no puede quedar negativo';
  end if;

  return new;
end;
$$ language plpgsql;

create trigger trg_inventory_movements_apply
  after insert on public.inventory_movements
  for each row execute function public.inventory_apply_movement();
