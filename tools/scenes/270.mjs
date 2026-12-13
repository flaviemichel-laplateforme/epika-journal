/**
 * Publishing on behalf of an organization nobody has claimed (#270), told as one story: Ada, an administrator, finds
 * « Office culturel de la vallée » by its name, opens its page, types an event in for it, checks which contact will be
 * public, reads the preview; then an organization claimed meanwhile is refused. Against Epika's production with the
 * account and the API routes replaced by page.route, as in the scenes of #88. Fictitious person (Ada Lovelace),
 * organizations and events; La Farlède is a real town, public.
 */

const ada = { id: 9, email: "ada.lovelace@example.com", firstName: "Ada", lastName: "Lovelace", phone: null, city: null, roles: ["ROLE_USER", "ROLE_ADMIN"], emailVerified: true, organization: null };

const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
const EMPTY_TILE = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

const organization = (changes) => ({
    type: "unknown",
    registrationNumber: null,
    postalCode: "83210",
    city: "La Farlède",
    status: "unclaimed",
    trust: null,
    declaredAt: "2026-12-04T08:00:00+01:00",
    declarant: null,
    verification: null,
    reasons: [],
    sameNumberHolders: [],
    history: [],
    decidedAt: null,
    probationEndsAt: null,
    ...changes,
});

const OFFICE = organization({ id: 14, name: "Office culturel de la vallée", slug: "office-culturel-de-la-vallee" });
const COMITE = organization({
    id: 15,
    name: "Office des fêtes du village",
    slug: "office-des-fetes-du-village",
    type: "nonprofit",
    registrationNumber: "W831000000",
    status: "approved",
    trust: { level: "confirmed", probationEndsAt: null },
    declaredAt: "2026-11-18T10:00:00+01:00",
    declarant: { firstName: "Camille", lastName: "Martin", email: "camille.martin@example.com", emailVerified: true },
    history: [{ status: "approved", reason: null, processedAt: "2026-11-18T10:00:00+01:00", automatic: false, reviewer: "Grace Hopper" }],
    decidedAt: "2026-11-18T10:00:00+01:00",
});

/** The event Ada types in: booking by contact, the contact of the organization. */
const CONCERT = {
    id: 42,
    slug: "concert-de-nouvel-an-la-farlede",
    status: "draft",
    publicUrl: null,
    timezone: "Europe/Paris",
    title: "Concert de Nouvel An",
    shortDescription: "L'orchestre de la vallée joue valses et polkas pour fêter la nouvelle année.",
    description: "Une heure et demie de musique viennoise, puis un verre offert à tous.",
    primarySubcategory: "concert",
    subcategories: [],
    occurrences: [{ startAt: "2027-01-09T20:30:00+01:00", endAt: "2027-01-09T22:00:00+01:00" }],
    venueName: "Salle des fêtes",
    address: "Place de la Mairie",
    postalCode: "83210",
    city: "La Farlède",
    placedOnMap: true,
    latitude: 43.1627,
    longitude: 6.0415,
    price: "0.00",
    priceDetails: null,
    minimumAge: null,
    maximumAge: null,
    practicalInfo: null,
    accessibility: "Salle de plain-pied, accessible en fauteuil roulant.",
    catering: null,
    parkingAccess: null,
    equipmentProvided: null,
    physicalRequirements: null,
    contactPhone: "04 00 00 00 00",
    contactEmail: "contact@office-culturel.example.org",
    bookingMode: "contact",
    externalBookingUrl: null,
    cancellationReason: null,
    firstPublishedAt: null,
    publicationBlockers: [],
    canPublish: true,
    allowedActions: ["edit", "publish", "delete"],
    photos: [],
    programPdfUrl: null,
    programSteps: [{ label: "Ouverture des portes", startsAt: "2027-01-09T20:00:00+01:00" }, { label: "Verre offert", startsAt: "2027-01-09T22:00:00+01:00" }],
    viewCount: 0,
    suspension: null,
};

const line = (changes) => ({ occurrenceCount: 1, firstPublishedAt: null, viewCount: 0, ...changes });
const LINES = [
    line({ id: 42, title: CONCERT.title, slug: CONCERT.slug, status: "draft", nextOccurrenceStart: "2027-01-09T20:30:00+01:00", lastOccurrenceEnd: "2027-01-09T22:00:00+01:00" }),
    line({
        id: 41,
        title: "Exposition « La vallée en hiver »",
        slug: "exposition-la-vallee-en-hiver",
        status: "published",
        nextOccurrenceStart: "2026-12-19T10:00:00+01:00",
        lastOccurrenceEnd: "2026-12-20T18:00:00+01:00",
        occurrenceCount: 2,
        firstPublishedAt: "2026-12-12T10:00:00+01:00",
        viewCount: 36,
    }),
];

