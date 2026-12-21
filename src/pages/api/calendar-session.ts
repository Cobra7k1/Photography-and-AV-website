import type { APIRoute } from 'astro';
import { cookieName, duration, sameOriginJson, signIn } from '../../lib/calendarAuth';

export const POST: APIRoute = async ({request, cookies, url}) => {
  if (!sameOriginJson(request)) return new Response(null, {status:403});
  const data = await request.json().catch(() => null);
  const token = await signIn(data?.password);
  if (!token) return new Response(null, {status:401});
  cookies.set(cookieName, token, {
    path:'/', httpOnly:true, sameSite:'strict', maxAge:duration,
    secure:import.meta.env.PROD || url.protocol === 'https:'
  });
  return new Response(null, {status:204, headers:{'Cache-Control':'no-store'}});
};

export const DELETE: APIRoute = ({request, cookies}) => {
  if (!sameOriginJson(request)) return new Response(null, {status:403});
  cookies.delete(cookieName, {path:'/'});
  return new Response(null, {status:204});
};
