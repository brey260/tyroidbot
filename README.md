# Tyroidbot — orientación temprana de hipertiroidismo

Chatbot (React + Vite) que estima la sospecha de hipertiroidismo con un puntaje clínico
adaptado del índice de Wayne, interpreta TSH/T4/T3 por patrones, detecta señales de alarma
y guarda cada sesión de forma anónima para análisis.

## Correr
```
npm install
npm run dev
node scripts/check-evaluacion.mjs   # prueba la lógica clínica
```

## Registro de pacientes (Supabase, gratis)
1. Crea un proyecto en supabase.com.
2. SQL Editor → pega y ejecuta `supabase.sql`.
3. Copia `.env.example` como `.env.local` y llena URL y anon key (Project Settings → API).
4. Los datos: Table Editor → `registros` → Export to CSV, o con SQL (hay consultas de ejemplo en `supabase.sql`).

Sin configurar, los registros quedan en el navegador (localStorage) y se envían al configurarlo.

## Panel de administración (`/#admin`)
Dashboard con indicadores, gráficos, tabla, filtros y exportación a Excel (.xlsx, con columnas 0/1 por síntoma).
Para activarlo, sigue la sección "Panel de administración" al final de `supabase.sql`
(crear tu usuario, desactivar registros nuevos y autorizar tu correo).

## Archivos clave
- `src/data/flow.js` — preguntas del chat.
- `src/data/evaluacion.js` — puntajes, rangos de laboratorio y recomendaciones.
- `src/lib/registro.js` — envío a la base de datos.
