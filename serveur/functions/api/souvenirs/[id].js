import { AFFICHES, DOSSIER, ID_VALIDE, erreur, refuserSansCode } from '../../_commun.js';

export async function onRequestDelete({ params, request, env }) {
  const refus = await refuserSansCode(request, env);
  if (refus) return refus;
  if (!ID_VALIDE.test(params.id)) return erreur(404, 'Souvenir introuvable.');
  await env.PHOTOS.delete([DOSSIER + params.id, `${AFFICHES}${params.id.split('.')[0]}.jpg`]);
  return new Response(null, { status: 204 });
}
