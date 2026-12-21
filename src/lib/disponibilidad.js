// src/lib/disponibilidad.js
// Almacén compartido de disponibilidad.
//
// Fuente de verdad en producción: Netlify Blobs (persistente, compartido
// entre el panel admin y el calendario público).
// Fallback en local (astro dev): src/data/disponibilidad.json.

import fs from 'node:fs';
import path from 'node:path';

const STORE_NAME = 'disponibilidad';
const BLOB_KEY = 'fechas';
const JSON_PATH = path.join(process.cwd(), 'src', 'data', 'disponibilidad.json');

/** Estados válidos que el admin puede asignar a una fecha. */
export const ESTADOS_VALIDOS = ['available', 'partial', 'unavailable'];

const ESTADOS_SET = new Set(ESTADOS_VALIDOS);

/**
 * Normaliza el mapa de fechas: descarta claves mal formadas y estados
 * desconocidos. Así un dato corrupto nunca rompe el calendario.
 * @param {Record<string, string>} fechas
 * @returns {Record<string, string>}
 */
function limpiar(fechas) {
  if (!fechas || typeof fechas !== 'object' || Array.isArray(fechas)) return {};

  /** @type {Record<string, string>} */
  const limpio = {};
  for (const [clave, valor] of Object.entries(fechas)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(clave) && ESTADOS_SET.has(valor)) {
      limpio[clave] = valor;
    }
  }
  return limpio;
}

async function leerDeBlobs() {
  const { getStore } = await import('@netlify/blobs');
  const store = getStore(STORE_NAME);
  const data = await store.get(BLOB_KEY, { type: 'json' });
  if (!data) return null;
  // Admite tanto { fechas: {...} } como el mapa plano.
  return limpiar(data.fechas ?? data);
}

async function guardarEnBlobs(fechas) {
  const { getStore } = await import('@netlify/blobs');
  const store = getStore(STORE_NAME);
  await store.setJSON(BLOB_KEY, { fechas });
}

function leerDelArchivo() {
  try {
    const raw = fs.readFileSync(JSON_PATH, 'utf-8');
    return limpiar(JSON.parse(raw)?.fechas);
  } catch {
    return {};
  }
}

function guardarEnArchivo(fechas) {
  try {
    fs.mkdirSync(path.dirname(JSON_PATH), { recursive: true });
    fs.writeFileSync(JSON_PATH, JSON.stringify({ fechas }, null, 2), 'utf-8');
    return true;
  } catch {
    return false;
  }
}

/**
 * Lee la disponibilidad actual.
 * Intenta Blobs y, si no está disponible o está vacío, usa el archivo local.
 * @returns {Promise<{ fechas: Record<string, string>, origen: 'blobs' | 'file' }>}
 */
export async function leerDisponibilidad() {
  try {
    const desdeBlobs = await leerDeBlobs();
    if (desdeBlobs !== null) {
      return { fechas: desdeBlobs, origen: 'blobs' };
    }
  } catch {
    // Blobs no configurado (p. ej. astro dev): seguimos con el archivo.
  }
  return { fechas: leerDelArchivo(), origen: 'file' };
}

/**
 * Guarda la disponibilidad.
 * @param {Record<string, string>} fechas
 * @returns {Promise<{ ok: boolean, fechas: Record<string, string>, origen: 'blobs' | 'file', error?: string }>}
 */
export async function guardarDisponibilidad(fechas) {
  const limpias = limpiar(fechas);

  try {
    await guardarEnBlobs(limpias);
    // Copia local para que el calendario público funcione en astro dev.
    guardarEnArchivo(limpias);
    return { ok: true, fechas: limpias, origen: 'blobs' };
  } catch (error) {
    const ok = guardarEnArchivo(limpias);
    if (!ok) {
      return {
        ok: false,
        fechas: limpias,
        origen: 'file',
        error: error instanceof Error ? error.message : String(error),
      };
    }
    return { ok: true, fechas: limpias, origen: 'file' };
  }
}
