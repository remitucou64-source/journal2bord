# Notre Vie — Carnet Intime à Deux

Site vitrine romantique conçu pour rassembler vos photos et vidéos par destination (**Accueil**, **Albanie**, **Majorque**, **Paris**, **Lifestyle**) et chronologiquement par **Années**.

## 1. Où se trouve le site
- **Le code** est sur GitHub. Chaque changement envoyé sur la branche `main` est publié par Cloudflare Pages.
- **Toutes les photos et vidéos** sont sur Cloudflare, dans l'espace de stockage R2 `journal2bord-photos`. Il n'y en a plus sur GitHub.
- **Le serveur de photos** (dossier `serveur/`) fait le lien entre les deux. C'est un projet Cloudflare Pages à part, `journal2bord-photos`, sur le même compte que l'espace de stockage. L'envoyer sur GitHub ne le met pas à jour.

## 2. Ajouter ou supprimer des photos
Tout se fait depuis le site, avec le code secret :
- **Ajouter :** bouton « Ajouter », puis choisir l'album et l'année.
- **Supprimer :** corbeille en haut à gauche de la photo. C'est définitif.

Limites :
- Photos : réduites à 2000 pixels et converties en JPEG avant l'envoi, sans leur position GPS.
- Vidéos : 95 Mo maximum, en MP4, MOV ou WebM.

## 3. Réglages Cloudflare
- **Changer le code secret :** projet `journal2bord-photos` > **Settings > Variables and Secrets** > `CODE_SECRET`, puis republier le serveur.
- **Republier le serveur** (seulement si le code secret ou le dossier `serveur/` change), depuis le dossier `serveur/` :

  `npx wrangler pages deploy --branch main`

- **Images fixes de l'accueil** (grande photo et couvertures des albums) : dossier `fixes/` de l'espace de stockage. Pour en changer une, envoyer la nouvelle image sous un autre nom, puis mettre ce nom dans `index.html`.
