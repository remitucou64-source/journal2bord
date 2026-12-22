/* Règles partagées par les fonctions Cloudflare du site.
   PHOTOS      : espace de stockage R2, avec trois dossiers
                 souvenirs/ (photos et vidéos des albums), affiches/ (images d'attente
                 des vidéos) et fixes/ (images de la page d'accueil)
   CODE_SECRET : code demandé pour ajouter ou supprimer un souvenir */
export const DOSSIER = 'souvenirs/';
export const AFFICHES = 'affiches/';
export const ALBUMS = ['albanie', 'majorque', 'paris', 'lifestyle'];
export const EXTENSIONS = { 'image/jpeg': 'jpg', 'video/mp4': 'mp4', 'video/webm': 'webm' };
export const TAILLE_MAX = 95 * 1024 * 1024; // Cloudflare refuse les envois de plus de 100 Mo
export const ID_VALIDE = /^\d{13}-[0-9a-f]{12}\.(jpg|mp4|webm)$/;
export const CHEMIN_VALIDE = /^(souvenirs|affiches|fixes)\/[0-9a-z-]+\.(jpg|mp4|webm)$/;

export function erreur(status, message) {
  return Response.json({ erreur: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

/* empreinte : identique pour deux copies du même fichier, sert à ne pas compter une photo deux fois */
export function versSouvenir(id, meta, empreinte) {
  return {
    id,
    empreinte,
    album: meta.album,
    annee: Number(meta.annee),
    type: id.endsWith('.jpg') ? 'image' : 'video',
    coeur: meta.coeur === '1',
    titre: decodeURIComponent(meta.titre || ''),
    lieu: decodeURIComponent(meta.lieu || ''),
    affiche: meta.affiche === '1' ? `${id.split('.')[0]}.jpg` : null
  };
}

async function empreinte(texte) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte)));
}

/* Renvoie null si le code est bon, sinon la réponse d'erreur à envoyer. */
export async function refuserSansCode(request, env) {
  if (!env.PHOTOS || !env.CODE_SECRET) {
    return erreur(503, 'Le stockage des photos n’est pas encore configuré.');
  }
  let code = '';
  try {
    code = decodeURIComponent(request.headers.get('X-Code') || '');
  } catch (_) {
    code = '';
  }
  // Comparaison des empreintes en temps constant
  const [a, b] = await Promise.all([empreinte(code), empreinte(env.CODE_SECRET)]);
  let ecart = 0;
  for (let i = 0; i < a.length; i++) ecart |= a[i] ^ b[i];
  return ecart === 0 ? null : erreur(401, 'Code secret incorrect.');
}
