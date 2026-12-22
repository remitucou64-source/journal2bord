import { refuserSansCode } from '../_commun.js';

// Vérifie le code secret avant d'envoyer de gros fichiers
export async function onRequestPost({ request, env }) {
  return (await refuserSansCode(request, env)) || new Response(null, { status: 204 });
}
