// Acceso del administrador: login con Supabase Auth y lectura de "registros".
// La lectura solo funciona para el correo autorizado en supabase.sql (política RLS "admin lee").
import { flow } from "../data/flow";

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const TOKEN = "tyroidbot_admin_token";

export const configurado = Boolean(URL && KEY);
export const tokenGuardado = () => sessionStorage.getItem(TOKEN);
export const cerrarSesion = () => sessionStorage.removeItem(TOKEN);

// Supabase solo acepta correo: un usuario sin "@" (p. ej. "Admin") se convierte en admin@tyroidbot.app
const DOMINIO_USUARIOS = "tyroidbot.app";

export async function login(usuario, password) {
  const u = usuario.trim().toLowerCase();
  const email = u.includes("@") ? u : `${u}@${DOMINIO_USUARIOS}`;
  const r = await fetch(`${URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!r.ok) throw new Error("Correo o contraseña incorrectos");
  const { access_token } = await r.json();
  if (!(await misMenus(access_token)).length) throw new Error("Tu usuario no tiene un rol asignado o está inactivo");
  sessionStorage.setItem(TOKEN, access_token);
  return access_token;
}

export class SesionVencida extends Error {}

// Menús (páginas y acciones) que el RBAC permite al usuario (función mis_menus en supabase-rbac.sql)
export async function misMenus(token) {
  const r = await fetch(`${URL}/rest/v1/rpc/mis_menus`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: "{}",
  });
  if (r.status === 401) throw new SesionVencida("La sesión venció, entra de nuevo");
  if (!r.ok) throw new Error(`Error ${r.status}: ${await r.text()}`);
  return r.json();
}

// Supabase entrega máximo 1000 filas por petición: se pagina hasta traer todo
export async function cargarRegistros(token) {
  const filas = [];
  for (let desde = 0; ; desde += 1000) {
    const r = await fetch(`${URL}/rest/v1/registros?select=*&order=created_at.desc`, {
      headers: { apikey: KEY, Authorization: `Bearer ${token}`, Range: `${desde}-${desde + 999}` },
    });
    if (r.status === 401) throw new SesionVencida("La sesión venció, entra de nuevo");
    if (!r.ok) throw new Error(`Error ${r.status}: ${await r.text()}`);
    const pagina = await r.json();
    filas.push(...pagina);
    if (pagina.length < 1000) return filas;
  }
}

// Columnas 0/1 por cada opción de las preguntas de selección múltiple (útil en Excel/SPSS)
const MULTIPLES = ["sintomas", "medicamentos", "alarmas"];

export function filaParaExcel(f) {
  const fila = {
    paciente: f.codigo ?? "",
    sesion: f.id,
    fecha: new Date(f.created_at), // fecha real de Excel (ordenable/filtrable)
    consentimiento: f.consentimiento,
    sexo: f.sexo, edad: f.edad, embarazo: f.embarazo, antecedentes: f.antecedentes, diagnostico: f.diagnostico,
    calor: f.calor, peso: f.peso, apetito: f.apetito, pulso: f.pulso,
    tsh: f.tsh, ft4: f.ft4, ft3: f.ft3, t4: f.t4, t3: f.t3,
    puntaje_wayne: f.puntaje_wayne, riesgo: f.riesgo, patron_lab: f.patron_lab,
  };
  for (const campo of MULTIPLES) {
    fila[campo] = (f[campo] ?? []).join(", ");
    for (const o of flow[campo].options) fila[`${campo}_${o.value}`] = f.consentimiento === "si" ? Number((f[campo] ?? []).includes(o.value)) : null;
  }
  return fila;
}

export async function exportarExcel(filas, resumen) {
  const XLSX = await import("xlsx"); // se carga solo al exportar
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(filas.map(filaParaExcel)), "Registros");
  XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(resumen), "Resumen");
  XLSX.writeFile(libro, `tyroidbot_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
