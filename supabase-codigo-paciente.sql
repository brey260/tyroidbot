-- ===== Código único por paciente: PACIENTE 0001, PACIENTE 0002, … =====
-- Ejecutar una vez en Supabase > SQL Editor, después de supabase.sql.
-- Solo reciben código quienes aceptaron el consentimiento; la base asigna el número (sin choques ni huecos).

alter table public.registros add column numero int unique;

-- Numera los registros que ya existen, del más antiguo al más reciente
update public.registros r set numero = x.n
from (select id, row_number() over (order by created_at, id) as n
      from public.registros where consentimiento = 'si') x
where x.id = r.id;

create sequence public.registros_numero_seq;
select setval('public.registros_numero_seq', coalesce((select max(numero) from public.registros), 0) + 1, false);

-- Cada nuevo paciente recibe el siguiente número (la app no puede elegirlo)
create function public.asignar_numero_paciente() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.numero := case when new.consentimiento = 'si' then nextval('public.registros_numero_seq') end;
  return new;
end $$;

create trigger numerar_paciente before insert on public.registros
  for each row execute function public.asignar_numero_paciente();

-- El código visible se calcula solo a partir del número
alter table public.registros
  add column codigo text generated always as ('PACIENTE ' || lpad(numero::text, 4, '0')) stored;

-- Comprobar:  select codigo, created_at, sexo, edad, riesgo from public.registros order by numero;
