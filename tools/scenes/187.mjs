/**
 * « Mon espace » and its sidebar (#187): the sidebar from 1024 px, the page in blocks (banner and pills, the next
 * event, « Ma structure », « Mes favoris » in small cards, « Mes informations » and « Mot de passe », « Administration »,
 * « Supprimer mon compte »), the pages « Mes informations » and « Mot de passe », the frames kept while the favourites
 * load, and the page with its text enlarged to 200 %. Against Epika's production with the account and the favourites
 * replaced by page.route, as in Epika's own end-to-end tests. Fictitious people (Jane Doe, manager; Ada Lovelace,
 * administrator), organization and events; La Farlède, Toulon and Hyères are real towns, public.
 */

const ORGANIZATION = { name: "Comité des fêtes de La Farlède", slug: "comite-des-fetes-de-la-farlede", status: "approved" };

const jane = { id: 2, email: "jane.doe@example.com", firstName: "Jane", lastName: "Doe", phone: "0612345678", city: "La Farlède", roles: ["ROLE_USER"], emailVerified: true, organization: ORGANIZATION };
const camille = { ...jane, id: 3, email: "camille.martin@example.com", firstName: "Camille", lastName: "Martin", phone: null, city: null, organization: null };
const ada = { ...jane, id: 1, email: "ada.lovelace@example.com", firstName: "Ada", lastName: "Lovelace", phone: null, roles: ["ROLE_USER", "ROLE_ADMIN"] };

const DAY = 24 * 3600 * 1000;

/** A favourite to come, « days » from now at 20:30 Paris time (the clock of the capture). */
function favourite(slug, title, city, days, more = {}) {
    const start = new Date(Date.now() + days * DAY);
    start.setUTCHours(19, 30, 0, 0);

    return {
        slug,
        title,
        organizerName: "Comité des fêtes de La Farlède",
        city,
        start: start.toISOString(),
        end: new Date(start.getTime() + 3 * 3600 * 1000).toISOString(),
        otherDates: 0,
        cancelled: false,
        free: true,
        priceKnown: true,
        categoryLabel: "Spectacles",
        categorySlug: "spectacles",
        ...more,
    };
}

const FAVOURITES = [
    favourite("bal-du-village-la-farlede", "Bal du village", "La Farlède", 1),
    favourite("concert-de-noel-toulon", "Concert de Noël", "Toulon", 4, { free: false, priceKnown: false }),
    favourite("marche-de-noel-hyeres", "Marché de Noël", "Hyères", 9),
];

const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

/** Logs this person in and plays the favourites API (5 to come, the next three listed); « hold » never answers the list. */
async function logIn(page, user, { hold = false } = {}) {
    await page.route("**/api/me", (route) => route.fulfill(json(user)));
    await page.route("**/api/me/favorites/slugs", (route) => route.fulfill(json({ slugs: FAVOURITES.map(({ slug }) => slug) })));
    await page.route(/\/api\/me\/favorites(\?.*)?$/, (route) => (hold ? undefined : route.fulfill(json({ items: FAVOURITES, totalItems: 5, page: 1, itemsPerPage: 3 }))));
}

/** No caret, no hover, no focus ring left by the script in the shot. */
async function rest(page) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
}

/** Brings a block to the top of the screen (under the header). */
async function scrollTo(page, name) {
    await page.getByRole("region", { name }).evaluate((section) => window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY - 16));
}

