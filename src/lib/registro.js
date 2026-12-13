// Guarda cada sesión en Supabase (tabla "registros", ver supabase.sql) vía su API REST.
// Si no hay red o no está configurado, queda en cola en localStorage y se reintenta al volver a abrir la app.
const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const COLA = "tyroidbot_pendientes";

const leerCola = () => {
  try {
    return JSON.parse(localStorage.getItem(COLA)) ?? [];
  } catch {
    return [];
  }
};

async function enviar(fila) {
  const r = await fetch(`${URL}/rest/v1/registros`, {
    method: "POST",
    // Solo apikey: sirve tanto con la llave anon (eyJ…) como con la nueva publishable (sb_publishable_…)
    headers: {
      apikey: KEY,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(fila),
  });
  // 409 = ese id ya estaba guardado (reintento duplicado): cuenta como éxito
  if (!r.ok && r.status !== 409) throw new Error(`${r.status} ${await r.text()}`);
}

// Llamar con una fila para guardarla, o sin nada para solo reintentar la cola
export async function guardarRegistro(fila) {
  const cola = fila ? [...leerCola(), fila] : leerCola();
  if (!cola.length) return;
  if (!URL || !KEY) {
    console.warn("Supabase sin configurar (.env.local): registro guardado solo en este navegador");
    localStorage.setItem(COLA, JSON.stringify(cola));
    return;
  }
  const fallidas = [];
  for (const f of cola) {
    try {
      await enviar(f);
    } catch (e) {
      console.error("No se pudo guardar el registro", e);
      fallidas.push(f);
    }
  }
  localStorage.setItem(COLA, JSON.stringify(fallidas));
}

export const nuevoIdSesion = () =>
  crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
