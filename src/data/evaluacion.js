// Lógica clínica pura (sin React) para poder probarla: node scripts/check-evaluacion.mjs

// Rangos orientativos de adulto no embarazada (inmunoensayo tipo Roche Elecsys).
// Cada laboratorio tiene los suyos: manda siempre el rango impreso en el examen.
export const RANGOS = {
  tsh: { label: "TSH", min: 0.27, max: 4.2, unidad: "µUI/mL" },
  ft4: { label: "T4 libre", min: 0.93, max: 1.7, unidad: "ng/dL" },
  ft3: { label: "T3 libre", min: 2.0, max: 4.4, unidad: "pg/mL" },
  t4: { label: "T4 total", min: 5.1, max: 14.1, unidad: "µg/dL" },
  t3: { label: "T3 total", min: 0.8, max: 2.0, unidad: "ng/mL" },
};

// Acepta "0,05", "0.05", "<0.01" (los labs reportan así valores bajo el límite de detección)
export function parseNumero(texto) {
  const limpio = String(texto).trim().replace(/^[<>≤≥]\s*/, "").replace(",", ".");
  if (limpio === "") return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
}

// Índice de Wayne (Crooks et al., 1959), adaptado a autorreporte.
// Se omiten los signos que solo puede ver un médico (soplo tiroideo, retracción palpebral, hipercinesia).
export const PUNTOS_SINTOMA = {
  disnea: 1,
  palpitaciones: 2,
  cansancio: 2,
  sudoracion: 3,
  nerviosismo: 2,
  temblor: 1,
  manos_calientes: 2,
  manos_humedas: 1,
  ojos: 2,
  bocio: 3,
  arritmia: 4,
  // sin puntaje Wayne, se registran para análisis:
  insomnio: 0,
  diarrea: 0,
  debilidad: 0,
  menstruacion: 0,
  cabello: 0,
};
const PUNTOS = {
  calor: { frio: 5, calor: -5 }, // "prefiere el frío" = intolerancia al calor
  peso: { bajo: 3, subio: -3 },
  apetito: { aumento: 3, disminuyo: -3 },
};
const puntosPulso = (p) => (p == null ? 0 : p < 80 ? -3 : p > 90 ? 3 : 0);

export const ALARMAS = [
  { value: "fiebre_confusion", label: "Fiebre alta con agitación, confusión o mucho malestar" },
  { value: "taquicardia_severa", label: "Corazón muy acelerado (más de 130/min) o dolor en el pecho" },
  { value: "disnea_reposo", label: "Falta de aire estando en reposo" },
  { value: "desmayo", label: "Desmayo o casi desmayo" },
  { value: "vomito_diarrea", label: "Vómito o diarrea intensos que no paran" },
  { value: "vision", label: "Visión doble o pérdida de visión" },
  { value: "garganta_fiebre", label: "Fiebre o dolor de garganta mientras tomo metimazol o propiltiouracilo" },
];

const ORDEN = ["BAJO", "MODERADO", "ALTO", "URGENTE"];
const max = (...niveles) => ORDEN[Math.max(...niveles.map((n) => ORDEN.indexOf(n)))];

export function evaluarSintomas(a) {
  const sintomas = a.sintomas ?? [];
  const puntos =
    sintomas.reduce((s, k) => s + (PUNTOS_SINTOMA[k] ?? 0), 0) +
    (PUNTOS.calor[a.calor] ?? 0) +
    (PUNTOS.peso[a.peso] ?? 0) +
    (PUNTOS.apetito[a.apetito] ?? 0) +
    puntosPulso(a.pulso);

  // Cortes originales de Wayne: >=20 hipertiroidismo probable, 11-19 dudoso, <11 poco probable
  let nivel = puntos >= 20 ? "ALTO" : puntos >= 11 ? "MODERADO" : "BAJO";
  // Bocio u ojos saltones apuntan a Graves/nódulos aunque el puntaje sea bajo
  if (sintomas.includes("bocio") || sintomas.includes("ojos")) nivel = max(nivel, "MODERADO");
  // Hipertiroidismo "apático" del adulto mayor: pocos síntomas
  if (a.edad >= 60 && (a.peso === "bajo" || sintomas.includes("arritmia") || sintomas.includes("palpitaciones")))
    nivel = max(nivel, "MODERADO");

  const texto = {
    BAJO: "Tus síntomas no sugieren claramente hipertiroidismo.",
    MODERADO: "Tienes algunos síntomas o signos compatibles con hipertiroidismo. Conviene confirmarlo con un examen de sangre.",
    ALTO: "Tu combinación de síntomas es muy sugestiva de hipertiroidismo. Necesitas valoración médica y exámenes pronto.",
  }[nivel];
  return { puntos, nivel, texto };
}

