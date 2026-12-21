import { authorized, sameOriginJson } from '../../lib/calendarAuth';
// src/pages/api/disponibilidad.ts
import type { APIRoute } from 'astro';
import { leerDisponibilidad, guardarDisponibilidad } from '../../lib/disponibilidad.js';

export const prerender = false;

export const GET: APIRoute = async () => {
  const { fechas, origen } = await leerDisponibilidad();
  return new Response(JSON.stringify({ fechas, origen }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!sameOriginJson(request) || !await authorized(cookies)) {
    return new Response(null, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'JSON inválido' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const fechas = (body as { fechas?: unknown })?.fechas;

  if (!fechas || typeof fechas !== 'object' || Array.isArray(fechas)) {
    return new Response(JSON.stringify({ error: 'Datos inválidos' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const resultado = await guardarDisponibilidad(fechas as Record<string, string>);

  if (!resultado.ok) {
    return new Response(
      JSON.stringify({ error: resultado.error ?? 'No se pudo guardar' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({
      success: true,
      fechas: resultado.fechas,
      origen: resultado.origen,
      message: 'Disponibilidad actualizada correctamente',
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
