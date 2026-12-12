/**
 * The logo becomes optional (#276): the step « Vérifier » with what blocks (the description) apart from what is only
 * advised (the logo), the same event ready without a logo, « Ma structure » of an association then of a town, the
 * section « Logo (facultatif) », and the public page with the initials. Against Epika's production with the account
 * and event routes replaced by page.route, as in the scenes of #86. Fictitious person (Camille Martin) and
 * organizations (Comité des fêtes du village, Mairie de Valfleur); La Farlède is a real town, public.
 */

const camille = { id: 1, email: "camille.martin@example.com", firstName: "Camille", lastName: "Martin", phone: null, city: null, roles: ["ROLE_USER"], emailVerified: true };

/** Approved, a description long enough, neither a logo nor a coat of arms. */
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

const COMITE_WITHOUT_DESCRIPTION = { ...COMITE, description: null, profileComplete: false, missingProfileFields: ["description"] };

const MAIRIE = {
    ...COMITE,
    name: "Mairie de Valfleur",
    slug: "mairie-de-valfleur",
    type: "government",
    registrationNumber: "00000000000000",
    postalCode: "83999",
    city: "Valfleur",
    description: "La mairie annonce ici les fêtes, les marchés, les concerts et les rendez-vous de la commune, tout au long de l'année.",
};

/** A draft with everything a visitor needs. */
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

/** The message of PublicationBlocker::ProfileDescription, as the API answers it. */
const DESCRIPTION_BLOCKER = {
    code: "profile_description",
    field: "organization.description",
    message: "Complétez le profil de votre structure : il manque une description d'au moins 80 caractères.",
};

const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

/** Camille logged in, managing this organization. */
async function logIn(page, organization, event = CHORALE) {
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

/** The step « Vérifier », from its title. */
async function openReview(page) {
    await page.goto("/mon-espace/structure/evenements/4?etape=verifier");
    await page.getByRole("heading", { level: 2, name: "Conseil" }).waitFor();
    await scrollTo(page.getByRole("heading", { level: 1, name: "Vérifier et publier" }));
    await rest(page);
}

/** « Ma structure », from its box « Profil public ». */
async function openOrganization(page) {
    await page.goto("/mon-espace/structure");
    await page.getByRole("heading", { level: 4, name: "Conseil" }).waitFor();
    await scrollTo(page.getByRole("heading", { level: 3, name: "Profil public" }), "center");
    await rest(page);
}

export const scenes = [
    {
        name: "ce-qui-manque-et-le-conseil",
        caption: "L'étape « Vérifier » d'un événement, quand la structure n'a ni présentation ni logo. En jaune, la seule information exigée : la présentation. En blanc, à part, un simple conseil : le logo.",
        alt: "L'étape « Vérifier et publier » : une boîte jaune « Presque prêt : une information manque pour publier » demande une description d'au moins 80 caractères ; en dessous, une boîte blanche « Conseil » propose d'ajouter un logo.",
        async play(page) {
            await logIn(page, COMITE_WITHOUT_DESCRIPTION, { ...CHORALE, publicationBlockers: [DESCRIPTION_BLOCKER], canPublish: false, allowedActions: ["edit", "delete"] });
            await openReview(page);
        },
    },
    {
        name: "tout-est-pret-sans-logo",
        caption: "La présentation écrite, tout est prêt : l'événement peut être publié sans logo. Le conseil reste, sans rien empêcher.",
        alt: "L'étape « Vérifier et publier » : la boîte « Tout est prêt », puis la boîte « Conseil » avec le lien « Ajouter un logo », et le bouton « Publier l'événement ».",
        async play(page) {
            await logIn(page, COMITE);
            await openReview(page);
        },
    },
    {
        name: "ma-structure",
        caption: "Dans « Ma structure », le profil est dit complet avec la présentation seule. Le même conseil est rangé dans l'encadré.",
        alt: "L'encadré « Profil public » : « Votre profil est complet : vos visiteurs voient votre présentation et vos liens. », le bouton « Modifier mon profil », puis la boîte « Conseil » avec le lien « Ajouter un logo ».",
        async play(page) {
            await logIn(page, COMITE);
            await openOrganization(page);
        },
    },
    {
        name: "une-mairie",
        caption: "Pour une mairie, le conseil parle aussi du blason : l'un ou l'autre suffit pour qu'il disparaisse.",
        alt: "L'encadré « Profil public » d'une mairie : la boîte « Conseil » propose d'ajouter un logo ou un blason.",
        async play(page) {
            await logIn(page, MAIRIE);
            await openOrganization(page);
        },
    },
    {
        name: "logo-facultatif",
        caption: "Sur la page du profil, « facultatif » est écrit dans le titre de la section, avec ce qui s'affiche sans image.",
        alt: "La section « Logo (facultatif) » : la phrase « Sans image, les initiales de votre structure s'affichent sur votre page. », puis le champ pour choisir un logo et la case sur les droits.",
        async play(page) {
            await logIn(page, COMITE);
            await page.goto("/mon-espace/structure/profil");
            await scrollTo(page.getByRole("heading", { level: 2, name: "Logo (facultatif)" }));
            await rest(page);
        },
    },
    {
        name: "les-initiales",
        caption: "Ce que voient les visiteurs sans logo : les initiales de la structure, à côté de son nom.",
        alt: "La page publique du « Club de plongée » : un carré bleu marine avec les initiales, le nom, « Association » et la ville.",
        async play(page) {
            await page.goto("/structures/club-de-plongee");
            await page.getByRole("heading", { level: 1 }).waitFor();
            await rest(page);
        },
    },
];
