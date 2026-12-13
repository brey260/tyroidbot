import { useEffect, useMemo, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, LabelList } from "recharts";
import { ArrowLeft, FileSpreadsheet, LogOut, RefreshCw } from "lucide-react";
import { flow } from "../data/flow";
import { nombreRiesgo } from "../data/evaluacion";
import { cargarRegistros, cerrarSesion, configurado, exportarExcel, login, misMenus, SesionVencida, tokenGuardado } from "../lib/admin";

const NIVELES = ["BAJO", "MODERADO", "ALTO", "URGENTE"];
// Paleta de estado (good / warning / serious / critical): siempre acompañada de su etiqueta
const COLOR_NIVEL = { BAJO: "#3dbf91", MODERADO: "#fbb315", ALTO: "#f18a59", URGENTE: "#dc3c3d" };
const SERIE = "#1f9e74"; // menta-600
const EJE = { stroke: "#64748b", fontSize: 11, tickLine: false };
const TOOLTIP = { contentStyle: { background: "#ffffff", border: "1px solid #bfe9d8", borderRadius: 8, fontSize: 12, color: "#1e293b" }, cursor: { fill: "#dff5ec" } };
const GRID = "#e3f2ec";
const ETIQUETA = "#334155";
const etiqueta = (campo, v) => flow[campo].options.find((o) => o.value === v)?.label ?? v;
const fechaLocal = (iso) => new Date(iso).toLocaleDateString("sv"); // YYYY-MM-DD en hora local
const pct = (n, d) => (d ? `${Math.round((n / d) * 100)}%` : "–");

const VolverAlChat = () => (
  <a href="#" className="inline-flex items-center gap-1 text-xs text-menta-700 hover:text-menta-800">
    <ArrowLeft size={14} /> Volver al chat
  </a>
);

