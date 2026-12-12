/**
 * The marks of the fields in the event form (#277): the legend and the star at the creation, « Pour publier » beside
 * « (facultatif) », the programme and its PDF folded then opened, the place, the contact details whose mark follows the
 * way to book, and the last step, optional as a whole. Against Epika's production with the account and event routes
 * replaced by page.route, as in the scenes of #276. Fictitious person (Camille Martin) and organization (Comité des
 * fêtes du village); La Farlède is a real town, public.
 */

const camille = { id: 1, email: "camille.martin@example.com", firstName: "Camille", lastName: "Martin", phone: null, city: null, roles: ["ROLE_USER"], emailVerified: true };

const COMITE = {
    name: "Comité des fêtes du village",
    slug: "comite-des-fetes-du-village",
    type: "nonprofit",
    registrationNumber: "W831000000",
    postalCode: "83210",
    city: "La Farlède",
    status: "approved",
    lastDecision: { status: "approved", reason: null, processedAt: "2026-11-18T10:00:00+01:00", automatic: false },
    trust: { level: "confirmed", probationEndsAt: null },
    description: "Le comité organise le bal d'été, le marché de Noël et le vide-grenier du village, toute l'année, avec ses bénévoles.",
    logoUrl: null,
    crestUrl: null,
    street: null,
    website: null,
    facebookUrl: null,
    instagramUrl: null,
    profileComplete: true,
    missingProfileFields: [],
};

/** A draft without photo nor programme. */
const CHORALE = {
    id: 4,
    slug: "concert-de-la-chorale-la-farlede",
    status: "draft",
    publicUrl: null,
    timezone: "Europe/Paris",
    title: "Concert de la chorale",
    shortDescription: "La chorale du village chante l'hiver à la salle des fêtes.",
    description: "Une heure et demie de chansons françaises et de chants du monde, puis un verre offert par le comité.",
    primarySubcategory: "concert",
    subcategories: [],
    occurrences: [{ startAt: "2027-01-23T20:30:00+01:00", endAt: "2027-01-23T22:30:00+01:00" }],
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
    contactPhone: null,
    contactEmail: null,
    bookingMode: "external_link",
    externalBookingUrl: "https://billetterie.example.org/concert-de-la-chorale",
    cancellationReason: null,
    firstPublishedAt: null,
    publicationBlockers: [],
    canPublish: true,
    allowedActions: ["edit", "publish", "delete"],
    photos: [],
    programPdfUrl: null,
    programSteps: [],
    viewCount: 0,
};

const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

/** Camille logged in, managing this organization. */
async function logIn(page, event = CHORALE, organization = COMITE) {
    await page.route("**/api/me", (route) => route.fulfill(json({ ...camille, organization: { name: organization.name, slug: organization.slug, status: organization.status } })));
    await page.route("**/api/me/organization", (route) => route.fulfill(json(organization)));
    await page.route(/\/api\/me\/organization\/events\/4$/, (route) => route.fulfill(json(event)));
}

/** No caret, no hover, no focus ring left by the script in the shot. */
async function rest(page) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
}

/** Brings an element to the top of the screen, or to its middle. */
async function scrollTo(locator, block = "start") {
    await locator.waitFor();
    await locator.evaluate((element, where) => {
        element.scrollIntoView({ block: where });
        if (where === "start") {
            window.scrollBy(0, -16);
        }
    }, block);
}

/** A step of the draft, from its title. */
async function openStep(page, step, title) {
    await page.goto(`/mon-espace/structure/evenements/4?etape=${step}`);
    await page.getByRole("heading", { level: 1, name: title }).waitFor();
    await page.getByRole("list", { name: "Légende des champs" }).waitFor();
    await scrollTo(page.getByRole("heading", { level: 1, name: title }));
    await rest(page);
}

