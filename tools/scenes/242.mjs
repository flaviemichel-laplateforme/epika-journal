/**
 * The review and the suspension of organizations (#242), with its effects (#241): the tabs « À traiter », « À revoir »,
 * « Suspendues », the detail of an organization on probation, the windows « Confirmer », « Suspendre » and
 * « Réactiver », then what its manager reads: « Ma structure » with the address to contest, « Mes événements », and the
 * preview of a published event the public no longer sees. Against Epika's production with the account and the API
 * routes replaced by page.route, as in the scenes of #87. Fictitious people (Ada Lovelace, administrator; Jane Doe,
 * manager), organizations and numbers; La Farlède and Toulon are real towns, public.
 */

const ada = { id: 1, email: "ada.lovelace@example.com", firstName: "Ada", lastName: "Lovelace", phone: null, city: null, roles: ["ROLE_USER", "ROLE_ADMIN"], emailVerified: true, organization: null };

const automatic = (processedAt) => ({ status: "approved", reason: null, processedAt, automatic: true, reviewer: null });

const REVIEW = [
    {
        id: 12,
        name: "Boulangerie du Mourillon",
        type: "business",
        registrationNumber: "91245678900037",
        postalCode: "83000",
        city: "Toulon",
        declaredAt: "2026-11-25T14:58:00+01:00",
        reasons: [],
        decidedAt: "2026-11-25T15:00:04+01:00",
        probationEndsAt: "2026-12-25T15:00:04+01:00",
    },
    {
        id: 11,
        name: "Théâtre du Port",
        type: "business",
        registrationNumber: "91245678900029",
        postalCode: "83000",
        city: "Toulon",
        declaredAt: "2026-11-17T17:00:00+01:00",
        reasons: [],
        decidedAt: "2026-11-18T09:00:05+01:00",
        probationEndsAt: "2026-12-18T09:00:05+01:00",
    },
];

const SUSPENDED = [
    {
        id: 13,
        name: "Brocante de la Rade",
        type: "nonprofit",
        registrationNumber: "W833005678",
        postalCode: "83000",
        city: "Toulon",
        declaredAt: "2026-10-02T11:00:00+02:00",
        reasons: [],
        decidedAt: "2026-12-01T16:30:00+01:00",
        probationEndsAt: null,
    },
];

/** The detail shown: a company approved by the SIRET check, on probation until 18 December. */
const THEATRE = {
    id: 11,
    name: "Théâtre du Port",
    slug: "theatre-du-port",
    type: "business",
    registrationNumber: "91245678900029",
    postalCode: "83000",
    city: "Toulon",
    status: "approved",
    trust: { level: "probation", probationEndsAt: "2026-12-18T09:00:05+01:00" },
    declaredAt: "2026-11-17T17:00:00+01:00",
    declarant: { firstName: "Jane", lastName: "Doe", email: "jane.doe@example.com", emailVerified: true },
    verification: {
        outcome: "approved",
        checkedAt: "2026-11-18T09:00:04+01:00",
        lookup: "found",
        siret: "91245678900029",
        matchedName: { name: "THEATRE DU PORT", fieldLabel: "dénomination" },
        legalCategory: "5499",
        establishmentActive: true,
        legalUnitActive: true,
    },
    reasons: [],
    sameNumberHolders: [],
    history: [automatic("2026-11-18T09:00:05+01:00")],
};

const BROCANTE = {
    ...THEATRE,
    id: 13,
    name: "Brocante de la Rade",
    slug: "brocante-de-la-rade",
    type: "nonprofit",
    registrationNumber: "W833005678",
    status: "suspended",
    trust: null,
    declaredAt: "2026-10-02T11:00:00+02:00",
    verification: null,
    history: [
        { status: "suspended", reason: "Des annonces de vente sans lien avec un événement.", processedAt: "2026-12-01T16:30:00+01:00", automatic: false, reviewer: "Ada Lovelace" },
        { status: "approved", reason: null, processedAt: "2026-10-03T09:00:00+02:00", automatic: false, reviewer: "Grace Hopper" },
    ],
};

const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

/** Ada, an administrator, and the administration routes. */
async function logInAsAda(page) {
    await page.route("**/api/me", (route) => route.fulfill(json(ada)));
    await page.route(/\/api\/admin\/organizations\?/, (route) => {
        const queue = new URL(route.request().url()).searchParams.get("queue");
        const items = queue === "review" ? REVIEW : queue === "suspended" ? SUSPENDED : [];

        return route.fulfill(json({ items, totalItems: items.length, page: 1, itemsPerPage: 20 }));
    });
    await page.route(/\/api\/admin\/organizations\/11$/, (route) => route.fulfill(json(THEATRE)));
    await page.route(/\/api\/admin\/organizations\/13$/, (route) => route.fulfill(json(BROCANTE)));
}

