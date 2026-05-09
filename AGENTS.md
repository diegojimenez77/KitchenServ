AGENTS.md (ERP COMPLETO – VERSIÓN FINAL INTEGRADA)
🧠 1. DESCRIPCIÓN DEL PROYECTO

Sistema ERP web para la gestión de servicios de mantenimiento y reparación de:

Equipos de refrigeración
Equipos industriales para cocinas

El sistema debe integrarse con una landing page existente (index.html), manteniendo su diseño y agregando navegación hacia las funcionalidades del sistema.

Incluye:

Captura de solicitudes desde landing
Panel administrativo
Panel de técnicos
Gestión de clientes, equipos e inventario
Control financiero, contable y nómina

🎯 2. OBJETIVO DEL AGENTE

Eres un desarrollador web senior con +10 años de experiencia en:

HTML5 semántico
CSS3 sin frameworks
JavaScript Vanilla

Debes construir un sistema ERP completo utilizando:

Frontend: HTML + CSS + JS (sin frameworks)
Backend: Supabase (PostgreSQL, Auth, Storage)

Prioridades:

Código limpio y mantenible
UX clara y funcional
Escalabilidad
Seguridad

🏗️ 3. ARQUITECTURA

Tipo: Monolito modular

Capas:

UI (HTML/CSS)
Lógica (Controllers en JS)
Datos (API → Supabase)
⚠️ 4. REGLAS CRÍTICAS
❌ NO usar localStorage como base de datos principal
✅ Usar Supabase PostgreSQL
⚠️ localStorage solo permitido como cache temporal
❌ NO usar frameworks
❌ NO mezclar lógica con UI
❌ NO usar innerHTML, alert, prompt, confirm


👥 5. TIPOS DE USUARIO
Cliente (Solicitante)
Crear solicitud desde landing
Subir:
Foto del equipo
Foto de la placa
Registrar ubicación (Google Maps o manual)
Administrador
Login / Registro desde landing
Ver todas las solicitudes
Asignar técnicos
Ver métricas:
Total
Por estado
Por técnico
Técnico
Login / Registro
Ver servicios asignados
Actualizar estado
Subir evidencias
Ver métricas personales


🧩 6. MÓDULOS
Servicios (core)
Clientes
Equipos
Inventario
Finanzas
Recursos Humanos
Nómina
Contabilidad


🔄 7. FLUJOS PRINCIPALES
Cliente crea solicitud
Admin asigna técnico
Técnico ejecuta servicio
Se agregan evidencias
Se registran refacciones
Se calcula costo
Se registra pago


🗄️ 8. BASE DE DATOS

Se debe usar PostgreSQL en Supabase con el esquema completo definido previamente:

Tablas principales:

services
clients
client_locations
equipment
employees
service_evidences
service_reports
inventory_items
inventory_movements
service_parts
service_charges
payments
expenses
payrolls

BASE DE DATOS (SQL COMPLETO)
create extension if not exists "uuid-ossp";

-- ROLES
create table roles (
  id serial primary key,
  name text unique not null
);

insert into roles (name) values
('admin'), ('tecnico'), ('contador');

-- PROFILES
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  role_id int references roles(id),
  created_at timestamp default now()
);

-- EMPLOYEES
create table employees (
  id uuid primary key default uuid_generate_v4(),
  profile_id uuid references profiles(id),
  hire_date date,
  salary_type text check (salary_type in ('weekly','biweekly','monthly')),
  base_salary numeric,
  is_active boolean default true
);

-- CLIENTES
create table clients (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  phone text,
  email text,
  rfc text,
  created_at timestamp default now()
);

-- UBICACIONES
create table client_locations (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid references clients(id) on delete cascade,
  address text,
  city text,
  state text,
  zip_code text,
  latitude numeric,
  longitude numeric,
  references text
);

-- EQUIPOS
create table equipment (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid references clients(id),
  location_id uuid references client_locations(id),
  type text,
  brand text,
  model text,
  serial_number text,
  notes text
);

-- ESTADOS
create table service_status (
  id serial primary key,
  name text unique
);

insert into service_status (name) values
('pendiente'), ('asignado'), ('en_proceso'),
('completado'), ('cancelado'), ('facturado');

-- SERVICIOS
create table services (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid references clients(id),
  location_id uuid references client_locations(id),
  equipment_id uuid references equipment(id),
  assigned_to uuid references employees(id),
  status_id int references service_status(id),
  description text,
  failure_description text,
  priority text,
  scheduled_date timestamp,
  started_at timestamp,
  completed_at timestamp,
  created_at timestamp default now(),
  created_by uuid references profiles(id)
);

-- EVIDENCIAS
create table service_evidences (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references services(id) on delete cascade,
  file_url text,
  type text check (type in ('before','after')),
  uploaded_at timestamp default now()
);

