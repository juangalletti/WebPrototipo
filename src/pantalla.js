// Modo de la pantalla publica (dashboard): normal o mantenimiento.
// - automatico: dashboard normal; pasa solo a mantenimiento si el ESP32 deja de reportar
//   o si el ESP32 reporta pero no recibe nada del nodo del pasillo.
// - mantenimiento: el administrador lo fuerza (por ejemplo, mientras trabajan en el hardware).
// Se guarda en la tabla configuracion para que sobreviva a los reinicios del servidor.
import { query, ZONA } from './db.js';

export const MODOS = ['automatico', 'mantenimiento'];
export const SIN_CENTRAL_SEG = 120;   // sin noticias del ESP32 (o del pasillo) durante este tiempo => mantenimiento automatico
export const LARGO_MENSAJE = 140;

let config = { modo: 'automatico', mensaje: '', usuario: null, actualizado: null };

export async function cargarPantalla() {
  const [fila] = await query(
    `SELECT valor, usuario, to_char(actualizado AT TIME ZONE $1, 'DD/MM/YYYY HH24:MI') AS actualizado
       FROM configuracion WHERE clave = 'pantalla'`, [ZONA]);
  if (!fila) return;
  try {
    const v = JSON.parse(fila.valor);
    config = {
      modo: MODOS.includes(v.modo) ? v.modo : 'automatico',
      mensaje: typeof v.mensaje === 'string' ? v.mensaje : '',
      usuario: fila.usuario,
      actualizado: fila.actualizado,
    };
  } catch {
    // valor corrupto: se queda en automatico
  }
}

export function configPantalla() {
  return { ...config };
}

export async function guardarPantalla(modo, mensaje, usuario) {
  await query(
    `INSERT INTO configuracion (clave, valor, usuario, actualizado) VALUES ('pantalla', $1, $2, now())
     ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, usuario = EXCLUDED.usuario, actualizado = now()`,
    [JSON.stringify({ modo, mensaje }), usuario]);
  await cargarPantalla();
}

// Lo que tiene que mostrar la pantalla ahora, segun el modo y la conexion del ESP32.
export function estadoPantalla(conexion) {
  if (config.modo === 'mantenimiento') return { modo: 'mantenimiento', motivo: 'manual', mensaje: config.mensaje };
  const seg = conexion.ultimoContactoSeg;
  if (seg === null || seg > SIN_CENTRAL_SEG) return { modo: 'mantenimiento', motivo: 'sin_central', mensaje: config.mensaje };
  // El central responde pero no recibe nada del nodo del pasillo: el conteo no se actualiza
  if (conexion.pasilloSinSenalSeg !== null && conexion.pasilloSinSenalSeg > SIN_CENTRAL_SEG) {
    return { modo: 'mantenimiento', motivo: 'sin_pasillo', mensaje: config.mensaje };
  }
  return { modo: 'normal', motivo: null, mensaje: '' };
}
