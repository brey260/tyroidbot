-- ===== RBAC: usuarios, roles, módulos y menús del panel /#admin =====
-- Ejecutar una vez en Supabase > SQL Editor, DESPUÉS de supabase.sql.
-- Las tablas se administran desde Supabase > Table Editor (la app no puede leerlas ni editarlas directamente).

create table public.usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  nombre text,
  activo boolean not null default true,      -- false = pierde todo acceso sin borrarlo
  created_at timestamptz not null default now()
);

create table public.roles (
  id serial primary key,
  codigo text not null unique,
  nombre text not null,
  descripcion text
);

create table public.modulos (
  id serial primary key,
  codigo text not null unique,
  nombre text not null,
  orden int not null default 0
);

create table public.menus (
  id serial primary key,
  modulo_id int not null references public.modulos(id) on delete cascade,
  codigo text not null unique,               -- el código que usa la app (dashboard, registros, exportar…)
  nombre text not null,
  tipo text not null default 'pagina' check (tipo in ('pagina', 'accion')),
  orden int not null default 0
);

create table public.rol_usuarios (
  rol_id int not null references public.roles(id) on delete cascade,
  usuario_id uuid not null references public.usuarios(id) on delete cascade,
  primary key (rol_id, usuario_id)
);

create table public.rol_modulos (
  rol_id int not null references public.roles(id) on delete cascade,
  modulo_id int not null references public.modulos(id) on delete cascade,
  primary key (rol_id, modulo_id)
);

create table public.rol_menus (
  rol_id int not null references public.roles(id) on delete cascade,
  menu_id int not null references public.menus(id) on delete cascade,
  primary key (rol_id, menu_id)
);

-- RLS activo y sin políticas: nadie las toca vía API; solo las funciones de abajo y tú desde el panel de Supabase
alter table public.usuarios enable row level security;
alter table public.roles enable row level security;
alter table public.modulos enable row level security;
alter table public.menus enable row level security;
alter table public.rol_usuarios enable row level security;
alter table public.rol_modulos enable row level security;
alter table public.rol_menus enable row level security;

-- Cada usuario creado en Authentication aparece solo en "usuarios"
create function public.crear_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.usuarios (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;

create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.crear_usuario();

insert into public.usuarios (id, email) select id, email from auth.users on conflict (id) do nothing;

-- Menús que puede usar el usuario conectado: necesita el menú (rol_menus) Y su módulo (rol_modulos)
create function public.mis_menus()
returns table (modulo text, modulo_nombre text, modulo_orden int, menu text, menu_nombre text, tipo text, menu_orden int)
language sql stable security definer set search_path = '' as $$
  select distinct mo.codigo, mo.nombre, mo.orden, me.codigo, me.nombre, me.tipo, me.orden
  from public.usuarios u
  join public.rol_usuarios ru on ru.usuario_id = u.id
  join public.rol_modulos rmo on rmo.rol_id = ru.rol_id
  join public.menus me on me.modulo_id = rmo.modulo_id
  join public.rol_menus rme on rme.rol_id = ru.rol_id and rme.menu_id = me.id
  join public.modulos mo on mo.id = me.modulo_id
  where u.id = auth.uid() and u.activo
  order by mo.orden, me.orden
$$;

create function public.tiene_permiso(p_menu text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mis_menus() m where m.menu = p_menu)
$$;

revoke execute on function public.mis_menus() from public, anon;
revoke execute on function public.tiene_permiso(text) from public, anon;
grant execute on function public.mis_menus() to authenticated;
grant execute on function public.tiene_permiso(text) to authenticated;

-- Lectura de pacientes según permisos (reemplaza la política por correo)
drop policy if exists "admin lee" on public.registros;
create policy "lectura por permiso" on public.registros for select to authenticated
  using ((select public.tiene_permiso('registros')) or (select public.tiene_permiso('dashboard')));

-- ===== Datos iniciales =====
insert into public.modulos (codigo, nombre, orden) values ('pacientes', 'Pacientes', 1);

insert into public.menus (modulo_id, codigo, nombre, tipo, orden)
select m.id, x.codigo, x.nombre, x.tipo, x.orden
from public.modulos m,
  (values ('dashboard', 'Dashboard', 'pagina', 1),
          ('registros', 'Registros', 'pagina', 2),
          ('exportar', 'Exportar a Excel', 'accion', 3)) as x(codigo, nombre, tipo, orden)
where m.codigo = 'pacientes';

insert into public.roles (codigo, nombre, descripcion) values
  ('admin', 'Administrador', 'Ve y exporta todos los datos'),
  ('lector', 'Lector', 'Ve el dashboard y los registros, no exporta');

insert into public.rol_modulos (rol_id, modulo_id) select r.id, m.id from public.roles r, public.modulos m;

insert into public.rol_menus (rol_id, menu_id)
select r.id, me.id from public.roles r, public.menus me
where r.codigo = 'admin' or me.codigo <> 'exportar';

-- Asignar rol admin (el usuario ya debe existir en Authentication > Users; si no, créalo y vuelve a ejecutar solo esto)
insert into public.rol_usuarios (rol_id, usuario_id)
select r.id, u.id from public.roles r, public.usuarios u
where r.codigo = 'admin' and u.email = 'gomescasseresb@gmail.com'
on conflict do nothing;

-- ===== Cómo administrarlo (Table Editor) =====
-- Dar un rol a alguien:   tabla rol_usuarios > Insert row (rol_id del rol, usuario_id del usuario)
-- Quitarle todo acceso:   tabla usuarios > activo = false
-- Nuevo rol:              roles > insert; luego sus filas en rol_modulos y rol_menus
