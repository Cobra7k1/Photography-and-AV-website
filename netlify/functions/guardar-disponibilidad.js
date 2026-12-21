// Keep the historical URL, but send writes through the authenticated API.
export default async (request) => {
  if (request.method !== 'POST') return new Response(null, {status:405});
  return new Response(null, {status:307, headers:{Location:'/api/disponibilidad'}});
};
