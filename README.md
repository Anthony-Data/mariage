# mariage
Site internet du mariage de Yona & Anthony (5 juillet 2027, Quinta dos Amores).

Site en ligne : https://mariage-yona-anthony.vercel.app

## Organisation des fichiers

| Fichier / dossier | Contenu |
|---|---|
| `index.html` | Le contenu de la page (textes, sections, hôtels, FAQ…) |
| `css/style.css` | La mise en forme (couleurs, tailles, version téléphone et PC) |
| `js/app.js` | Les comportements (enveloppe, musique, décompte, carrousels, RIB…) |
| `data/rib.json` | L'IBAN, chargé seulement quand un invité ouvre « Voir notre RIB » |
| `images/` | Les photos allégées utilisées par le site |
| `images/originaux/` | Les photos en pleine résolution (gardées ici, jamais mises en ligne) |
| `audio/`, `videos/` | La musique et la vidéo de l'enveloppe |
| `vercel.json` | Réglages d'hébergement (mise en cache des photos, protection du RIB) |

## Bon à savoir

- **Remplacer une photo** : donner un **nouveau nom** au fichier. Les photos, la
  musique et la vidéo sont gardées 7 jours en mémoire par les téléphones des
  invités : avec le même nom, certains verraient encore l'ancienne version.
- **Tester avant de publier** : chaque branche autre que `main` est publiée par
  Vercel sur une adresse de test ; seule `main` met à jour le site officiel.