export function evaluarLabs(a) {
  const valores = Object.entries(RANGOS)
    .filter(([k]) => a[k] != null)
    .map(([k, r]) => {
      const valor = a[k];
      return { id: k, ...r, valor, estado: valor < r.min ? "bajo" : valor > r.max ? "alto" : "normal" };
    });
  if (!valores.length) return null;

  const est = (k) => valores.find((v) => v.id === k)?.estado ?? null;
  const tsh = est("tsh");
  const hormonaAlta = ["ft4", "ft3", "t4", "t3"].some((k) => est(k) === "alto");
  const ft4Baja = est("ft4") === "bajo";

  let riesgo, patron, descarta = false;
  if (tsh === "bajo" && hormonaAlta) {
    riesgo = "ALTO";
    patron = "TSH baja con hormonas tiroideas altas: patrón compatible con hipertiroidismo.";
  } else if (tsh === "bajo" && ft4Baja) {
    riesgo = "MODERADO";
    patron = "TSH y T4 libre bajas: patrón poco común que puede indicar un problema de la hipófisis. Requiere valoración médica.";
  } else if (tsh === "bajo") {
    riesgo = a.tsh < 0.1 ? "ALTO" : "MODERADO";
    patron = "TSH baja con hormonas normales o sin medir: puede ser un hipertiroidismo subclínico o inicial. Si no las tienes, pide T4 libre y T3 libre.";
  } else if (tsh === "alto") {
    riesgo = "MODERADO";
    patron = ft4Baja
      ? "TSH alta con T4 libre baja: patrón de HIPOtiroidismo (tiroides lenta), no de hipertiroidismo. También requiere tratamiento."
      : "TSH alta: sugiere hipotiroidismo subclínico, no hipertiroidismo. Coméntalo con tu médico.";
  } else if (hormonaAlta) {
    riesgo = "MODERADO";
    patron = tsh === "normal"
      ? "Hormonas altas con TSH normal: patrón inusual (interferencia por biotina, error de laboratorio o causa hipofisaria). Repite el examen y consulta."
      : "Tienes hormonas altas pero falta la TSH, que es el examen clave. Pídela.";
  } else if (tsh === "normal") {
    riesgo = "BAJO";
    descarta = true;
    patron = "TSH normal: hace muy poco probable un hipertiroidismo.";
  } else {
    riesgo = "BAJO";
    patron = "Sin TSH no se puede descartar el hipertiroidismo. La TSH es el primer examen que debes pedir.";
  }
  return { riesgo, patron, valores, descarta, tsh };
}

