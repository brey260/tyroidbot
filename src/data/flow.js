import { ALARMAS, parseNumero } from "./evaluacion";

// Cada id de paso = nombre de columna en la tabla "registros" (ver supabase.sql).
// next: id fijo o función (valor, respuestas) => id. when: si devuelve false, el paso se salta.
// Para "input": parse(texto) => { value } o { error }. Opción OMITIR guarda null.
export const INICIO = "consentimiento";
export const OMITIR = "omitir";

const omitir = (label) => [{ value: OMITIR, label }];

const numero = (min, max, error) => (t) => {
  const n = parseNumero(t);
  return n == null || n < min || n > max ? { error } : { value: n };
};

const lab = (id, message, next, convertir = (n) => n) => ({
  id,
  type: "input",
  message,
  options: omitir("No lo tengo"),
  parse: (t) => {
    const n = parseNumero(t);
    return n == null || n < 0 ? { error: "Escribe solo el número, por ejemplo 0,05" } : { value: convertir(n) };
  },
  next,
});

export const flow = {
  consentimiento: {
    id: "consentimiento",
    type: "choice",
    message:
      "Hola, soy un asistente de orientación para reconocer señales de hipertiroidismo (tiroides hiperactiva).\n\n" +
      "Antes de empezar:\n" +
      "• Esto NO es un diagnóstico ni reemplaza a un médico.\n" +
      "• Tus respuestas se guardan de forma anónima (sin nombre ni documento) con fines estadísticos y de investigación.\n" +
      "• Puedes dejar de responder cuando quieras.\n\n" +
      "¿Aceptas y deseas continuar?",
    options: [
      { value: "si", label: "Sí, acepto y deseo continuar" },
      { value: "no", label: "No, gracias" },
    ],
    next: (v) => (v === "si" ? "sexo" : "fin_sin_consentimiento"),
  },

  fin_sin_consentimiento: {
    id: "fin_sin_consentimiento",
    type: "end",
    message:
      "Entendido, no guardaremos ninguna respuesta tuya.\n\nSi tienes palpitaciones, pérdida de peso sin explicación, temblor o intolerancia al calor, consulta a un médico y pide un examen de TSH.",
  },

  sexo: {
    id: "sexo",
    type: "choice",
    message: "¿Cuál es tu sexo biológico? (lo pregunto porque en las mujeres el hipertiroidismo es entre 5 y 10 veces más frecuente)",
    options: [
      { value: "mujer", label: "Mujer" },
      { value: "hombre", label: "Hombre" },
    ],
    next: "edad",
  },

  edad: {
    id: "edad",
    type: "input",
    message: "¿Cuántos años tienes?",
    parse: (t) => {
      const n = Number(t.trim());
      return Number.isInteger(n) && n >= 1 && n <= 110 ? { value: n } : { error: "Escribe tu edad en años, por ejemplo 34" };
    },
    next: "embarazo",
  },

  embarazo: {
    id: "embarazo",
    type: "choice",
    when: (a) => a.sexo === "mujer" && a.edad >= 12 && a.edad <= 55,
    message: "¿Estás embarazada o tuviste un parto en los últimos 12 meses?",
    options: [
      { value: "embarazo", label: "Estoy embarazada" },
      { value: "posparto", label: "Tuve un parto hace menos de 1 año" },
      { value: "no", label: "No" },
    ],
    next: "antecedentes",
  },

  antecedentes: {
    id: "antecedentes",
    type: "choice",
    message: "¿Alguien de tu familia directa (padres, hermanos, hijos) tiene una enfermedad de la tiroides?",
    options: [
      { value: "si", label: "Sí" },
      { value: "no", label: "No" },
      { value: "nose", label: "No lo sé" },
    ],
    next: "diagnostico",
  },

  diagnostico: {
    id: "diagnostico",
    type: "choice",
    message: "¿Algún médico te ha diagnosticado antes un problema de tiroides?",
    options: [
      { value: "no", label: "No" },
      { value: "hiper", label: "Hipertiroidismo / Graves" },
      { value: "hipo", label: "Hipotiroidismo" },
      { value: "nodulos", label: "Nódulos o bocio" },
      { value: "otro", label: "Otro / no recuerdo" },
    ],
    next: "medicamentos",
  },

  medicamentos: {
    id: "medicamentos",
    type: "multi-choice",
    message: "¿Tomas alguno de estos? (algunos alteran la tiroides o los exámenes). Si ninguno, solo confirma.",
    options: [
      { value: "levotiroxina", label: "Levotiroxina (Eutirox, Synthroid…)" },
      { value: "antitiroideos", label: "Metimazol o propiltiouracilo" },
      { value: "amiodarona", label: "Amiodarona" },
      { value: "litio", label: "Litio" },
      { value: "corticoides", label: "Corticoides (prednisona…)" },
      { value: "biotina", label: "Biotina o suplementos para cabello/uñas" },
      { value: "yodo", label: "Yodo, algas o productos \"para la tiroides\"" },
    ],
    next: "sintomas",
  },

  sintomas: {
    id: "sintomas",
    type: "multi-choice",
    message: "En las últimas semanas, ¿qué de esto te ha pasado? Marca todo lo que aplique (o ninguno).",
    options: [
      { value: "palpitaciones", label: "Palpitaciones o corazón acelerado" },
      { value: "nerviosismo", label: "Nerviosismo, irritabilidad o ansiedad" },
      { value: "sudoracion", label: "Sudo más de lo normal" },
      { value: "temblor", label: "Temblor fino en las manos" },
      { value: "manos_calientes", label: "Manos calientes" },
      { value: "manos_humedas", label: "Manos húmedas" },
      { value: "cansancio", label: "Cansancio o fatiga fácil" },
      { value: "disnea", label: "Me falta el aire al hacer esfuerzos" },
      { value: "ojos", label: "Ojos más saltones, mirada fija o irritados" },
      { value: "bocio", label: "Bulto o hinchazón al frente del cuello" },
      { value: "arritmia", label: "Me han dicho que tengo arritmia / fibrilación auricular" },
      { value: "insomnio", label: "Me cuesta dormir" },
      { value: "diarrea", label: "Voy al baño (heces) más seguido" },
      { value: "debilidad", label: "Debilidad en piernas (p. ej. subir escaleras)" },
      { value: "menstruacion", label: "Menstruaciones más escasas o irregulares" },
      { value: "cabello", label: "Caída de cabello" },
    ],
    next: "calor",
  },

  calor: {
    id: "calor",
    type: "choice",
    message: "¿Cómo te sientes con la temperatura?",
    options: [
      { value: "frio", label: "Me molesta mucho el calor, prefiero el frío" },
      { value: "calor", label: "Me molesta el frío, prefiero el calor" },
      { value: "igual", label: "Me da igual" },
    ],
    next: "peso",
  },

  peso: {
    id: "peso",
    type: "choice",
    message: "En los últimos meses tu peso…",
    options: [
      { value: "bajo", label: "Bajó sin que me lo propusiera" },
      { value: "subio", label: "Subió" },
      { value: "igual", label: "Está igual" },
    ],
    next: "apetito",
  },

  apetito: {
    id: "apetito",
    type: "choice",
    message: "¿Y tu apetito?",
    options: [
      { value: "aumento", label: "Tengo más hambre de lo normal" },
      { value: "disminuyo", label: "Tengo menos hambre" },
      { value: "igual", label: "Igual que siempre" },
    ],
    next: "pulso",
  },

  pulso: {
    id: "pulso",
    type: "input",
    message:
      "Mide tu pulso: siéntate 5 minutos, pon dos dedos en la muñeca (lado del pulgar) y cuenta los latidos durante 60 segundos. ¿Cuántos fueron?\n(También sirve un reloj inteligente o un tensiómetro).",
    options: omitir("No puedo medirlo"),
    parse: numero(30, 220, "Escribe un número entre 30 y 220"),
    next: "alarmas",
  },

  alarmas: {
    id: "alarmas",
    type: "multi-choice",
    message: "Muy importante: ¿tienes AHORA alguno de estos? Si ninguno, solo confirma.",
    options: ALARMAS,
    next: "lab_tienes",
  },

  lab_tienes: {
    id: "lab_tienes",
    type: "choice",
    message: "¿Tienes resultados de exámenes de tiroides (TSH, T4, T3) de los últimos 3 meses?",
    options: [
      { value: "si", label: "Sí, los tengo" },
      { value: "no", label: "No" },
    ],
    next: (v) => (v === "si" ? "tsh" : "final"),
  },

  tsh: lab("tsh", "Escribe tu TSH (µUI/mL o mUI/L, es lo mismo). Si dice \"<0,01\", escribe 0,01.", "ft4"),
  ft4: lab("ft4", "T4 libre (fT4) en ng/dL. Revisa que la unidad sea esa.", "ft3"),
  ft3: lab("ft3", "T3 libre (fT3) en pg/mL.", "t4"),
  t4: lab("t4", "T4 total en µg/dL.", "t3"),
  // T3 total viene en ng/mL (0,8–2) o ng/dL (80–200): si es >20 está en ng/dL
  t3: lab("t3", "T3 total (ng/mL o ng/dL).", "final", (n) => (n > 20 ? n / 100 : n)),

  final: { id: "final", type: "final", message: "" },
};
