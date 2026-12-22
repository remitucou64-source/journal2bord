import { CHEMIN_VALIDE, erreur } from '../_commun.js';

// Sert une photo ou une vidéo. Les réponses partielles (206) sont indispensables
// pour que les vidéos se lisent sur iPhone.
export async function onRequestGet({ params, request, env }) {
  const chemin = [].concat(params.chemin || []).join('/');
  if (!env.PHOTOS || !CHEMIN_VALIDE.test(chemin)) return erreur(404, 'Souvenir introuvable.');

  let objet;
  try {
    objet = await env.PHOTOS.get(chemin, { range: request.headers, onlyIf: request.headers });
  } catch (_) {
    return erreur(416, 'Partie de fichier invalide.');
  }
  if (!objet) return erreur(404, 'Souvenir introuvable.');

  const headers = new Headers({
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    ETag: objet.httpEtag
  });
  objet.writeHttpMetadata(headers);
  if (!objet.body) return new Response(null, { status: 304, headers });

  if (request.headers.has('Range') && objet.range) {
    const { suffix } = objet.range;
    const debut = suffix ? Math.max(0, objet.size - suffix) : objet.range.offset || 0;
    const longueur = suffix ? objet.size - debut : objet.range.length || objet.size - debut;
    headers.set('Content-Range', `bytes ${debut}-${debut + longueur - 1}/${objet.size}`);
    headers.set('Content-Length', String(longueur));
    return new Response(objet.body, { status: 206, headers });
  }
  headers.set('Content-Length', String(objet.size));
  return new Response(objet.body, { headers });
}
