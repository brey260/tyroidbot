import { useEffect, useMemo, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, LabelList } from "recharts";
import {
  Activity, AlertTriangle, ArrowLeft, CalendarDays, CheckCircle2, ClipboardList, FileSpreadsheet,
  FlaskConical, LayoutDashboard, LogOut, RefreshCw, Search, SlidersHorizontal, Table2, Users, X,
} from "lucide-react";
import { flow } from "../data/flow";
import { nombreRiesgo } from "../data/evaluacion";
import { cargarRegistros, cerrarSesion, configurado, exportarExcel, login, misMenus, SesionVencida, tokenGuardado } from "../lib/admin";

const NIVELES = ["BAJO", "MODERADO", "ALTO", "URGENTE"];
// Paleta de estado (good / warning / serious / critical): siempre acompañada de su etiqueta
const COLOR_NIVEL = { BAJO: "#3dbf91", MODERADO: "#fbb315", ALTO: "#f18a59", URGENTE: "#dc3c3d" };
const PILDORA = {
  BAJO: "bg-menta-50 text-menta-800 border-menta-200",
  MODERADO: "bg-amber-50 text-amber-800 border-amber-200",
  ALTO: "bg-orange-50 text-orange-800 border-orange-200",
  URGENTE: "bg-red-50 text-red-800 border-red-200",
};
const SERIE = "#1f9e74"; // menta-600
const EJE = { stroke: "#64748b", fontSize: 11, tickLine: false };
const TOOLTIP = { contentStyle: { background: "#ffffff", border: "1px solid #bfe9d8", borderRadius: 8, fontSize: 12, color: "#1e293b" }, cursor: { fill: "#dff5ec" } };
const GRID = "#e3f2ec";
const ETIQUETA = "#334155";
const ICONO_MENU = { dashboard: LayoutDashboard, registros: Table2 };
const SIN_FILTROS = { desde: "", hasta: "", riesgo: "", sexo: "" };

const etiqueta = (campo, v) => flow[campo].options.find((o) => o.value === v)?.label ?? v;
const fechaLocal = (iso) => new Date(iso).toLocaleDateString("sv"); // YYYY-MM-DD en hora local
const fechaCorta = (iso) => new Date(iso).toLocaleString([], { dateStyle: "short", timeStyle: "short" });
const pct = (n, d) => (d ? `${Math.round((n / d) * 100)}%` : "–");

const VolverAlChat = ({ className = "" }) => (
  <a href="#" className={`inline-flex items-center gap-1.5 text-sm text-menta-700 hover:text-menta-800 ${className}`}>
    <ArrowLeft size={16} /> Volver al chat
  </a>
);

const Logo = () => (
  <div className="flex items-center gap-2.5">
    <div className="h-9 w-9 rounded-xl bg-menta-700 flex items-center justify-center shadow-sm">
      <Activity className="text-white" size={18} />
    </div>
    <div className="leading-tight">
      <p className="text-sm font-semibold text-slate-800">Tyroidbot</p>
      <p className="text-[11px] text-slate-500">Panel de datos</p>
    </div>
  </div>
);

