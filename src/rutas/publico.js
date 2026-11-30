// Datos para el dashboard publico (sin login).
import { Router } from 'express';
import { query } from '../db.js';
import { infoConexion } from '../estado.js';
import { ocupacionPorHoraHoy } from '../estadisticas.js';
import { obtenerClima } from '../clima.js';
import { estadoPantalla } from '../pantalla.js';
import { entradasSalidas } from '../ajuste.js';

export const rutasPublicas = Router();

rutasPublicas.get('/estado', async (req, res) => {
  const [fila] = await query('SELECT datos FROM estado_central WHERE id = 1');
  const d = fila ? fila.datos : null;
  const conexion = infoConexion();
  const es = entradasSalidas(d);   // con el ajuste del dia, si un administrador lo cargo

  res.json({
    ...conexion,
    hayDatos: Boolean(d),
    personasActuales: d ? d.personas : null,
    entradas: es.entradas,
    salidas: es.salidas,
    maximoHistorico: d ? d.maximoHistorico : null,
    historialSemana: d && Array.isArray(d.historialSemana) ? d.historialSemana : [0, 0, 0, 0, 0],
    // El sensor solo se considera OK si el nodo central esta en linea y ve el enlace RF
    sensorConectado: Boolean(d && conexion.centralEnLinea && d.enlaceRF),
    ocupacionPorHora: await ocupacionPorHoraHoy(),
    pantalla: estadoPantalla(conexion),   // normal o mantenimiento (ver src/pantalla.js)
  });
});

rutasPublicas.get('/clima', async (req, res) => {
  const clima = await obtenerClima();
  if (!clima) return res.status(503).json({ error: 'Clima no disponible' });
  res.json(clima);
});