export const scenes = [
    {
        name: "la-legende-et-l-etoile",
        caption: "En haut de chaque étape, une légende explique les trois marques. L'étoile rouge : sans cette réponse, l'étape n'est pas enregistrée.",
        alt: "L'étape « L'essentiel » : la légende « * obligatoire pour enregistrer », « Pour publier : demandé seulement à la publication », « (facultatif) : vous pouvez passer », puis les champs « Titre de l'événement » et « Catégorie », marqués d'une étoile rouge.",
        async play(page) {
            await logIn(page);
            await page.goto("/mon-espace/structure/evenements/nouveau");
            await scrollTo(page.getByRole("heading", { level: 1, name: "L'essentiel" }));
            await rest(page);
        },
    },
    {
        name: "pour-publier-ou-facultatif",
        caption: "Deux marques côte à côte : la description courte peut attendre, mais il la faudra pour publier ; la description complète peut être passée.",
        alt: "L'étape « Présentation » : « Description courte » porte la pastille « Pour publier », « Description complète » la mention « (facultatif) ».",
        async play(page) {
            await logIn(page);
            await openStep(page, "presentation", "Présentation");
        },
    },
    {
        name: "le-programme-replie",
        caption: "L'étape des photos : le programme et son PDF tiennent chacun en un bouton, tant que personne n'en a besoin.",
        alt: "L'étape « Photos et programme » : trois parties marquées « (facultatif) », avec les boutons « Ajouter une photo », « Ajouter un programme » et « Ajouter un PDF du programme ».",
        async play(page) {
            await logIn(page);
            await openStep(page, "photos", "Photos et programme");
            await scrollTo(page.getByRole("heading", { level: 2, name: /^Photos/ }));
        },
    },
    {
        name: "le-programme-ouvert",
        caption: "Le programme ouvert, avec une première étape. Le programme est facultatif, mais une étape ajoutée a besoin d'un libellé : il porte l'étoile.",
        alt: "La partie « Programme (facultatif) » ouverte : « Étape 1 », son libellé marqué d'une étoile et rempli « Ouverture des portes », le jour et l'heure marqués « (facultatif) », puis le bouton « Ajouter une étape ».",
        async play(page) {
            await logIn(page);
            await openStep(page, "photos", "Photos et programme");
            await page.getByRole("button", { name: "Ajouter un programme" }).click();
            await page.getByRole("button", { name: "Ajouter une étape" }).click();
            await page.getByRole("group", { name: "Étape 1" }).getByLabel(/^Libellé/).fill("Ouverture des portes");
            await page.getByRole("group", { name: "Étape 1" }).getByLabel(/^Heure/).fill("20:00");
            await scrollTo(page.getByRole("heading", { level: 2, name: /^Programme/ }));
            await rest(page);
        },
    },
    {
        name: "le-lieu",
        caption: "Le lieu : l'adresse et la ville sont demandées pour publier, le nom du lieu et le code postal sont facultatifs.",
        alt: {
            desktop: "L'étape « Le lieu » : « Adresse » et « Ville » portent la pastille « Pour publier », « Nom du lieu » et « Code postal » la mention « (facultatif) ».",
            mobile: "L'étape « Le lieu » : « Nom du lieu » porte la mention « (facultatif) », « Adresse » et « Ville » la pastille « Pour publier ».",
        },
        async play(page) {
            await logIn(page);
            await openStep(page, "lieu", "Le lieu");
        },
    },
    {
        name: "les-coordonnees",
        caption: "La marque suit le choix : quand on réserve en contactant l'organisateur, ses coordonnées deviennent nécessaires pour publier. Avec un lien de réservation, elles sont facultatives.",
        alt: "L'étape « Tarif et réservation » : la réservation se fait en contactant l'organisateur, et le groupe « Vos coordonnées », avec le téléphone et l'e-mail, porte la pastille « Pour publier ».",
        async play(page) {
            await logIn(page, { ...CHORALE, bookingMode: "contact", externalBookingUrl: null, contactPhone: "04 00 00 00 00" });
            await openStep(page, "tarif", "Tarif et réservation");
            await scrollTo(page.getByText("Vos coordonnées"), "center");
        },
    },
    {
        name: "une-etape-facultative",
        caption: "Quand toute une étape est facultative, son titre le dit, une seule fois. Aucun champ ne le répète.",
        alt: "L'étape « Pour aller plus loin (facultatif) » : la légende, le champ « Accessibilité » et les pastilles des précisions, sans aucune marque.",
        async play(page) {
            await logIn(page);
            await openStep(page, "infos", /^Pour aller plus loin/);
        },
    },
];