export const scenes = [
    {
        name: "mon-espace",
        caption: "« Mon espace » d'une organisatrice : à gauche, la barre de navigation de tout l'espace (à partir de 1 024 px) ; en haut, le bandeau qui dit l'essentiel en deux pastilles, puis son prochain rendez-vous, avec le temps qu'il reste, et sa structure, avec « Mes événements » en bouton.",
        alt: {
            desktop: "La page « Mon espace » de Jane Doe. À gauche, la barre bleu nuit : Mon espace (sélectionné), Mes favoris, Espace organisateur (Ma structure, Mon profil public, Mes événements), Mon compte (Mes informations, Mot de passe), Se déconnecter. Le bandeau : les initiales JD, « Mon espace », « Bonjour Jane ! », les pastilles « 5 favoris à venir » et « Structure validée ». Le bloc « Votre prochain rendez-vous » : Bal du village, dimanche 6 décembre à 20 h 30, La Farlède, pastille « Demain ». La bande « Ma structure » : Comité des fêtes de La Farlède, Validée, le bouton « Mes événements » et les liens « Ma structure » et « Mon profil public ».",
            mobile: "La page « Mon espace » de Jane Doe, sans barre de gauche. Le bandeau : les initiales JD, « Mon espace », « Bonjour Jane ! », puis les pastilles « 5 favoris à venir » et « Structure validée » l'une sous l'autre. En dessous, le haut du bloc « Votre prochain rendez-vous » : l'image, puis Bal du village. En bas de l'écran, la barre Accueil, Événements, Favoris, Compte (sélectionné).",
        },
        async play(page) {
            await logIn(page, jane);
            await page.goto("/mon-espace");
            await page.getByRole("region", { name: "Votre prochain rendez-vous" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "mes-favoris-et-mon-compte",
        caption: "Plus bas : les trois prochains favoris en petites cartes (côte à côte sur ordinateur, à faire glisser du doigt sur téléphone), puis « Mes informations » et « Mot de passe », lus d'un coup d'œil et modifiés chacun sur sa page.",
        alt: {
            desktop: "Le bloc « Mes favoris » avec le lien « Voir tous mes favoris (5) » et trois cartes : Bal du village, Gratuit, La Farlède ; Concert de Noël, Tarif : voir la fiche, Toulon ; Marché de Noël, Gratuit, Hyères. Puis, côte à côte, le bloc « Mes informations » (Nom : Jane Doe, E-mail, Téléphone : 06 12 34 56 78, Ville par défaut : La Farlède, lien « Modifier mes informations ») et le bloc « Mot de passe » (lien « Changer mon mot de passe »), et la bande « Supprimer mon compte » avec son bouton.",
            mobile: "Le bloc « Mes favoris » : la carte Bal du village (Gratuit, La Farlède) en entier et, à droite, le bord de la carte suivante, coupé, qui invite à faire glisser ; sous les cartes, le lien « Voir tous mes favoris (5) ». Puis le haut du bloc « Mes informations » : Nom, E-mail, Téléphone.",
        },
        async play(page) {
            await logIn(page, jane);
            await page.goto("/mon-espace");
            await page.getByRole("region", { name: "Mes favoris" }).getByRole("article").first().waitFor();
            await scrollTo(page, "Mes favoris");
            await rest(page);
        },
    },
    {
        name: "une-participante",
        caption: "Une participante sans structure : à la place de « Ma structure », « Devenir organisateur » et le bouton pour déclarer la sienne. Son menu n'a que ce qui la concerne.",
        alt: {
            desktop: "La page « Mon espace » de Camille Martin. Dans la barre de gauche, le groupe « Espace organisateur » n'a qu'une entrée, « Devenir organisateur ». Le bloc « Votre prochain rendez-vous », puis la bande « Devenir organisateur » : « Vous organisez des événements pour une association, une collectivité ou une entreprise ? Déclarez votre structure pour les publier sur Epika. », avec le bouton « Déclarer ma structure » à droite. Puis le bloc « Mes favoris » et ses trois cartes.",
            mobile: "La page « Mon espace » de Camille Martin : le bas du bloc « Votre prochain rendez-vous », puis le bloc « Devenir organisateur » : « Vous organisez des événements pour une association, une collectivité ou une entreprise ? Déclarez votre structure pour les publier sur Epika. », avec le bouton « Déclarer ma structure » sur toute la largeur. Puis le haut du bloc « Mes favoris ».",
        },
        async play(page) {
            await logIn(page, camille);
            await page.goto("/mon-espace");
            await page.getByRole("region", { name: "Votre prochain rendez-vous" }).waitFor();
            await scrollTo(page, "Devenir organisateur");
            await page.evaluate(() => window.scrollBy(0, -260));
            await rest(page);
        },
    },
    {
        name: "administration-et-suppression",
        caption: "En bas de la page d'une administratrice : le chemin vers les structures à valider, puis la suppression du compte, toujours en dernier. Un compte administrateur ne peut pas se supprimer lui-même : la page dit pourquoi, sans bouton.",
        alt: {
            desktop: "Le bas de la page « Mon espace » d'Ada Lovelace. La barre de gauche a un groupe de plus, « Administration », avec « Structures ». Les blocs « Mes informations » (Téléphone : Non renseigné) et « Mot de passe », la bande « Administration » (« Les structures déclarées qui attendent votre validation, celles à revoir et les suspendues. », lien « Voir les structures ») et la bande « Supprimer mon compte », sans bouton : « Un compte administrateur ne peut pas être supprimé depuis « Mon espace ». Demandez à un autre administrateur de vous retirer ce rôle, puis supprimez votre compte. »",
            mobile: "Le bas de la page « Mon espace » d'Ada Lovelace : le bloc « Administration » (« Les structures déclarées qui attendent votre validation, celles à revoir et les suspendues. », lien « Voir les structures »), puis le bloc « Supprimer mon compte », sans bouton : « Un compte administrateur ne peut pas être supprimé depuis « Mon espace ». Demandez à un autre administrateur de vous retirer ce rôle, puis supprimez votre compte. »",
        },
        async play(page, context, format) {
            await logIn(page, ada);
            await page.goto("/mon-espace");
            await page.getByRole("region", { name: "Votre prochain rendez-vous" }).waitFor();
            // On a phone, the blocks stack: the two bands of the scene are further down.
            await scrollTo(page, format === "mobile" ? "Administration" : "Mes informations");
            await rest(page);
        },
    },
    {
        name: "mes-informations",
        caption: "« Modifier mes informations » ouvre leur page, où le formulaire a toute la largeur. Après l'enregistrement, on y reste et on lit le message ; « Mon espace » montre aussitôt le nouveau prénom.",
        alt: {
            desktop: "La page « Mes informations » : le formulaire avec les champs Prénom (Jane), Nom (Doe), Téléphone (facultatif), Ville par défaut (facultatif), l'adresse e-mail, qui ne se modifie pas ici, et le bouton « Enregistrer ». La barre de gauche montre « Mes informations » sélectionné dans le groupe « Mon compte ».",
            mobile: "La page « Mes informations » : le lien « Retour à Mon espace » au-dessus du titre, puis le formulaire, un champ sous l'autre : Prénom (Jane), Nom (Doe), Téléphone (facultatif), Ville par défaut (facultatif) ; le bouton « Enregistrer » est plus bas.",
        },
        async play(page) {
            await logIn(page, jane);
            await page.goto("/mon-espace/informations");
            await page.getByRole("button", { name: "Enregistrer" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "mot-de-passe",
        caption: "« Changer mon mot de passe » a sa page aussi : le mot de passe actuel, le nouveau deux fois. Tous les appareils sont déconnectés ensuite, et la page de connexion le dit.",
        alt: {
            desktop: "La page « Changer mon mot de passe » : « Après le changement, tous vos appareils sont déconnectés », puis les champs « Mot de passe actuel », « Nouveau mot de passe » avec son astuce et sa jauge, « Confirmer le nouveau mot de passe », et le bouton « Changer le mot de passe ». La barre de gauche montre « Mot de passe » sélectionné.",
            mobile: "La page « Changer mon mot de passe » : le lien « Retour à Mon espace » au-dessus du titre, « Après le changement, tous vos appareils sont déconnectés », puis les champs « Mot de passe actuel » et « Nouveau mot de passe » avec son astuce et sa jauge ; la confirmation et le bouton sont plus bas.",
        },
        async play(page) {
            await logIn(page, jane);
            await page.goto("/mon-espace/mot-de-passe");
            await page.getByRole("button", { name: "Changer le mot de passe" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "pendant-le-chargement",
        caption: "Pendant que les favoris arrivent, des cadres pâles de la taille exacte des vrais blocs gardent leur place : rien ne saute quand ils apparaissent. Un lecteur d'écran entend seulement « Chargement de vos favoris… ».",
        alt: {
            desktop: "La page « Mon espace » pendant le chargement : dans le bandeau, une pastille vide à la place des favoris ; un grand cadre turquoise pâle à la place du prochain rendez-vous ; la bande « Ma structure », déjà là ; puis le haut du bloc « Mes favoris » avec trois cartes pâles.",
            mobile: "La page « Mon espace » pendant le chargement : dans le bandeau, une pastille vide au-dessus de « Structure validée » ; dessous, un grand cadre turquoise pâle, de la hauteur du futur bloc « Votre prochain rendez-vous ».",
        },
        async play(page) {
            await logIn(page, jane, { hold: true });
            await page.goto("/mon-espace");
            await page.getByRole("region", { name: "Ma structure" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "texte-agrandi",
        caption: "Avec le texte agrandi à 200 %, comme le règle une personne malvoyante : la page passe d'elle-même sur une colonne, rien ne sort de l'écran et les pastilles passent sous le bonjour au lieu de le recouvrir. La capture montre aussi un défaut : le titre « Mon espace », écrit en pixels fixes, ne grandit pas avec le reste.",
        alt: {
            desktop: "La page « Mon espace » sur ordinateur, texte agrandi à 200 % : l'en-tête sur deux lignes, la barre de gauche plus large, et le bandeau : les initiales, « Mon espace » (resté petit), « Bonjour Jane ! » et, en dessous, les pastilles « 5 favoris à venir » et « Structure validée ».",
            mobile: "La page « Mon espace » sur téléphone, texte agrandi à 200 % : le bandeau, avec « Mon espace » (resté petit), « Bonjour Jane ! » sur deux lignes, puis les pastilles « 5 favoris à venir » et « Structure validée », l'une sous l'autre, leur texte passé à la ligne : rien ne déborde.",
        },
        async play(page, context, format) {
            await logIn(page, jane);
            await page.goto("/mon-espace");
            await page.getByRole("region", { name: "Votre prochain rendez-vous" }).waitFor();
            await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
            // On a phone, the header alone fills the screen: down to the pills.
            if (format === "mobile") {
                await page.getByRole("heading", { level: 1 }).evaluate((title) => window.scrollTo(0, title.getBoundingClientRect().top + window.scrollY - 24));
            }
            await rest(page);
        },
    },
];
