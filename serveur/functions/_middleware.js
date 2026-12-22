// Le site est sur une autre adresse que ce serveur : on l'autorise à le lire et à y envoyer des photos.
// L'ajout et la suppression restent protégés par le code secret.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE',
  'Access-Control-Allow-Headers': 'X-Code, Content-Type',
  'Access-Control-Max-Age': '86400',
  'X-Robots-Tag': 'noindex'
};

export async function onRequest({ request, next }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const origine = await next();
  const reponse = new Response(origine.body, origine);
  Object.entries(CORS).forEach(([nom, valeur]) => reponse.headers.set(nom, valeur));
  return reponse;
}