const Pildora = ({ riesgo }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${PILDORA[riesgo]}`}>
    <span className="h-1.5 w-1.5 rounded-full" style={{ background: COLOR_NIVEL[riesgo] }} />
    {nombreRiesgo(riesgo)}
  </span>
);

function Login({ onToken }) {
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e) => {
    e.preventDefault();
    setError("");
    setEnviando(true);
    try {
      onToken(await login(usuario, password));
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  };
  const input = "mt-1.5 w-full rounded-xl bg-white border border-menta-200 px-3.5 py-2.5 text-base sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-menta-500/40 focus:border-menta-500";
  return (
    <div className="min-h-dvh bg-menta-50 flex flex-col items-center justify-center p-4">
      <form onSubmit={enviar} className="w-full max-w-sm space-y-4 rounded-3xl border border-menta-100 bg-white p-6 sm:p-8 shadow-xl shadow-menta-200/40">
        <Logo />
        <div>
          <h1 className="text-xl font-semibold text-slate-800">Iniciar sesión</h1>
          <p className="text-sm text-slate-500">Acceso solo para personal autorizado.</p>
        </div>
        <label className="block text-sm text-slate-600">Usuario o correo
          <input type="text" required autoCapitalize="none" autoComplete="username" value={usuario} onChange={(e) => setUsuario(e.target.value)} className={input} />
        </label>
        <label className="block text-sm text-slate-600">Contraseña
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
        </label>
        {error && <p role="alert" className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <button disabled={enviando} className="w-full rounded-xl bg-menta-700 hover:bg-menta-800 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60">
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
      <VolverAlChat className="mt-6" />
    </div>
  );
}

function Tarjeta({ titulo, valor, detalle, icono, tono = "menta", className = "" }) {
  const Icono = icono;
  const tonos = { menta: "bg-menta-50 text-menta-700", rojo: "bg-red-50 text-red-600", ambar: "bg-amber-50 text-amber-600", azul: "bg-sky-50 text-sky-700" };
  return (
    <div className={`rounded-2xl border border-menta-100 bg-white p-4 shadow-sm ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{titulo}</p>
        <span className={`rounded-lg p-1.5 ${tonos[tono]}`}><Icono size={16} /></span>
      </div>
      <p className="text-2xl sm:text-3xl font-semibold text-slate-800 mt-1 tabular-nums">{valor}</p>
      {detalle && <p className="text-xs text-slate-500 mt-0.5">{detalle}</p>}
    </div>
  );
}

function Panel({ titulo, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-menta-100 bg-white p-4 sm:p-5 shadow-sm ${className}`}>
      <h2 className="text-sm font-semibold text-slate-700 mb-3">{titulo}</h2>
      {children}
    </section>
  );
}

function BotonIcono({ onClick, etiqueta: texto, icono, primario, disabled, girando }) {
  const Icono = icono;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={texto}
      title={texto}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl h-10 px-3 text-sm font-medium transition-colors disabled:opacity-50 ${
        primario ? "bg-menta-700 hover:bg-menta-800 text-white" : "bg-white border border-menta-200 text-slate-700 hover:border-menta-500"
      }`}
    >
      <Icono size={16} className={girando ? "animate-spin" : ""} />
      <span className="hidden sm:inline">{texto}</span>
    </button>
  );
}

