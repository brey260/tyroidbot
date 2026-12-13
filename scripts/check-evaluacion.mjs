// node scripts/check-evaluacion.mjs  — verifica la lógica clínica
import assert from "node:assert/strict";
import { evaluar, parseNumero } from "../src/data/evaluacion.js";

assert.equal(parseNumero("0,05"), 0.05);
assert.equal(parseNumero("<0.01"), 0.01);
assert.equal(parseNumero("abc"), null);

// Hipertiroidismo manifiesto por laboratorio
assert.equal(evaluar({ tsh: 0.01, ft4: 3.1 }).riesgo, "ALTO");
// TSH normal descarta aunque haya muchos síntomas
const r = evaluar({ tsh: 1.5, sintomas: ["palpitaciones", "sudoracion", "nerviosismo"], calor: "frio", peso: "bajo", pulso: 100 });
assert.equal(r.riesgo, "BAJO");
assert.ok(r.notas.some((n) => n.includes("otra causa")));
// Señal de alarma = urgente siempre
assert.equal(evaluar({ alarmas: ["desmayo"] }).riesgo, "URGENTE");
// Solo síntomas, cuadro florido: 2+3+2+2+1+2 +5+3+3+3 = 26
const s = evaluar({
  sintomas: ["palpitaciones", "sudoracion", "nerviosismo", "cansancio", "temblor", "manos_calientes"],
  calor: "frio", peso: "bajo", apetito: "aumento", pulso: 105,
});
assert.equal(s.wayne, 26);
assert.equal(s.riesgo, "ALTO");
// Hipotiroidismo no se confunde con hiper
assert.match(evaluar({ tsh: 10, ft4: 0.5 }).labs.patron, /HIPOtiroidismo/);
// Bocio con puntaje bajo => al menos moderado
assert.equal(evaluar({ sintomas: ["bocio"] }).riesgo, "MODERADO");

console.log("ok");
