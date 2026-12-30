# Journal d'Epika

Le journal de bord du développement d'Epika (plateforme de découverte d'événements locaux, dépôt privé), issue par issue : ce qui a été construit, comment, et pourquoi.

Un site statique en HTML et CSS, sans dépendance ni étape de build.

## Structure

- `index.html` : l'accueil, la liste des issues terminées par lot
- `videos.html` : « Le site en vidéo », les quatre parcours filmés et leur version écrite (à relire quand une vidéo est refaite)
- `issues/<numéro>-<nom>.html` : une page par issue (#59 comptes, #71 accueil, #72 résultats et filtres, #73 autour de moi, #74 fiche événement, #75 page d'une structure, #76 signaler un événement). Chaque page a ses liens « Issue précédente / suivante » (ordre des numéros) : en ajouter une demande de mettre à jour les deux voisines et la liste de `index.html`
- `styles.css` : le style commun, aux couleurs d'Epika. L'en-tête de page (`<header class="hero">`, avec son `<div class="inner">`) est un bandeau navy pleine largeur, placé entre la barre du haut et `.page` ; il reste navy en thème sombre
- `toc.js` : le sommaire d'une page d'issue (collé à gauche sur ordinateur, replié sur téléphone, section en cours surlignée). Chaque lien du sommaire pointe vers l'`id` d'une `<section>` de la page
- `theme.js` : le choix du thème (Clair / Sombre / Auto), trois boutons ajoutés à droite de la barre du haut, choix gardé dans `localStorage`. **Chaque page** doit aussi avoir, dans son `<head>` avant les feuilles de style, le petit script inline qui applique le choix avant l'affichage (sinon la page clignote) : le copier depuis `index.html`
- `search.js` : la recherche de la page d'accueil filtre les bilans par numéro, titre ou texte, sans tenir compte des majuscules ni des accents ; les lots sans résultat sont masqués. Il range aussi les bilans par lot ou du plus récent au plus ancien, d'après la date écrite sur chaque carte (`JJ/MM/AAAA`, obligatoire sur toute nouvelle carte)
- `gallery.css`, `gallery.js` : la galerie de captures (voir plus bas)

## Une page pour le client, une partie pour les développeurs

Le journal sert aussi de présentation au client. Chaque page d'issue montre d'abord ce qui parle à tous (le parcours, les captures, les décisions qui changent l'usage, la vie privée, les limites et la suite), puis **une seule** partie technique pliée : `<details class="tech" id="technique">` (style dans `styles.css`), qui garde les routes de l'API, les choix de code, l'accessibilité détaillée, les tests et les pull requests. Modèle : `issues/159-proposer-les-villes.html`.

Dans le sommaire, les liens de la partie technique sont rangés sous « La partie technique » ; `toc.js` la déplie quand on choisit l'un d'eux, ou quand l'adresse de la page pointe dedans (`…#vitesse`).

## Pas de référencement

Chaque page porte `<meta name="robots" content="noindex">` : le site reste public pour qui a le lien, mais les moteurs de recherche ne le référencent pas. À recopier dans toute nouvelle page. (Ne pas ajouter de `robots.txt` qui bloquerait les pages : un moteur qui ne peut pas lire une page ne voit pas son `noindex`.)

## Voir le site en local

Ouvrir `index.html` dans un navigateur, ou lancer un petit serveur :

```
npx serve .
```

## Les captures d'écran d'une issue

Prises par Playwright, contre la **fausse API** d'Epika (données fictives uniquement : ce site est public), en téléphone (360 px) et en ordinateur (1280 px).

1. Dans le dépôt Epika, dossier `frontend`, lancer la fausse API puis Epika en production :
   ```
   node e2e/mock-api.mjs
   $env:API_URL="http://127.0.0.1:4010"; npm run build; npm run start -- -p 3100
   ```
2. Ici, une fois (`npm install`), puis pour chaque issue qui a un fichier `tools/scenes/<numéro>.mjs` :
   ```
   npm run captures -- 73
   ```
   Plusieurs issues d'un coup : `npm run captures -- 59 71 72 74 75`. Pour la #59, les scènes simulent l'API des comptes avec `page.route`, comme les tests d'Epika (la fausse API n'a pas de routes de compte).
   Les images vont dans `images/<numéro>/`, et `tools/out/<numéro>.html` reçoit les diapositives à coller dans la page.

Une scène = un nom, une légende, un texte alternatif, et `play(page, context, format)` qui amène la page dans l'état à photographier (voir `tools/scenes/73.mjs`). Quand les deux captures ne montrent pas la même chose (la barre de gauche n'existe que sur ordinateur, un bouton reste sous l'écran du téléphone), le texte alternatif peut être donné par format : `alt: { desktop: "…", mobile: "…" }` (voir `tools/scenes/187.mjs`).

### La galerie dans une page

`gallery.css` dans le `<head>`, `gallery.js` avant `</body>`, puis ce bloc avec les diapositives de `tools/out/<numéro>.html` :

```html
<div class="gallery" data-gallery role="region" aria-roledescription="carrousel" aria-label="Captures d'écran de l'issue #73">
  <div class="gallery-controls" hidden>
    <button type="button" class="gallery-button" data-gallery-previous aria-label="Capture précédente">←</button>
    <span class="gallery-count" aria-live="polite"></span>
    <button type="button" class="gallery-button" data-gallery-next aria-label="Capture suivante">→</button>
  </div>
  <ul class="gallery-track" tabindex="0" aria-label="Captures, défilement horizontal">
    <!-- les <li class="slide"> -->
  </ul>
</div>
```

Pas de défilement automatique ; sans JavaScript, les captures défilent en largeur.

## Les vidéos des parcours

Quatre films d'environ 45 secondes, sans son, dans `videos/` : `visiteur`, `participant`, `organisateur`, `admin`. Un bandeau **sous** l'image dit chaque étape. Tout est fictif : personnes, structures, événements ; les photos sont des dessins (`tools/videos/demo-data.mjs`), et la carte reste grise (rien ne part sur Internet).

1. Ici, la fausse API des vidéos (à la place de celle d'Epika, même port) : `node tools/videos/demo-api.mjs`
2. Dans le dépôt Epika, dossier `frontend`, Epika en production :
   ```
   $env:API_URL="http://127.0.0.1:4010"; npm run build; npm run start -- -p 3100
   ```
   Ouvrir une fois l'accueil et « Créer un événement » : la première visite peut encore montrer d'anciennes catégories gardées en cache.
3. Ici, avec le chemin d'un `ffmpeg` (H.264), qui fabrique les fichiers `.mp4` :
   ```
   $env:FFMPEG="C:/chemin/vers/ffmpeg.exe"; node tools/videos/record.mjs visiteur participant organisateur admin
   ```

Un parcours = un fichier de `tools/videos/journeys/` : `open(page)` prépare les données, `play({ say, click, type, show, pause })` joue la scène ; `say("…")` change la phrase du bandeau. Les phrases et leur moment vont dans `tools/out/<parcours>.json`, pour écrire la version texte. L'ordinateur ne doit pas se mettre en veille pendant l'enregistrement.

## Déploiement

Vercel, projet relié à ce dépôt : chaque push sur `main` met le site à jour.
Réglages : Framework Preset « Other », aucune commande de build, dossier de sortie = la racine.