export function evaluar(a) {
  const sint = evaluarSintomas(a);
  const labs = evaluarLabs(a);
  const meds = a.medicamentos ?? [];
  const alarmas = a.alarmas ?? [];

  let riesgo = labs?.descarta ? "BAJO" : labs ? max(sint.nivel, labs.riesgo) : sint.nivel;
  if (alarmas.length) riesgo = "URGENTE";

  const notas = [];
  if (labs?.descarta && sint.nivel !== "BAJO")
    notas.push("Tus síntomas son reales, pero con una TSH normal probablemente tienen otra causa (ansiedad, anemia, cafeína, otras). Coméntalos con tu médico.");
  if (meds.includes("levotiroxina"))
    notas.push("Tomas levotiroxina: una dosis alta produce estos mismos síntomas y baja la TSH. Revisa la dosis con tu médico; no la cambies por tu cuenta.");
  if (meds.includes("biotina") && labs)
    notas.push("La biotina altera estos exámenes y puede simular un hipertiroidismo. Suspéndela 2-3 días antes de repetirlos.");
  if (meds.includes("amiodarona") || meds.includes("litio"))
    notas.push("La amiodarona y el litio pueden alterar la tiroides. Tu médico debe vigilarla periódicamente.");
  if (meds.includes("corticoides") && labs?.tsh === "bajo")
    notas.push("Los corticoides pueden bajar la TSH sin que haya hipertiroidismo.");
  if (meds.includes("yodo"))
    notas.push("Los suplementos de yodo y las algas pueden desencadenar o empeorar el hipertiroidismo. Consulta antes de seguir tomándolos.");
  if (a.embarazo === "embarazo")
    notas.push("En el embarazo los rangos cambian (en el 1er trimestre una TSH algo baja puede ser normal). Tu obstetra debe interpretar los exámenes.");
  if (a.embarazo === "posparto")
    notas.push("En el primer año después del parto es frecuente la tiroiditis posparto, que puede causar hipertiroidismo transitorio.");
  if (a.edad >= 60)
    notas.push("Después de los 60 años el hipertiroidismo puede dar pocos síntomas: solo cansancio, pérdida de peso o arritmia.");
  if (a.antecedentes === "si")
    notas.push("Tener familiares con enfermedad tiroidea aumenta tu riesgo: vale la pena un control de TSH aunque te sientas bien.");

  const recomendaciones = {
    URGENTE: ["Ve a urgencias AHORA o llama a la línea de emergencias. No esperes una cita."],
    ALTO: ["Pide cita con médico general o endocrinólogo en los próximos días.", "Exámenes a solicitar: TSH, T4 libre y T3 libre."],
    MODERADO: ["Consulta a un médico en las próximas semanas.", "Pide un examen de TSH y T4 libre."],
    BAJO: ["No hay señales claras de hipertiroidismo. Si los síntomas persisten o aparecen otros, consulta."],
  }[riesgo];
  if (alarmas.includes("garganta_fiebre"))
    recomendaciones.push("Si tomas metimazol o propiltiouracilo y tienes fiebre o dolor de garganta, suspéndelo y pide un hemograma urgente.");
  recomendaciones.push(
    "No tomes suplementos de yodo, algas (kelp) ni productos \"para la tiroides\" sin indicación médica.",
    "Reduce el café y las bebidas energéticas: empeoran las palpitaciones y el nerviosismo.",
    "Si fumas, intenta dejarlo: el tabaco empeora la enfermedad de los ojos asociada a Graves.",
    "No te automediques (ni propranolol ni metimazol sin receta)."
  );

  return {
    riesgo,
    wayne: sint.puntos,
    sintomasTexto: sint.texto,
    labs,
    alarmas: ALARMAS.filter((x) => alarmas.includes(x.value)).map((x) => x.label),
    notas,
    recomendaciones,
  };
}

const NOMBRE = { BAJO: "BAJA", MODERADO: "MODERADA", ALTO: "ALTA", URGENTE: "URGENTE" };
export const nombreRiesgo = (r) => NOMBRE[r];

// Sin emojis: el mismo texto va al PDF (la fuente de jsPDF no los dibuja)
export function resumenTexto(ev) {
  const lista = (xs) => xs.map((x) => `• ${x}`).join("\n");
  const partes = [];
  if (ev.riesgo === "URGENTE")
    partes.push(`ATENCIÓN: marcaste señales de alarma:\n${lista(ev.alarmas)}`);
  partes.push(`Evaluación por síntomas (puntaje ${ev.wayne}, adaptado del índice de Wayne):\n${ev.sintomasTexto}`);
  if (ev.labs) partes.push(`Laboratorios:\n${ev.labs.patron}`);
  partes.push(`Nivel de sospecha: ${nombreRiesgo(ev.riesgo)}`);
  if (ev.notas.length) partes.push(`A tener en cuenta:\n${lista(ev.notas)}`);
  partes.push(`Recomendaciones:\n${lista(ev.recomendaciones)}`);
  partes.push("Este resultado es orientativo y NO es un diagnóstico médico.");
  return partes.join("\n\n");
}