/** Jane, manager of a suspended organization. */
const COMITE = {
    name: "Comité des fêtes de La Farlède",
    slug: "comite-des-fetes-de-la-farlede",
    type: "nonprofit",
    registrationNumber: "W833001234",
    postalCode: "83210",
    city: "La Farlède",
    status: "suspended",
    lastDecision: { status: "suspended", reason: "Plusieurs événements annoncés n'ont jamais eu lieu, d'après les signalements reçus.", processedAt: "2026-12-02T10:00:00+01:00", automatic: false },
    trust: null,
    description: null,
    logoUrl: null,
    crestUrl: null,
    street: null,
    website: null,
    facebookUrl: null,
    instagramUrl: null,
    profileComplete: true,
    missingProfileFields: [],
    contactEmail: "contact@example.org",
};
const jane = { id: 2, email: "jane.doe@example.com", firstName: "Jane", lastName: "Doe", phone: null, city: null, roles: ["ROLE_USER"], emailVerified: true, organization: { name: COMITE.name, slug: COMITE.slug, status: "suspended" } };

/** A published event of the suspended organization: the API gives it no public address. */
const BAL = {
    id: 42,
    slug: "bal-du-village-la-farlede",
    status: "published",
    publicUrl: null,
    timezone: "Europe/Paris",
    title: "Bal du village",
    shortDescription: "Grand bal sur la place, avec l'orchestre du village.",
    description: "Venez danser sur la place de la Mairie : valses, rock et musette jusqu'à une heure du matin.",
    primarySubcategory: "bal-et-soiree-dansante",
    subcategories: [],
    occurrences: [{ startAt: "2026-12-19T21:00:00+01:00", endAt: "2026-12-20T01:00:00+01:00" }],
    venueName: "Place de la Mairie",
    address: null,
    postalCode: "83210",
    city: "La Farlède",
    placedOnMap: false,
    latitude: null,
    longitude: null,
    price: "0.00",
    priceDetails: null,
    minimumAge: null,
    maximumAge: null,
    practicalInfo: null,
    accessibility: null,
    catering: null,
    parkingAccess: null,
    equipmentProvided: null,
    physicalRequirements: null,
    contactPhone: null,
    contactEmail: null,
    bookingMode: "none",
    externalBookingUrl: null,
    cancellationReason: null,
    firstPublishedAt: "2026-11-28T10:00:00+01:00",
    publicationBlockers: [],
    canPublish: false,
    allowedActions: [],
    photos: [],
    programPdfUrl: null,
    programSteps: [],
    viewCount: 37,
};

async function logInAsJane(page) {
    await page.route("**/api/me", (route) => route.fulfill(json(jane)));
    await page.route("**/api/me/organization", (route) => route.fulfill(json(COMITE)));
    await page.route("**/api/me/organization/events/42", (route) => route.fulfill(json(BAL)));
}

/** No caret, no hover, no focus ring left by the script in the shot. */
async function rest(page) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
}

