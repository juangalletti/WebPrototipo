// Ajuste de las entradas y salidas del dia, hecho por un administrador.
// Sirve cuando el ESP32 informa totales del dia que no corresponden (por ejemplo, si el nodo del
// pasillo acumulo cortes de las barreras mientras el central estaba apagado y los mando todos juntos).
// No toca el ESP32: se guarda el valor corregido junto con lo que el ESP32 informaba en ese momento
// (base), y a partir de ahi se suman solo los pasos nuevos. Vale unicamente para el dia en que se hizo.
import { query, ZONA } from './db.js';

let ajuste = null;   // { fecha, entradas, salidas, baseEntradas, baseSalidas, usuario }

export const hoyArgentina = () => new Date().toLocaleDateString('sv-SE', { timeZone: ZONA });

export async function cargarAjuste() {
  const [fila] = await query(`SELECT valor FROM configuracion WHERE clave = 'ajuste_dia'`);
  try { ajuste = fila ? JSON.parse(fila.valor) : null; } catch { ajuste = null; }
}

export function ajusteActual() {
  return ajuste && ajuste.fecha === hoyArgentina() ? { ...ajuste } : null;
}

// Devuelve las entradas y salidas a mostrar a partir de lo que informa el ESP32.
export function entradasSalidas(d) {
  if (!d) return { entradas: null, salidas: null, ajustado: false };
  const a = ajusteActual();
  // Sin ajuste de hoy, o el ESP32 ya reinicio sus contadores del dia: se usan sus valores tal cual
  if (!a || d.entradas < a.baseEntradas || d.salidas < a.baseSalidas) {
    return { entradas: d.entradas, salidas: d.salidas, ajustado: false };
  }
  return {
    entradas: a.entradas + (d.entradas - a.baseEntradas),
    salidas: a.salidas + (d.salidas - a.baseSalidas),
    ajustado: true,
  };
}

export async function guardarAjuste(entradas, salidas, base, usuario) {
  const valor = { fecha: hoyArgentina(), entradas, salidas, baseEntradas: base.entradas, baseSalidas: base.salidas, usuario };
  await query(
    `INSERT INTO configuracion (clave, valor, usuario, actualizado) VALUES ('ajuste_dia', $1, $2, now())
     ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, usuario = EXCLUDED.usuario, actualizado = now()`,
    [JSON.stringify(valor), usuario]);
  ajuste = valor;
}

export async function borrarAjuste() {
  await query(`DELETE FROM configuracion WHERE clave = 'ajuste_dia'`);
  ajuste = null;
}