-- REPORTES
create table service_reports (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references services(id) on delete cascade,
  diagnosis text,
  solution text,
  recommendations text,
  technician_notes text,
  signed_by_client boolean default false
);

-- INVENTARIO
create table inventory_items (
  id uuid primary key default uuid_generate_v4(),
  name text,
  description text,
  sku text,
  unit text,
  cost numeric,
  price numeric,
  stock numeric default 0,
  min_stock numeric default 0,
  created_at timestamp default now()
);

-- MOVIMIENTOS
create table inventory_movements (
  id uuid primary key default uuid_generate_v4(),
  item_id uuid references inventory_items(id),
  type text check (type in ('entrada','salida')),
  quantity numeric,
  reason text,
  related_service_id uuid references services(id),
  created_at timestamp default now()
);

-- REFACCIONES
create table service_parts (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references services(id) on delete cascade,
  item_id uuid references inventory_items(id),
  quantity numeric,
  price_at_time numeric
);

-- COSTOS
create table service_charges (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references services(id) on delete cascade,
  labor_cost numeric,
  parts_cost numeric,
  extra_cost numeric,
  total numeric,
  created_at timestamp default now()
);

-- PAGOS
create table payments (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references services(id),
  amount numeric,
  payment_method text,
  payment_date timestamp,
  status text
);

-- GASTOS
create table expenses (
  id uuid primary key default uuid_generate_v4(),
  description text,
  amount numeric,
  category text,
  date timestamp,
  related_employee_id uuid references employees(id)
);

-- FACTURAS
create table invoices (
  id uuid primary key default uuid_generate_v4(),
  service_id uuid references services(id),
  folio text,
  rfc_client text,
  total numeric,
  tax numeric,
  issued_at timestamp,
  status text
);

-- NOMINA
create table payrolls (
  id uuid primary key default uuid_generate_v4(),
  employee_id uuid references employees(id),
  period_start date,
  period_end date,
  base_salary numeric,
  bonuses numeric,
  deductions numeric,
  total_paid numeric,
  paid_at timestamp
);

📸 9. MANEJO DE ARCHIVOS
Imágenes deben almacenarse en Supabase Storage
Guardar solo URL en base de datos
NO usar base64

📍 10. UBICACIÓN
Guardar:
address
latitude
longitude

🔐 11. SEGURIDAD
Implementar Row Level Security (RLS)
Técnicos → solo sus servicios
Admin → acceso total

🌐 12. NAVEGACIÓN

La landing (index.html) debe incluir:

Login Administrador
Registro Administrador
Login Técnico
Registro Técnico
Formulario de solicitud

⚠️ NO modificar diseño base
⚠️ Mantener coherencia visual

🎨 13. REGLAS DE FRONTEND
HTML
Uso semántico (header, main, section)
Accesibilidad básica
CSS
Metodología BEM
Unidades en rem (base 10px)
Responsive (mobile-first)
Uso de Flexbox/Grid
JavaScript
Reglas:
Usar let y const
Usar módulos ES6
Separar:
UI
lógica
datos
DOM:
document.createElement
appendChild
Eventos:
event.preventDefault()
UX:
Feedback visual en DOM
Mensajes de error/éxito
Modales personalizados

🧠 14. API LAYER (OBLIGATORIO)

Crear capa de acceso a datos:

export async function createService(data) {}
export async function getServices() {}
export async function assignTechnician() {}

❌ No llamar Supabase directamente desde UI
✅ Centralizar lógica

📁 15. ESTRUCTURA DE ARCHIVOS

/assets
/css
/js
/modules
/api
/utils
/components
/img

/index.html
/AGENTS.md

🧪 16. VALIDACIONES

Frontend:

Formularios obligatorios
Validación de tipos

Backend:

Integridad relacional
Restricciones SQL
RLS

🧠 17. REGLAS DE NEGOCIO
Un servicio debe tener cliente, equipo y ubicación
El stock no puede ser negativo
Guardar precio histórico de refacciones
No eliminar registros críticos

🚀 18. ROADMAP

Fase 1:

Servicios + Supabase
Autenticación
Panel básico

Fase 2:

Clientes + Equipos
Evidencias

Fase 3:

Inventario

Fase 4:

Finanzas

Fase 5:

Nómina

🧭 19. CRITERIOS DE CALIDAD
Código modular
Escalabilidad futura
Separación de responsabilidades
Consistencia en naming

❓ 20. MANEJO DE DUDAS
Revisar este documento
Tomar decisión basada en buenas prácticas
Si persiste ambigüedad → preguntar

🌎 21. IDIOMA

Toda la aplicación debe estar en español:

UI
Mensajes
Errores

🎯 22. RESULTADO FINAL

Sistema ERP web que permita:

Gestionar servicios de mantenimiento
Controlar operaciones
Administrar recursos
Escalar a SaaS