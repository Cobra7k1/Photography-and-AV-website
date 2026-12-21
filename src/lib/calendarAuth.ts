import { getSecret } from 'astro:env/server';
import { timingSafeEqual } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import type { AstroCookies } from 'astro';

export const cookieName = 'reflections_admin';
export const duration = 3600;

function key() {
  const value = getSecret('CALENDAR_ADMIN_KEY');
  return value && value.length >= 32 ? Buffer.from(value) : null;
}

export function sameOriginJson(request: Request) {
  return request.headers.get('origin') === new URL(request.url).origin &&
    request.headers.get('content-type')?.split(';')[0] === 'application/json';
}

export async function signIn(password: unknown) {
  const secret = key();
  if (!secret || typeof password !== 'string') return null;
  const input = Buffer.from(password);
  if (input.length !== secret.length || !timingSafeEqual(input, secret)) return null;
  return new SignJWT({}).setProtectedHeader({ alg: 'HS256' })
    .setSubject('calendar-admin').setIssuedAt().setExpirationTime('1h').sign(secret);
}

export async function authorized(cookies: AstroCookies) {
  const token = cookies.get(cookieName)?.value;
  const secret = key();
  if (!token || !secret) return false;
  try {
    await jwtVerify(token, secret, {
      algorithms: ['HS256'], subject: 'calendar-admin', maxTokenAge: duration
    });
    return true;
  } catch {
    return false;
  }
}
