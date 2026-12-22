import { ALBUMS, DOSSIER, EXTENSIONS, TAILLE_MAX, erreur, refuserSansCode, versSouvenir } from '../../_commun.js';

// Liste de tous les souvenirs, du plus ancien ajout au plus récent
export async function onRequestGet({ env }) {
  if (!env.PHOTOS) return erreur(503, 'Le stockage des photos n’est pas encore configuré.');
  const souvenirs = [];
  let cursor;
  do {
    const page = await env.PHOTOS.list({ prefix: DOSSIER, include: ['customMetadata'], cursor });
    for (const objet of page.objects) {
      souvenirs.push(versSouvenir(objet.key.slice(DOSSIER.length), objet.customMetadata || {}, objet.etag));
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return Response.json({ souvenirs }, { headers: { 'Cache-Control': 'no-store' } });
}

// Ajout d'une photo ou d'une vidéo : le corps de la requête est le fichier lui-même
export async function onRequestPost({ request, env }) {
  const refus = await refuserSansCode(request, env);
  if (refus) return refus;

  const params = new URL(request.url).searchParams;
  const album = params.get('album');
  const annee = Number(params.get('annee'));
  if (!ALBUMS.includes(album)) return erreur(400, 'Album inconnu.');
  if (!Number.isInteger(annee) || annee < 2000 || annee > 2100) return erreur(400, 'Année invalide.');

  const contentType = request.headers.get('Content-Type') || '';
  const extension = EXTENSIONS[contentType];
  if (!extension) return erreur(415, 'Format de fichier non accepté.');

  const taille = Number(request.headers.get('Content-Length'));
  if (!taille || !request.body) return erreur(400, 'Fichier vide.');
  if (taille > TAILLE_MAX) return erreur(413, 'Fichier trop lourd (95 Mo maximum).');

  const alea = [...crypto.getRandomValues(new Uint8Array(6))].map((o) => o.toString(16).padStart(2, '0')).join('');
  const id = `${Date.now()}-${alea}.${extension}`;
  const customMetadata = { album, annee: String(annee), coeur: params.get('coeur') === '1' ? '1' : '0' };
  const objet = await env.PHOTOS.put(DOSSIER + id, request.body, { httpMetadata: { contentType }, customMetadata });

  return Response.json(versSouvenir(id, customMetadata, objet.etag), { status: 201 });
}
