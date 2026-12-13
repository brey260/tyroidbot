import { useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Siren, Minus, Plus } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { nombreRiesgo } from "../data/evaluacion";

const ESTILOS = {
  BAJO: { color: "bg-menta-500", ancho: "25%", badge: "bg-menta-50 text-menta-800 border-menta-300", border: "border-menta-200", icon: CheckCircle2, iconColor: "text-menta-700" },
  MODERADO: { color: "bg-amber-400", ancho: "55%", badge: "bg-amber-50 text-amber-800 border-amber-300", border: "border-amber-200", icon: Info, iconColor: "text-amber-600" },
  ALTO: { color: "bg-orange-500", ancho: "80%", badge: "bg-orange-50 text-orange-800 border-orange-300", border: "border-orange-200", icon: AlertTriangle, iconColor: "text-orange-600" },
  URGENTE: { color: "bg-red-600", ancho: "100%", badge: "bg-red-50 text-red-800 border-red-300", border: "border-red-300", icon: Siren, iconColor: "text-red-600" },
};
const COLOR_ESTADO = { bajo: "text-sky-700", normal: "text-menta-700", alto: "text-red-700" };

export default function ResultCard({ summary }) {
  const [expanded, setExpanded] = useState(true);
  if (!summary) return null;

  const { riesgo, wayne, sintomasTexto, labs, alarmas, answers } = summary;
  const style = ESTILOS[riesgo];
  const Icon = style.icon;

  return (
    <div className={`rounded-2xl border ${style.border} bg-white px-4 py-4 sm:p-5 shadow-xl shadow-menta-200/40 max-h-[45vh] overflow-y-auto`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon className={style.iconColor} size={18} />
          <p className="text-sm font-semibold text-slate-800">Resultado orientativo</p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-wide ${style.badge}`}>
          Sospecha {nombreRiesgo(riesgo)}
        </span>
        <button
          onClick={() => setExpanded(!expanded)}
          aria-label={expanded ? "Contraer" : "Expandir"}
          className="text-menta-700 hover:text-menta-800 transition"
        >
          {expanded ? <Minus size={20} /> : <Plus size={20} />}
        </button>
      </div>

      {riesgo === "URGENTE" && (
        <div className="rounded-lg bg-red-50 border border-red-300 p-2 mb-2 text-xs text-red-800" role="alert">
          <p className="font-semibold">Busca atención de urgencias ahora.</p>
          <ul className="list-disc ml-4">{alarmas.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="w-full h-2 rounded-full bg-menta-100 overflow-hidden mb-3 mt-2">
              <div className={`${style.color} h-full`} style={{ width: style.ancho }} />
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-600 mb-3">
              <div><p className="text-slate-8000">Sexo</p><p className="font-medium">{answers.sexo}</p></div>
              <div><p className="text-slate-8000">Edad</p><p className="font-medium">{answers.edad}</p></div>
              <div><p className="text-slate-8000">Puntaje síntomas</p><p className="font-medium">{wayne}</p></div>
            </div>

            <p className="text-[11px] text-slate-600 mb-3">{sintomasTexto}</p>

            {labs && (
              <div className="mb-2">
                <p className="text-xs font-semibold text-slate-700 mb-1">Laboratorios</p>
                <ul className="text-[11px] text-slate-600 space-y-0.5 mb-1">
                  {labs.valores.map((v) => (
                    <li key={v.id}>
                      {v.label}: <span className={`font-semibold ${COLOR_ESTADO[v.estado]}`}>{v.valor} ({v.estado})</span>{" "}
                      <span className="text-slate-8000">ref. aprox. {v.min}–{v.max} {v.unidad}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] text-slate-600">{labs.patron}</p>
              </div>
            )}

            <p className="text-[10px] text-slate-8000 mt-2">
              Rangos aproximados: usa los de tu laboratorio. Este resultado no reemplaza una consulta médica.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