async function logInAsAda(page) {
    const all = [OFFICE, COMITE];
    await page.route("https://data.geopf.fr/**", (route) => route.fulfill({ contentType: "image/png", body: EMPTY_TILE }));
    await page.route("**/api/me", (route) => route.fulfill(json(ada)));
    await page.route(/\/api\/admin\/organizations\?/, (route) => route.fulfill(json({ items: all, totalItems: all.length, page: 1, itemsPerPage: 20 })));
    await page.route(/\/api\/admin\/organizations\/\d+$/, (route) => route.fulfill(json(all.find((each) => route.request().url().endsWith(`/${each.id}`)))));
    await page.route(/\/api\/admin\/organizations\/14\/events\?/, (route) => route.fulfill(json({ items: LINES, totalItems: LINES.length, page: 1, itemsPerPage: 20 })));
    await page.route(/\/api\/admin\/organizations\/14\/events\/42$/, (route) => route.fulfill(json(CONCERT)));
}

/** No caret, no hover, no focus ring left by the script in the shot. */
async function rest(page) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
}

async function scrollTo(page, locator, above = 16) {
    await locator.waitFor();
    await locator.evaluate((element) => element.scrollIntoView({ block: "start" }));
    await page.evaluate((space) => window.scrollBy(0, -space), above);
}

const EVENTS = "/admin/structures/14/evenements";
const banner = (page) => page.getByText(/structure non revendiquée/);

async function openStep(page, step, title) {
    await page.goto(`${EVENTS}/42?etape=${step}`);
    await page.getByRole("heading", { level: 1, name: title }).waitFor();
}

