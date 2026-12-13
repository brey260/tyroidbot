import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, Stethoscope, Loader2, Send, RotateCcw, FileDown } from "lucide-react";
import jsPDF from "jspdf";
import MessageBubble from "./MessageBubble";
import OptionButtons from "./OptionButtons";
import ResultCard from "./ResultCard";
import { flow, INICIO, OMITIR } from "../data/flow";
import { evaluar, resumenTexto } from "../data/evaluacion";
import { guardarRegistro, nuevoIdSesion } from "../lib/registro";

// Siguiente paso, saltando los que no aplican (when === false)
function siguientePaso(step, value, answers) {
  let id = typeof step.next === "function" ? step.next(value, answers) : step.next;
  while (id && flow[id].when && !flow[id].when(answers)) id = flow[id].next;
  return id;
}

const primerMensaje = () => [{ id: `bot-${Date.now()}`, from: "bot", text: flow[INICIO].message }];

export default function Chat() {
  const [messages, setMessages] = useState(primerMensaje);
  const [currentStepId, setCurrentStepId] = useState(INICIO);
  const [userInput, setUserInput] = useState("");
  const [inputError, setInputError] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [answers, setAnswers] = useState({});
  const [selected, setSelected] = useState([]);
  const [summary, setSummary] = useState(null);
  const [idInicial] = useState(nuevoIdSesion);
  const sesion = useRef(idInicial);
  const messagesEndRef = useRef(null);

  const currentStep = flow[currentStepId];

  const iniciarChat = () => {
    sesion.current = nuevoIdSesion();
    setMessages(primerMensaje());
    setCurrentStepId(INICIO);
    setUserInput("");
    setInputError("");
    setIsTyping(false);
    setSelected([]);
    setSummary(null);
    setAnswers({});
  };

  useEffect(() => {
    guardarRegistro(); // reintenta registros que quedaron pendientes
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isTyping]);

  const sendBotMessageForStep = (stepId, snapshot) => {
    const step = flow[stepId];
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      let text = step.message;

      if (step.type === "final") {
        const ev = evaluar(snapshot);
        text = resumenTexto(ev);
        setSummary({ ...ev, answers: snapshot, createdAt: new Date() });
        guardarRegistro({
          id: sesion.current,
          ...snapshot,
          puntaje_wayne: ev.wayne,
          riesgo: ev.riesgo,
          patron_lab: ev.labs?.patron ?? null,
        });
      } else if (step.type === "end") {
        // Sin consentimiento: solo se cuenta la visita, ningún dato personal
        guardarRegistro({ id: sesion.current, consentimiento: "no" });
      }

      setMessages((prev) => [...prev, { id: `bot-${step.id}-${Date.now()}`, from: "bot", text }]);
      setCurrentStepId(step.id);
    }, 500);
  };

  const handleUserMessage = (displayText, value) => {
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, from: "user", text: displayText }]);
    const updated = { ...answers, [currentStep.id]: value };
    setAnswers(updated);
    setUserInput("");
    setInputError("");
    const nextId = siguientePaso(currentStep, value, updated);
    if (nextId) sendBotMessageForStep(nextId, updated);
  };

  /* ---------- HANDLERS DE UI ---------- */

  const handleSubmit = (e) => {
    e.preventDefault();
    const texto = userInput.trim();
    if (!texto) return;
    const res = currentStep.parse ? currentStep.parse(texto) : { value: texto };
    if (res.error) return setInputError(res.error);
    handleUserMessage(texto, res.value);
  };

  const handleOptionChoice = (value) => {
    const label = currentStep.options.find((o) => o.value === value)?.label ?? value;
    handleUserMessage(label, value === OMITIR ? null : value);
  };

  const handleToggle = (value) =>
    setSelected((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));

  const handleSubmitMulti = () => {
    const labels = currentStep.options.filter((o) => selected.includes(o.value)).map((o) => o.label);
    handleUserMessage(labels.length ? labels.join(", ") : "Ninguno", selected);
    setSelected([]);
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF();
    let y = 15;
    const escribir = (texto, size = 10) => {
      doc.setFontSize(size);
      const lineas = doc.splitTextToSize(texto, 190);
      const alto = size * 0.5;
      lineas.forEach((l) => {
        if (y > 280) {
          doc.addPage();
          y = 15;
        }
        doc.text(l, 10, y);
        y += alto;
      });
      y += 2;
    };

    const a = summary.answers;
    escribir("Resultado orientativo - Asistente de Hipertiroidismo", 14);
    escribir(`Fecha: ${summary.createdAt.toLocaleString()}   Código: ${sesion.current}`);
    escribir(`Sexo: ${a.sexo}   Edad: ${a.edad}   Antecedentes familiares: ${a.antecedentes}`);
    if (summary.labs) {
      escribir("Valores registrados:");
      summary.labs.valores.forEach((v) =>
        escribir(`• ${v.label}: ${v.valor} ${v.unidad} (ref. aprox. ${v.min} - ${v.max}) - ${v.estado}`)
      );
    }
    escribir(resumenTexto(summary));
    doc.save("resultado_hipertiroidismo.pdf");
  };

  const tipo = currentStep?.type;
  const terminado = tipo === "final" || tipo === "end";

  /* ---------- RENDER ---------- */

  return (
    <div className="flex flex-col h-screen w-full bg-menta-50 overflow-hidden">
      {/* HEADER */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-menta-100 bg-white/95">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-2xl bg-menta-100 border border-menta-300 flex items-center justify-center">
            <Activity className="text-menta-700" size={18} />
          </div>
          <div className="flex flex-col">
            <span className="text-sm sm:text-base font-semibold text-slate-800">Asistente de Hipertiroidismo</span>
            <span className="text-[11px] text-slate-500">Herramienta de apoyo — No reemplaza una consulta médica</span>
          </div>
        </div>
        <a
          href="#admin"
          title="Panel de administración"
          aria-label="Panel de administración"
          className="rounded-full p-2 text-slate-500 hover:text-menta-700 hover:bg-menta-50 transition-colors"
        >
          <Stethoscope size={20} />
        </a>
      </div>

      {/* MENSAJES */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-3 sm:py-4 bg-menta-50">
        <div className="max-w-3xl mx-auto">
          {messages.map((msg) => (
            <MessageBubble key={msg.id} from={msg.from} text={msg.text} />
          ))}

          <AnimatePresence>
            {isTyping && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="flex justify-start mb-3"
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-menta-300 bg-menta-50 text-menta-700 text-xs">
                    <Loader2 className="animate-spin" size={16} />
                  </div>
                  <div className="px-3 py-2 rounded-2xl bg-white border border-menta-200 text-xs text-slate-600">
                    Analizando tus respuestas…
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {!isTyping && currentStep?.options && (tipo === "choice" || tipo === "input") && (
            <OptionButtons options={currentStep.options} selectedValues={[]} onClick={handleOptionChoice} />
          )}

          {!isTyping && tipo === "multi-choice" && (
            <OptionButtons options={currentStep.options} multiSelect selectedValues={selected} onClick={handleToggle} />
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* BARRA INFERIOR */}
      <div className="border-t border-menta-100 bg-white/95 backdrop-blur px-3 sm:px-4 py-2 sm:py-3">
        <div className="max-w-3xl mx-auto space-y-2">
          {terminado ? (
            <>
              <ResultCard summary={summary} />
              <div className="flex gap-2 mt-2">
                {summary && (
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center gap-2 rounded-full bg-menta-700 hover:bg-menta-800 text-white text-xs sm:text-sm font-medium px-3 sm:px-4 py-1.5 transition-colors"
                  >
                    <FileDown size={14} />
                    Descargar PDF para mi médico
                  </button>
                )}
                <button
                  type="button"
                  onClick={iniciarChat}
                  className="inline-flex items-center gap-2 rounded-full border border-menta-200 bg-white text-slate-700 text-xs sm:text-sm font-medium px-3 sm:px-4 py-1.5 hover:border-menta-500 hover:text-menta-800 transition-colors"
                >
                  <RotateCcw size={14} />
                  Reiniciar
                </button>
              </div>
            </>
          ) : tipo === "multi-choice" ? (
            <button
              type="button"
              onClick={handleSubmitMulti}
              disabled={isTyping}
              className="inline-flex items-center justify-center w-full sm:w-auto rounded-full bg-menta-700 hover:bg-menta-800 text-white text-xs sm:text-sm font-semibold px-4 py-2 transition-colors disabled:opacity-60"
            >
              <Send size={14} className="mr-1.5" />
              {selected.length ? `Confirmar (${selected.length})` : "Ninguno, continuar"}
            </button>
          ) : tipo === "input" ? (
            <form onSubmit={handleSubmit} className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  autoFocus
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  disabled={isTyping}
                  aria-invalid={!!inputError}
                  aria-label="Tu respuesta"
                  className="flex-1 rounded-2xl bg-white border border-menta-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-8000 focus:outline-none focus:ring-2 focus:ring-menta-500/50 focus:border-menta-500"
                  placeholder="Escribe el número aquí..."
                />
                <button
                  type="submit"
                  aria-label="Enviar"
                  disabled={isTyping || !userInput.trim()}
                  className="inline-flex items-center justify-center rounded-2xl bg-menta-700 hover:bg-menta-800 text-white p-2.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send size={16} />
                </button>
              </div>
              {inputError && <p className="text-xs text-rose-700" role="alert">{inputError}</p>}
            </form>
          ) : (
            <p className="text-[11px] sm:text-xs text-slate-8000 text-center">Selecciona una de las opciones para continuar.</p>
          )}
        </div>
      </div>
    </div>
  );
}