export const scenes = [
    {
        name: "la-file-a-revoir",
        caption: "Trois onglets : « À traiter », « À revoir » et « Suspendues ». « À revoir » montre les structures validées automatiquement, pendant leurs 30 jours d'essai, la plus récente en premier : quand elles ont été validées, et jusqu'à quand elles sont à l'essai.",
        alt: "La page « Structures » avec trois onglets, « À revoir » sélectionné. « 2 structures à revoir. » Deux cartes : « Boulangerie du Mourillon », Entreprise, validée automatiquement le 25 novembre 2026, à l'essai jusqu'au 25 décembre 2026 ; « Théâtre du Port », validée automatiquement le 18 novembre 2026, à l'essai jusqu'au 18 décembre 2026. Chaque carte a un bouton « Voir le détail et décider ».",
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures?file=a-revoir");
            await page.getByRole("heading", { level: 2, name: "Théâtre du Port" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "le-detail-a-l-essai",
        caption: "Le détail d'une structure à l'essai : sa confiance (« À l'essai jusqu'au 18 décembre 2026 ») et les deux décisions possibles, « Confirmer » ou « Suspendre ». Le lien du haut ramène à la file d'où l'on vient.",
        alt: "La page « Théâtre du Port », statut Validée, avec le lien « Retour aux structures à revoir » et les boutons « Confirmer » et « Suspendre ». L'encadré « Déclaration » : Entreprise, numéro, Toulon, déclarée le 17 novembre 2026, Confiance : À l'essai jusqu'au 18 décembre 2026.",
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures/11");
            await page.getByRole("heading", { level: 1, name: "Théâtre du Port" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "confirmer",
        caption: "« Confirmer » arrête la période d'essai plus tôt : la structure sort de « À revoir ». Rien ne change pour elle, aucun e-mail ne part. Le focus du clavier arrive sur « Ne rien changer ».",
        alt: "La fenêtre « Confirmer cette structure ? » : « La période d'essai de « Théâtre du Port » s'arrête : elle devient une structure confirmée et sort de « À revoir ». Aucun e-mail n'est envoyé. », avec les boutons « Confirmer la structure » et « Ne rien changer ».",
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures/11");
            await page.getByRole("button", { name: "Confirmer", exact: true }).click();
            await page.getByRole("dialog").getByRole("button", { name: "Ne rien changer" }).waitFor();
        },
    },
    {
        name: "suspendre-avec-un-motif",
        caption: "« Suspendre » dit tout ce qui va se passer : les événements deviennent invisibles, la structure ne peut plus rien publier ni modifier, le motif part par e-mail avec l'adresse pour contester. Sans motif, rien n'est suspendu. Le curseur arrive directement dans le champ.",
        alt: "La fenêtre « Suspendre cette structure ? » : le rappel de ce qui va se passer, le champ « Motif de la suspension » avec son aide et le compteur de caractères, le message « Indiquez le motif de la suspension : il sera envoyé à la structure. », et les boutons « Ne rien changer » et « Suspendre la structure ».",
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures/11");
            await page.getByRole("button", { name: "Suspendre", exact: true }).click();
            await page.getByRole("dialog").getByRole("button", { name: "Suspendre la structure" }).click();
            await page.getByText("Indiquez le motif de la suspension : il sera envoyé à la structure.").waitFor();
        },
    },
    {
        name: "la-file-suspendues",
        caption: "« Suspendues » est le chemin vers les structures suspendues, pour les réactiver : chacune avec le jour de sa suspension.",
        alt: "La page « Structures », onglet « Suspendues » sélectionné. « 1 structure suspendue. » La carte « Brocante de la Rade », Association, suspendue le 1 décembre 2026, avec le bouton « Voir le détail et décider ».",
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures?file=suspendues");
            await page.getByRole("heading", { level: 2, name: "Brocante de la Rade" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "reactiver",
        caption: "« Réactiver » rend la structure validée et confirmée : ses événements publiés redeviennent visibles, et la personne qui la gère est prévenue par e-mail.",
        alt: "La fenêtre « Réactiver cette structure ? » : « « Brocante de la Rade » redevient validée et confirmée : ses événements publiés sont de nouveau visibles. La personne qui gère la structure est prévenue par e-mail. », avec les boutons « Réactiver la structure » et « Ne rien changer ».",
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures/13");
            await page.getByRole("button", { name: "Réactiver", exact: true }).click();
            await page.getByRole("dialog").getByRole("button", { name: "Ne rien changer" }).waitFor();
        },
    },
    {
        name: "ma-structure-suspendue",
        caption: "Côté organisatrice, « Ma structure » dit la suspension, son motif, et où écrire pour la contester : un lien qui ouvre un e-mail déjà adressé, avec le nom de la structure en objet.",
        alt: "La page « Ma structure » : statut Suspendue, le motif « Plusieurs événements annoncés n'ont jamais eu lieu, d'après les signalements reçus. », puis « Et maintenant ? Votre structure est suspendue : ses événements ne sont plus visibles et elle ne peut pas être modifiée. Pour contester cette décision, écrivez à contact@example.org en indiquant le nom de votre structure. »",
        async play(page) {
            await logInAsJane(page);
            await page.goto("/mon-espace/structure");
            await page.getByRole("link", { name: "contact@example.org" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "mes-evenements-suspendue",
        caption: "« Mes événements » ne dit plus « structure non validée » à une structure qui l'a été : elle est suspendue, ses événements sont invisibles, et « Ma structure » dit pourquoi.",
        alt: "La page « Mes événements » : l'encadré « Structure suspendue » : « Vos événements ne sont plus visibles du public tant que votre structure est suspendue. Le motif et la façon de contester la décision sont dans « Ma structure ». », avec le lien « Voir ma structure ».",
        async play(page) {
            await logInAsJane(page);
            await page.goto("/mon-espace/structure/evenements");
            await page.getByRole("heading", { name: "Structure suspendue" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "apercu-publie-mais-invisible",
        caption: "L'aperçu d'un événement publié ne dit plus « En ligne » quand le public ne le voit pas : « Publié, mais invisible », et pourquoi. Son statut n'a pas changé : il redeviendra visible dès la réactivation.",
        alt: "La page « Aperçu de votre événement » : « Publié, mais invisible. Votre structure est suspendue : les visiteurs ne voient pas cette page. Le motif et la façon de contester sont dans Ma structure. », le lien « Revenir à la vérification », puis la page de l'événement « Bal du village ».",
        async play(page) {
            await logInAsJane(page);
            await page.goto("/mon-espace/structure/evenements/42/apercu");
            await page.getByText("Publié, mais invisible.").waitFor();
            await rest(page);
        },
    },
];