export const scenes = [
    {
        name: "la-recherche",
        caption: "« Toutes » : le seul onglet qui montre aussi les structures importées que personne n'a revendiquées. On les trouve par leur nom, sans se soucier des accents ni des majuscules.",
        alt: {
            desktop: "La page « Structures » de l'administration après une recherche sur « office » : le champ « Nom de la structure », les onglets À traiter, À revoir, Suspendues et Toutes, sélectionné, « 2 structures pour « office ». », puis la carte « Office culturel de la vallée », marquée « Structure importée, à revendiquer ».",
            mobile: "La page « Structures » après une recherche sur « office » : les onglets, « Toutes » sélectionné, « 2 structures pour « office ». », puis la carte « Office culturel de la vallée », marquée « Structure importée, à revendiquer ».",
        },
        async play(page, context, format) {
            await logInAsAda(page);
            await page.goto("/admin/structures?file=toutes&q=office");
            await page.getByRole("heading", { level: 2, name: OFFICE.name }).waitFor();
            if (format === "mobile") {
                await scrollTo(page, page.getByRole("navigation", { name: "Files des structures" }));
            }
            await rest(page);
        },
    },
    {
        name: "la-fiche-de-la-structure",
        caption: "La page d'une structure non revendiquée : un bouton pour publier à sa place, et les événements déjà saisis pour elle, avec les mêmes boutons que dans « Mes événements ».",
        alt: {
            desktop: "La page « Office culturel de la vallée », marquée « Structure importée, à revendiquer » : l'encadré « Événements saisis au nom de la structure », le bouton « Publier un événement pour cette structure », « 2 événements. », puis « Concert de Nouvel An », Brouillon, avec Vérifier et publier, Modifier et Supprimer, et « Exposition « La vallée en hiver » », Publié, avec 36 vues.",
            mobile: "La page « Office culturel de la vallée », marquée « Structure importée, à revendiquer » : l'encadré « Événements saisis au nom de la structure », le bouton « Publier un événement pour cette structure », « 2 événements. » et le début de la liste.",
        },
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures/14");
            await page.getByRole("heading", { level: 3, name: CONCERT.title }).waitFor();
            await rest(page);
        },
    },
    {
        name: "le-formulaire",
        caption: "Le même formulaire que celui des organisateurs. Le bandeau « Au nom de… » reste en haut de chaque étape : on ne peut pas oublier pour qui on écrit.",
        alt: "La première étape du formulaire, « L'essentiel » : le lien « Retour à la structure « Office culturel de la vallée » », le bandeau « Au nom de « Office culturel de la vallée » · structure non revendiquée », la barre des étapes, puis le début des champs.",
        async play(page) {
            await logInAsAda(page);
            await page.goto(`${EVENTS}/nouveau`);
            await page.getByRole("heading", { level: 1, name: "L'essentiel" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "pas-de-photo",
        caption: "Pas de photo ni de PDF ici, et le formulaire dit pourquoi : c'est à l'organisateur d'attester qu'il en a les droits. Le programme, lui, peut être écrit.",
        alt: {
            desktop: "L'étape « Programme » : deux étapes remplies, « Ouverture des portes » à 20:00 et « Verre offert » à 22:00, le bouton « Ajouter une étape », puis le message « Les photos et le programme en PDF ne s'ajoutent pas ici : c'est à l'organisateur d'attester qu'il en a les droits. Il pourra les ajouter après avoir revendiqué la structure. »",
            mobile: "La fin de l'étape « Programme » : « Verre offert » à 22:00, le bouton « Ajouter une étape », puis le message « Les photos et le programme en PDF ne s'ajoutent pas ici : c'est à l'organisateur d'attester qu'il en a les droits. Il pourra les ajouter après avoir revendiqué la structure. »",
        },
        async play(page) {
            await logInAsAda(page);
            await openStep(page, "photos", /^Programme/);
            const message = page.getByText(/ne s'ajoutent pas ici/);
            await message.waitFor();
            await message.evaluate((element) => element.scrollIntoView({ block: "center" }));
            await rest(page);
        },
    },
    {
        name: "les-coordonnees",
        caption: "Les coordonnées demandées sont celles de la structure, « jamais les vôtres ». Rien n'est rempli d'avance, et l'adresse du compte connecté est refusée.",
        alt: "L'étape du tarif : la réservation se fait en contactant la structure, et le groupe « Coordonnées de la structure », avec l'aide « Au moins l'une des deux, affichée au public. Celles de la structure, jamais les vôtres. », le téléphone et l'e-mail.",
        async play(page) {
            await logInAsAda(page);
            await openStep(page, "tarif", "Tarif et réservation");
            await page.getByText("Coordonnées de la structure").first().evaluate((element) => element.scrollIntoView({ block: "center" }));
            await rest(page);
        },
    },
    {
        name: "verifier-avant-de-publier",
        caption: "Avant de publier, l'écran montre en clair ce que le public lira : le nom de la structure, son téléphone et son e-mail.",
        alt: "L'étape « Vérifier et publier » : l'encadré « Sera publié au nom de « Office culturel de la vallée » », la phrase « Les visiteurs liront son nom, jamais le vôtre. Voici les coordonnées qu'ils verront : », le téléphone 04 00 00 00 00 et l'e-mail contact@office-culturel.example.org.",
        async play(page) {
            await logInAsAda(page);
            await openStep(page, "verifier", "Vérifier et publier");
            await page.getByRole("heading", { name: /Sera publié au nom de/ }).evaluate((element) => element.scrollIntoView({ block: "center" }));
            await rest(page);
        },
    },
    {
        name: "l-apercu",
        caption: "L'aperçu montre la page telle que le public la verra : « Organisé par » la structure. Rien n'y dit qui a écrit l'événement.",
        alt: {
            desktop: "L'aperçu de « Concert de Nouvel An » : gratuit, samedi 9 janvier 2027, de 20:30 à 22:00, « Organisé par Office culturel de la vallée ».",
            mobile: "L'aperçu de « Concert de Nouvel An » : gratuit, samedi 9 janvier 2027, de 20:30 à 22:00, « Organisé par Office culturel de la vallée ».",
        },
        async play(page) {
            await logInAsAda(page);
            await page.goto(`${EVENTS}/42/apercu`);
            await scrollTo(page, page.getByRole("heading", { level: 2, name: CONCERT.title }), 60);
            await rest(page);
        },
    },
    {
        name: "une-structure-qui-a-un-compte",
        caption: "Une structure qui a un compte gère elle-même ses événements. Même en tapant l'adresse à la main, l'administratrice n'obtient pas le formulaire.",
        alt: "La page « Publication impossible au nom de cette structure » : « Vous ne pouvez publier qu'au nom d'une structure importée que personne n'a revendiquée. « Office des fêtes du village » ne l'est pas, ou ne l'est plus : ses événements se gèrent depuis le compte qui l'a déclarée. », et le lien « Voir la structure ».",
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures/15/evenements/nouveau");
            await page.getByRole("heading", { level: 1, name: "Publication impossible au nom de cette structure" }).waitFor();
            await rest(page);
        },
    },
];