export default function Admin() {
  const [token, setToken] = useState(tokenGuardado);
  const [filas, setFilas] = useState(null);
  const [menus, setMenus] = useState([]);
  const [pagina, setPagina] = useState(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [actualizado, setActualizado] = useState(null);
  const [verFiltros, setVerFiltros] = useState(false);
  const [buscar, setBuscar] = useState("");
  const [f, setF] = useState(SIN_FILTROS);

  const salir = () => {
    cerrarSesion();
    setToken(null);
    setFilas(null);
    setMenus([]);
    setPagina(null);
  };

  const actualizar = () => {
    setCargando(true);
    cargar();
  };

  const cargar = () => {
    Promise.all([misMenus(token), cargarRegistros(token)])
      .then(([m, r]) => {
        setError("");
        setMenus(m);
        setPagina((p) => p ?? m.find((x) => x.tipo === "pagina")?.menu ?? null);
        setFilas(r);
        setActualizado(new Date());
      })
      .catch((e) => {
        if (e instanceof SesionVencida) salir();
        setError(e.message);
      })
      .finally(() => setCargando(false));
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
      <div className="min-h-dvh bg-menta-50 p-8 space-y-3">
        <VolverAlChat />
        <p className="text-slate-600">Falta configurar Supabase en <code>.env.local</code> (ver README).</p>
      </div>
    );
  if (!token) return <Login onToken={setToken} />;

  const exportar = () =>
    exportarExcel(datos.exportables, [
      { indicador: "Visitas", valor: datos.visitas },
      { indicador: "Aceptaron consentimiento", valor: datos.aceptaron },
      ...datos.porNivel.map((x) => ({ indicador: `Sospecha ${x.label}`, valor: x.n })),
      { indicador: "Con exámenes de laboratorio", valor: datos.conLabs },
      { indicador: "Edad promedio", valor: datos.edadProm },
      { indicador: "Filtros", valor: JSON.stringify(f) },
    ]);

  // Búsqueda por código: "PACIENTE 0012", "0012" o "12" encuentran al mismo paciente
  const q = buscar.trim().toLowerCase();
  const lista = !datos || !q ? datos?.completos ?? [] : datos.completos.filter((r) =>
    /^\d+$/.test(q) ? r.numero === Number(q) : (r.codigo ?? "").toLowerCase().includes(q)
  );

  const puede = (codigo) => menus.some((m) => m.menu === codigo);
  const paginas = menus.filter((m) => m.tipo === "pagina");
  const modulos = [...new Set(paginas.map((m) => m.modulo_nombre))];
  const tituloPagina = paginas.find((m) => m.menu === pagina)?.menu_nombre ?? "Panel";
  const filtrosActivos = Object.values(f).filter(Boolean).length;
  const campo = "w-full rounded-xl bg-white border border-menta-200 px-3 h-10 text-base sm:text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-menta-500/40";

  const navItem = (m, movil) => {
    const Icono = ICONO_MENU[m.menu] ?? ClipboardList;
    const activo = pagina === m.menu;
    return (
      <button
        key={m.menu}
        onClick={() => setPagina(m.menu)}
        aria-current={activo ? "page" : undefined}
        className={
          movil
            ? `flex-1 inline-flex items-center justify-center gap-2 rounded-xl h-10 text-sm font-medium transition-colors ${activo ? "bg-menta-700 text-white" : "text-slate-600"}`
            : `w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${activo ? "bg-menta-100 text-menta-800" : "text-slate-600 hover:bg-menta-50 hover:text-menta-800"}`
        }
      >
        <Icono size={18} /> {m.menu_nombre}
      </button>
    );
  };

  return (
    <div className="min-h-dvh bg-menta-50 text-slate-700 lg:flex">
      {/* ===== Barra lateral (computador) ===== */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 h-dvh sticky top-0 border-r border-menta-100 bg-white p-5">
        <Logo />
        <nav className="mt-8 flex-1 space-y-6" aria-label="Menú del panel">
          {modulos.map((mod) => (
            <div key={mod}>
              <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{mod}</p>
              <div className="space-y-1">{paginas.filter((m) => m.modulo_nombre === mod).map((m) => navItem(m, false))}</div>
            </div>
          ))}
        </nav>
        <div className="space-y-3 border-t border-menta-100 pt-4">
          <VolverAlChat />
          <button onClick={salir} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-rose-700">
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        {/* ===== Barra superior ===== */}
        <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-menta-100">
          <div className="flex items-center justify-between gap-2 px-4 sm:px-6 h-16">
            <div className="lg:hidden"><Logo /></div>
            <div className="hidden lg:block">
              <h1 className="text-lg font-semibold text-slate-800">{tituloPagina}</h1>
              {actualizado && <p className="text-xs text-slate-500">Actualizado {actualizado.toLocaleTimeString([], { timeStyle: "short" })}</p>}
            </div>
            <div className="flex items-center gap-2">
              <BotonIcono onClick={actualizar} etiqueta="Actualizar" icono={RefreshCw} girando={cargando} disabled={cargando} />
              {puede("exportar") && <BotonIcono onClick={exportar} etiqueta="Exportar a Excel" icono={FileSpreadsheet} primario disabled={!datos} />}
              <span className="lg:hidden"><BotonIcono onClick={salir} etiqueta="Salir" icono={LogOut} /></span>
            </div>
          </div>
          {/* Pestañas (celular) */}
          {paginas.length > 1 && (
            <nav className="lg:hidden flex gap-1 px-4 pb-3" aria-label="Menú del panel">
              {paginas.map((m) => navItem(m, true))}
            </nav>
          )}
        </header>

        <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-4 sm:space-y-5">
          <div className="lg:hidden flex items-center justify-between">
            <VolverAlChat />
            {actualizado && <p className="text-xs text-slate-500">Actualizado {actualizado.toLocaleTimeString([], { timeStyle: "short" })}</p>}
          </div>

          {/* ===== Filtros: plegables en celular, siempre visibles en computador ===== */}
          <section className="rounded-2xl border border-menta-100 bg-white shadow-sm">
            <button
              onClick={() => setVerFiltros(!verFiltros)}
              aria-expanded={verFiltros}
              className="sm:hidden w-full flex items-center justify-between px-4 h-12 text-sm font-medium text-slate-700"
            >
              <span className="inline-flex items-center gap-2"><SlidersHorizontal size={16} /> Filtros</span>
              {filtrosActivos > 0 && <span className="rounded-full bg-menta-700 text-white text-xs px-2 py-0.5">{filtrosActivos}</span>}
            </button>
            <div className={`${verFiltros ? "grid" : "hidden"} sm:grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] items-end gap-3 p-4 pt-0 sm:pt-4 text-xs font-medium text-slate-500`}>
              <label className="flex flex-col gap-1.5">Desde<input type="date" className={campo} value={f.desde} onChange={(e) => setF({ ...f, desde: e.target.value })} /></label>
              <label className="flex flex-col gap-1.5">Hasta<input type="date" className={campo} value={f.hasta} onChange={(e) => setF({ ...f, hasta: e.target.value })} /></label>
              <label className="flex flex-col gap-1.5">Sospecha
                <select className={campo} value={f.riesgo} onChange={(e) => setF({ ...f, riesgo: e.target.value })}>
                  <option value="">Todas</option>
                  {NIVELES.map((x) => <option key={x} value={x}>{nombreRiesgo(x)}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">Sexo
                <select className={campo} value={f.sexo} onChange={(e) => setF({ ...f, sexo: e.target.value })}>
                  <option value="">Todos</option><option value="mujer">Mujer</option><option value="hombre">Hombre</option>
                </select>
              </label>
              {filtrosActivos > 0 && (
                <button onClick={() => setF(SIN_FILTROS)} className="col-span-2 sm:col-span-4 lg:col-span-1 inline-flex items-center justify-center gap-1 h-10 px-3 rounded-xl text-sm text-menta-700 hover:bg-menta-50">
                  <X size={14} /> Limpiar
                </button>
              )}
            </div>
          </section>

          {error && <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">{error}</p>}

          {!datos ? (
            !error && <p className="text-sm text-slate-500 py-10 text-center">Cargando datos…</p>
          ) : pagina === "dashboard" ? (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <Tarjeta titulo="Visitas" valor={datos.visitas} icono={Users} />
                <Tarjeta titulo="Aceptaron" valor={datos.aceptaron} detalle={`${pct(datos.aceptaron, datos.visitas)} de las visitas`} icono={CheckCircle2} />
                <Tarjeta titulo="Sospecha alta o urgente" valor={datos.altos} detalle={`${pct(datos.altos, datos.n)} de ${datos.n} evaluados`} icono={AlertTriangle} tono="rojo" />
                <Tarjeta titulo="Traían exámenes" valor={datos.conLabs} detalle={`${pct(datos.conLabs, datos.n)} de los evaluados`} icono={FlaskConical} tono="azul" />
                <Tarjeta titulo="Edad promedio" valor={datos.edadProm} detalle="años" icono={CalendarDays} tono="ambar" className="col-span-2 lg:col-span-1" />
              </div>

              <div className="grid lg:grid-cols-2 gap-4 sm:gap-5">
                <Panel titulo="Nivel de sospecha">
                  <ResponsiveContainer width="100%" height={230}>
                    <BarChart data={datos.porNivel} margin={{ top: 20, right: 4, left: -24, bottom: 0 }} barCategoryGap="22%">
                      <CartesianGrid vertical={false} stroke={GRID} />
                      <XAxis dataKey="label" {...EJE} interval={0} />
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
                  <ResponsiveContainer width="100%" height={230}>
                    <BarChart data={datos.porDia} margin={{ top: 20, right: 4, left: -24, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke={GRID} />
                      <XAxis dataKey="dia" {...EJE} tickFormatter={(d) => d.slice(5)} minTickGap={12} />
                      <YAxis allowDecimals={false} {...EJE} axisLine={false} />
                      <Tooltip {...TOOLTIP} formatter={(v) => [v, "Visitas"]} />
                      <Bar dataKey="visitas" fill={SERIE} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Panel>
              </div>

              {/* Barras en HTML: los nombres largos se ajustan solos en celular */}
              <Panel titulo={`Síntomas más frecuentes · % de ${datos.n} evaluados`}>
                {datos.sintomas.length === 0 ? (
                  <p className="text-sm text-slate-500">Sin datos.</p>
                ) : (
                  <ul className="space-y-3">
                    {datos.sintomas.map((s) => (
                      <li key={s.label} className="grid sm:grid-cols-[minmax(0,16rem)_1fr] items-center gap-x-4 gap-y-1" title={`${s.n} personas`}>
                        <span className="text-sm text-slate-600 sm:text-right">{s.label}</span>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-3 rounded-full bg-menta-50">
                            <div className="h-full rounded-full bg-menta-600" style={{ width: `${s.pct}%` }} />
                          </div>
                          <span className="w-10 text-right text-xs font-medium text-slate-600 tabular-nums">{s.pct}%</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </>
          ) : pagina === "registros" ? (
            <Panel titulo={`Registros · ${lista.length}`}>
              <label className="relative block mb-4 sm:max-w-xs">
                <span className="sr-only">Buscar paciente</span>
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={buscar}
                  onChange={(e) => setBuscar(e.target.value)}
                  placeholder="Buscar código, p. ej. 12"
                  className="w-full rounded-xl bg-white border border-menta-200 pl-9 pr-3 h-10 text-base sm:text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-menta-500/40"
                />
              </label>
              {lista.length === 0 && <p className="text-sm text-slate-500">No hay registros con estos filtros.</p>}

              {/* Tarjetas (celular) */}
              <ul className="md:hidden space-y-3">
                {lista.slice(0, 300).map((r) => (
                  <li key={r.id} className="rounded-xl border border-menta-100 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-menta-800 tabular-nums">{r.codigo ?? "Sin código"}</span>
                      <Pildora riesgo={r.riesgo} />
                    </div>
                    <p className="mt-1 text-sm text-slate-800"><span className="capitalize">{r.sexo}</span> · {r.edad} años <span className="text-xs text-slate-500">· {fechaCorta(r.created_at)}</span></p>
                    <dl className="mt-2 grid grid-cols-4 gap-2 text-xs">
                      {[["Puntaje", r.puntaje_wayne], ["TSH", r.tsh ?? "–"], ["fT4", r.ft4 ?? "–"], ["Síntomas", (r.sintomas ?? []).length]].map(([k, v]) => (
                        <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-medium text-slate-700 tabular-nums">{v}</dd></div>
                      ))}
                    </dl>
                    {(r.alarmas ?? []).length > 0 && (
                      <p className="mt-2 rounded-lg bg-red-50 px-2 py-1 text-xs text-red-800">⚠ {r.alarmas.map((a) => etiqueta("alarmas", a)).join("; ")}</p>
                    )}
                  </li>
                ))}
              </ul>

              {/* Tabla (computador) */}
              <div className="hidden md:block overflow-auto max-h-[65vh] -mx-5 px-5">
                <table className="w-full text-sm">
                  <thead className="text-xs text-slate-500 text-left sticky top-0 bg-white">
                    <tr>{["Paciente", "Fecha", "Sexo", "Edad", "Puntaje", "Sospecha", "TSH", "fT4", "Síntomas", "Alarmas"].map((h) => <th key={h} className="py-2.5 pr-4 font-medium border-b border-menta-100">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {lista.slice(0, 300).map((r) => (
                      <tr key={r.id} className="border-b border-menta-50 hover:bg-menta-50/60">
                        <td className="py-2.5 pr-4 whitespace-nowrap font-semibold text-menta-800 tabular-nums">{r.codigo ?? "–"}</td>
                        <td className="pr-4 whitespace-nowrap text-slate-600">{fechaCorta(r.created_at)}</td>
                        <td className="pr-4 capitalize">{r.sexo}</td>
                        <td className="pr-4 tabular-nums">{r.edad}</td>
                        <td className="pr-4 tabular-nums">{r.puntaje_wayne}</td>
                        <td className="pr-4"><Pildora riesgo={r.riesgo} /></td>
                        <td className="pr-4 tabular-nums">{r.tsh ?? "–"}</td>
                        <td className="pr-4 tabular-nums">{r.ft4 ?? "–"}</td>
                        <td className="pr-4 tabular-nums">{(r.sintomas ?? []).length}</td>
                        <td className="pr-4 text-xs">{(r.alarmas ?? []).length ? <span className="text-red-700">{r.alarmas.map((a) => etiqueta("alarmas", a)).join("; ")}</span> : "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {lista.length > 300 && (
                <p className="text-xs text-slate-500 mt-3">Mostrando 300 de {lista.length}. El Excel incluye todos.</p>
              )}
            </Panel>
          ) : (
            <p className="text-sm text-slate-500">Selecciona una opción del menú.</p>
          )}
        </main>
      </div>
    </div>
  );
}
