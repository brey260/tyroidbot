-- Ejecutar una vez en Supabase > SQL Editor.
-- Columnas = ids de los pasos en src/data/flow.js.
create table public.registros (
  id text primary key,                       -- código de sesión (aparece en el PDF del paciente)
  created_at timestamptz not null default now(),
  consentimiento text not null,              -- 'si' | 'no' (si es 'no' el resto queda vacío)
  sexo text,
  edad int check (edad between 1 and 110),
  embarazo text,                             -- embarazo | posparto | no | null (no aplica)
  antecedentes text,                         -- familiares: si | no | nose
  diagnostico text,                          -- previo: no | hiper | hipo | nodulos | otro
  medicamentos text[],
  sintomas text[],
  calor text, peso text, apetito text,
  pulso numeric,
  alarmas text[],
  lab_tienes text,
  tsh numeric, ft4 numeric, ft3 numeric, t4 numeric, t3 numeric,
  puntaje_wayne int,
  riesgo text,                               -- BAJO | MODERADO | ALTO | URGENTE
  patron_lab text
);

-- La app (clave anon) solo puede INSERTAR: nadie puede leer los datos desde el navegador.
-- Tú los ves en el panel de Supabase (Table Editor > Export to CSV) o con SQL.
alter table public.registros enable row level security;
create policy "app inserta" on public.registros for insert to anon with check (true);

-- ===== Panel de administración (/#admin) =====
-- Quién puede leer los datos lo define el RBAC: ejecuta después supabase-rbac.sql.

-- ===== Consultas de ejemplo para el análisis =====
-- Embudo: cuántos aceptan vs rechazan
--   select consentimiento, count(*) from registros group by 1;
-- Distribución de riesgo por sexo
--   select sexo, riesgo, count(*) from registros where consentimiento='si' group by 1,2 order by 1,2;
-- Síntomas más frecuentes
--   select s, count(*) from registros, unnest(sintomas) s group by 1 order by 2 desc;
-- ¿El puntaje predice la TSH baja? (solo quienes trajeron TSH)
--   select riesgo, count(*), avg(puntaje_wayne), avg((tsh < 0.27)::int) as prop_tsh_baja
--   from registros where tsh is not null group by 1;