function Login({ onToken }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const enviar = async (e) => {
    e.preventDefault();
    setError("");
    try {
      onToken(await login(email, password));
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <form onSubmit={enviar} className="max-w-sm mx-auto mt-24 space-y-3 rounded-2xl border border-menta-100 bg-white p-6">
      <VolverAlChat />
      <h1 className="text-lg font-semibold text-slate-800">Panel de administración</h1>
      <label className="block text-xs text-slate-500">Usuario o correo
        <input type="text" required autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username"
          className="mt-1 w-full rounded-lg bg-white border border-menta-200 px-3 py-2 text-sm text-slate-800" />
      </label>
      <label className="block text-xs text-slate-500">Contraseña
        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
          className="mt-1 w-full rounded-lg bg-white border border-menta-200 px-3 py-2 text-sm text-slate-800" />
      </label>
      {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
      <button className="w-full rounded-lg bg-menta-700 hover:bg-menta-800 py-2 text-sm font-semibold text-white">Entrar</button>
    </form>
  );
}

function Tarjeta({ titulo, valor, detalle }) {
  return (
    <div className="rounded-xl border border-menta-100 bg-white p-4">
      <p className="text-xs text-slate-500">{titulo}</p>
      <p className="text-2xl font-semibold text-slate-800 mt-1">{valor}</p>
      {detalle && <p className="text-[11px] text-slate-8000 mt-0.5">{detalle}</p>}
    </div>
  );
}

function Panel({ titulo, children }) {
  return (
    <section className="rounded-xl border border-menta-100 bg-white p-4">
      <h2 className="text-sm font-semibold text-slate-700 mb-3">{titulo}</h2>
      {children}
    </section>
  );
}

export default function Admin() {
  const [token, setToken] = useState(tokenGuardado);
  const [filas, setFilas] = useState(null);
  const [menus, setMenus] = useState([]);
  const [pagina, setPagina] = useState(null);
  const [error, setError] = useState("");
  const [f, setF] = useState({ desde: "", hasta: "", riesgo: "", sexo: "" });

  const salir = () => {
    cerrarSesion();
    setToken(null);
    setFilas(null);
    setMenus([]);
    setPagina(null);
  };

  const cargar = () => {
    Promise.all([misMenus(token), cargarRegistros(token)]).then(([m, r]) => {
      setError("");
      setMenus(m);
      setPagina((p) => p ?? m.find((x) => x.tipo === "pagina")?.menu ?? null);
      setFilas(r);
    }).catch((e) => {
      if (e instanceof SesionVencida) salir();
      setError(e.message);
    });
  };
  useEffect(() => {
    if (token) cargar();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const datos = useMemo(() => {
    if (!filas) return null;
    const enFecha = filas.filter((r) => {
      const d = fechaLocal(r.created_at);
      return (!f.desde || d >= f.desde) && (!f.hasta || d <= f.hasta);
    });
    const completos = enFecha.filter(
      (r) => r.consentimiento === "si" && (!f.riesgo || r.riesgo === f.riesgo) && (!f.sexo || r.sexo === f.sexo)
    );
    const n = completos.length;
    const porNivel = NIVELES.map((nivel) => ({ nivel, label: nombreRiesgo(nivel), n: completos.filter((r) => r.riesgo === nivel).length }));
    const conteo = {};
    completos.forEach((r) => (r.sintomas ?? []).forEach((s) => (conteo[s] = (conteo[s] ?? 0) + 1)));
    const sintomas = Object.entries(conteo)
      .map(([s, c]) => ({ label: etiqueta("sintomas", s), n: c, pct: Math.round((c / n) * 100) }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 10);
    const dias = {};
    enFecha.forEach((r) => {
      const d = fechaLocal(r.created_at);
      dias[d] = (dias[d] ?? 0) + 1;
    });
    const porDia = Object.entries(dias).sort().map(([dia, visitas]) => ({ dia, visitas }));
    const edades = completos.map((r) => r.edad).filter(Boolean);
    return {
      visitas: enFecha.length,
      aceptaron: enFecha.filter((r) => r.consentimiento === "si").length,
      completos,
      // Las visitas sin consentimiento solo van al Excel si no se filtra por sospecha o sexo
      exportables: f.riesgo || f.sexo ? completos : enFecha.filter((r) => r.consentimiento === "no" || completos.includes(r)),
      n,
      altos: completos.filter((r) => r.riesgo === "ALTO" || r.riesgo === "URGENTE").length,
      conLabs: completos.filter((r) => r.tsh != null).length,
      edadProm: edades.length ? Math.round(edades.reduce((a, b) => a + b, 0) / edades.length) : "–",
      porNivel,
      sintomas,
      porDia,
    };
  }, [filas, f]);

  if (!configurado)
    return (
      <div className="p-8 space-y-3">
        <VolverAlChat />
        <p className="text-slate-600">Falta configurar Supabase en <code>.env.local</code> (ver README).</p>
      </div>
    );
  if (!token) return <div className="min-h-screen bg-menta-50 p-4"><Login onToken={setToken} /></div>;

  const exportar = () =>
    exportarExcel(
      datos.exportables,
      [
        { indicador: "Visitas", valor: datos.visitas },
        { indicador: "Aceptaron consentimiento", valor: datos.aceptaron },
        ...datos.porNivel.map((x) => ({ indicador: `Sospecha ${x.label}`, valor: x.n })),
        { indicador: "Con exámenes de laboratorio", valor: datos.conLabs },
        { indicador: "Edad promedio", valor: datos.edadProm },
        { indicador: "Filtros", valor: JSON.stringify(f) },
      ]
    );

  const puede = (codigo) => menus.some((m) => m.menu === codigo);
  const paginas = menus.filter((m) => m.tipo === "pagina");
  const campo = "rounded-lg bg-white border border-menta-200 px-2 py-1.5 text-xs text-slate-700";

  return (
    <div className="min-h-screen bg-menta-50 text-slate-700 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <VolverAlChat />
            <h1 className="text-lg font-semibold text-slate-800">Tyroidbot · Panel de datos</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={cargar} className="inline-flex items-center gap-1.5 rounded-lg border border-menta-200 px-3 py-1.5 text-xs hover:border-menta-500">
              <RefreshCw size={14} /> Actualizar
            </button>
            {puede("exportar") && (
              <button onClick={exportar} disabled={!datos} className="inline-flex items-center gap-1.5 rounded-lg bg-menta-700 hover:bg-menta-800 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
                <FileSpreadsheet size={14} /> Exportar a Excel
              </button>
            )}
            <button onClick={salir} className="inline-flex items-center gap-1.5 rounded-lg border border-menta-200 px-3 py-1.5 text-xs hover:border-rose-300">
              <LogOut size={14} /> Salir
            </button>
          </div>
        </header>

        {/* Navegación: solo las páginas que el rol permite, agrupadas por módulo */}
        <nav className="flex flex-wrap items-center gap-4 border-b border-menta-100 pb-2">
          {[...new Set(paginas.map((m) => m.modulo_nombre))].map((mod) => (
            <div key={mod} className="flex items-center gap-1">
              <span className="text-[11px] uppercase tracking-wide text-slate-8000 mr-1">{mod}</span>
              {paginas.filter((m) => m.modulo_nombre === mod).map((m) => (
                <button
                  key={m.menu}
                  onClick={() => setPagina(m.menu)}
                  aria-current={pagina === m.menu ? "page" : undefined}
                  className={`rounded-md px-3 py-1 text-xs ${pagina === m.menu ? "bg-menta-100 text-menta-700" : "text-slate-600 hover:text-menta-800"}`}
                >
                  {m.menu_nombre}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {/* Filtros: una sola fila sobre todo el panel */}
        <div className="flex flex-wrap items-end gap-3 text-xs text-slate-500">
          <label className="flex flex-col gap-1">Desde<input type="date" className={campo} value={f.desde} onChange={(e) => setF({ ...f, desde: e.target.value })} /></label>
          <label className="flex flex-col gap-1">Hasta<input type="date" className={campo} value={f.hasta} onChange={(e) => setF({ ...f, hasta: e.target.value })} /></label>
          <label className="flex flex-col gap-1">Sospecha
            <select className={campo} value={f.riesgo} onChange={(e) => setF({ ...f, riesgo: e.target.value })}>
              <option value="">Todas</option>
              {NIVELES.map((x) => <option key={x} value={x}>{nombreRiesgo(x)}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1">Sexo
            <select className={campo} value={f.sexo} onChange={(e) => setF({ ...f, sexo: e.target.value })}>
              <option value="">Todos</option><option value="mujer">Mujer</option><option value="hombre">Hombre</option>
            </select>
          </label>
          {(f.desde || f.hasta || f.riesgo || f.sexo) && (
            <button onClick={() => setF({ desde: "", hasta: "", riesgo: "", sexo: "" })} className="text-menta-700 hover:text-menta-800 pb-1.5">Limpiar</button>
          )}
        </div>

        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        {!datos ? (
          !error && <p className="text-sm text-slate-500">Cargando…</p>
        ) : pagina === "dashboard" ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <Tarjeta titulo="Visitas" valor={datos.visitas} />
              <Tarjeta titulo="Aceptaron" valor={datos.aceptaron} detalle={`${pct(datos.aceptaron, datos.visitas)} de las visitas`} />
              <Tarjeta titulo="Sospecha alta o urgente" valor={datos.altos} detalle={`${pct(datos.altos, datos.n)} de ${datos.n} evaluados`} />
              <Tarjeta titulo="Traían exámenes" valor={datos.conLabs} detalle={pct(datos.conLabs, datos.n)} />
              <Tarjeta titulo="Edad promedio" valor={datos.edadProm} detalle="años" />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <Panel titulo="Nivel de sospecha">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={datos.porNivel} margin={{ top: 20, right: 8, left: -20, bottom: 0 }} barCategoryGap="25%">
                    <CartesianGrid vertical={false} stroke={GRID} />
                    <XAxis dataKey="label" {...EJE} />
                    <YAxis allowDecimals={false} {...EJE} axisLine={false} />
                    <Tooltip {...TOOLTIP} formatter={(v) => [v, "Personas"]} />
                    <Bar dataKey="n" radius={[4, 4, 0, 0]}>
                      {datos.porNivel.map((x) => <Cell key={x.nivel} fill={COLOR_NIVEL[x.nivel]} />)}
                      <LabelList dataKey="n" position="top" fill={ETIQUETA} fontSize={11} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Panel>

              <Panel titulo="Visitas por día">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={datos.porDia} margin={{ top: 20, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={GRID} />
                    <XAxis dataKey="dia" {...EJE} tickFormatter={(d) => d.slice(5)} minTickGap={16} />
                    <YAxis allowDecimals={false} {...EJE} axisLine={false} />
                    <Tooltip {...TOOLTIP} formatter={(v) => [v, "Visitas"]} />
                    <Bar dataKey="visitas" fill={SERIE} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Panel>
            </div>

            <Panel titulo={`Síntomas más frecuentes (% de ${datos.n} evaluados)`}>
              {datos.sintomas.length === 0 ? (
                <p className="text-xs text-slate-8000">Sin datos.</p>
              ) : (
                <ResponsiveContainer width="100%" height={Math.max(120, datos.sintomas.length * 30)}>
                  <BarChart data={datos.sintomas} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }}>
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="label" width={230} {...EJE} axisLine={false} />
                    <Tooltip {...TOOLTIP} formatter={(v, _, p) => [`${v} personas (${p.payload.pct}%)`, "Reportan"]} />
                    <Bar dataKey="n" fill={SERIE} radius={[0, 4, 4, 0]} barSize={16}>
                      <LabelList dataKey="pct" position="right" fill={ETIQUETA} fontSize={11} formatter={(v) => `${v}%`} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Panel>
          </>
        ) : pagina === "registros" ? (
          <>
            <Panel titulo="Registros">
              <div className="overflow-x-auto max-h-[420px]">
                <table className="w-full text-xs">
                  <thead className="text-slate-500 text-left sticky top-0 bg-white">
                    <tr>{["Fecha", "Sexo", "Edad", "Puntaje", "Sospecha", "TSH", "fT4", "Síntomas", "Alarmas"].map((h) => <th key={h} className="py-2 pr-3 font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {datos.completos.slice(0, 300).map((r) => (
                      <tr key={r.id} className="border-t border-menta-100">
                        <td className="py-1.5 pr-3 whitespace-nowrap">{new Date(r.created_at).toLocaleString()}</td>
                        <td className="pr-3">{r.sexo}</td>
                        <td className="pr-3">{r.edad}</td>
                        <td className="pr-3">{r.puntaje_wayne}</td>
                        <td className="pr-3 whitespace-nowrap">
                          <span className="inline-block h-2 w-2 rounded-full mr-1.5" style={{ background: COLOR_NIVEL[r.riesgo] }} />
                          {nombreRiesgo(r.riesgo)}
                        </td>
                        <td className="pr-3">{r.tsh ?? "–"}</td>
                        <td className="pr-3">{r.ft4 ?? "–"}</td>
                        <td className="pr-3">{(r.sintomas ?? []).length}</td>
                        <td className="pr-3">{(r.alarmas ?? []).length ? (r.alarmas ?? []).map((a) => etiqueta("alarmas", a)).join("; ") : "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {datos.completos.length > 300 && (
                <p className="text-[11px] text-slate-8000 mt-2">Mostrando 300 de {datos.completos.length}. El Excel incluye todos.</p>
              )}
            </Panel>
          </>
        ) : (
          <p className="text-sm text-slate-500">Selecciona una opción del menú.</p>
        )}
      </div>
    </div>
  );
}
