import { services } from '../data/services';
export const pages = {
  ...services,
  '/events': {
    en: ['Find Your Event Photos', 'Look up your Reflections event by date, name or private code. Choose your photos and download your purchased files.'],
    es: ['Encuentra las fotos de tu evento', 'Busca tu evento de Reflections por fecha, nombre o código privado. Elige tus fotos y descarga los archivos que compraste.']
  },
  '/': {
    en: ['Utah Proposal & Wedding Photography and Videography', 'Explore Dante Rubio’s proposal and wedding photography and video in Salt Lake City and across Utah, plus studio portraits and music production.'],
    es: ['Fotografía y video de propuestas de matrimonio y bodas en Utah', 'Conoce el trabajo de Dante Rubio en Salt Lake City y otras ciudades de Utah. Fotografía y video de propuestas y bodas, retratos en estudio y producción musical.']
  },
  '/galeria-fotos': {
    en: ['Engagement, Maternity & Studio Photography in Utah', 'Browse engagement rings, lakeside proposals, maternity portraits and studio sessions by Reflections Audio Visual, serving Salt Lake City, Provo and Ogden.'],
    es: ['Fotografía de compromiso, embarazo y estudio en Utah', 'Explora propuestas junto al lago, retratos de embarazo y sesiones de estudio de Reflections Audio Visual en Salt Lake City, Provo y Ogden.']
  },
  '/calendario': {
    en: ['Book a Utah Photography Session', 'Check available dates for a photography session in Salt Lake City, Provo or Ogden. Choose a date and send Dante your session request.'],
    es: ['Reserva una sesión de fotos en Utah', 'Consulta fechas para una sesión fotográfica en Salt Lake City, Provo u Ogden. Elige un día y envía tu solicitud a Dante.']
  },
  '/galeria-videos': {
    en: ['Utah Videography', 'Contact Reflections Audio Visual about filming your wedding, proposal or event in Utah. Video portfolio coming soon.'],
    es: ['Video para eventos en Utah', 'Contacta a Reflections Audio Visual para grabar tu boda, propuesta o evento en Utah. Próximamente podrás ver los videos.']
  },
  '/galeria-audio': {
    en: ['Music Production in Utah', 'Contact Reflections Audio Visual about studio recordings and music videos for Utah musicians. Audio samples coming soon.'],
    es: ['Producción musical en Utah', 'Consulta sobre grabaciones de estudio y videos musicales para músicos en Utah. Próximamente podrás escuchar las producciones.']
  }
} as const;

export function locale(url: URL) {
  const es = /^\/es(\/|$)/.test(url.pathname);
  const path = url.pathname.replace(/^\/es(?=\/|$)/, '').replace(/\/$/, '') || '/';
  return { es, path: path as keyof typeof pages, prefix: es ? '/es' : '' };
}

export function origin(site: URL | undefined, url: URL) {
  return site?.origin ?? url.origin;
}

export function pendingPortfolio(path: string) {
  return path === '/galeria-audio' || path === '/galeria-videos';
}
