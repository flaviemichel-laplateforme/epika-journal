/**
 * The validation of organizations (#87): the queue « à traiter », the detail of a declaration with its verification and
 * its history, the window « Refuser » with its reason, the window « Valider ». Against Epika's production with the
 * account and the administration routes replaced by page.route, as in the scenes of #85. Fictitious people (Ada Lovelace,
 * administrator; Jane Doe, declarant), organizations and numbers; La Farlède and Toulon are real towns, public.
 */

const ada = { id: 1, email: "ada.lovelace@example.com", firstName: "Ada", lastName: "Lovelace", phone: null, city: null, roles: ["ROLE_USER", "ROLE_ADMIN"], emailVerified: true, organization: null };

const QUEUE = [
    {
        id: 7,
        name: "Ville de La Farlède",
        type: "government",
        registrationNumber: "21830000000012",
        postalCode: "83210",
        city: "La Farlède",
        declaredAt: "2026-11-05T10:00:00+01:00",
        reasons: [{ code: "local_authority_by_hand", label: "collectivité : toujours validée à la main, en attendant la preuve par le domaine de l'e-mail" }],
    },
    {
        id: 8,
        name: "Comité des fêtes du village",
        type: "nonprofit",
        registrationNumber: "W831000000",
        postalCode: "83210",
        city: "La Farlède",
        declaredAt: "2026-11-12T18:30:00+01:00",
        reasons: [{ code: "association_without_siret", label: "association sans SIRET : à vérifier à la main" }],
    },
    {
        id: 9,
        name: "Atelier de la Gare",
        type: "business",
        registrationNumber: "91245678900011",
        postalCode: "83000",
        city: "Toulon",
        declaredAt: "2026-11-20T09:15:00+01:00",
        reasons: [
            { code: "name_mismatch", label: "le nom déclaré ne correspond à aucun nom de l'annuaire" },
            { code: "siret_already_used", label: "SIRET déjà porté par une autre structure" },
        ],
    },
    {
        id: 10,
        name: "Les Amis du Vieux Toulon",
        type: "nonprofit",
        registrationNumber: null,
        postalCode: "83000",
        city: "Toulon",
        declaredAt: "2026-11-28T14:00:00+01:00",
        reasons: [{ code: "association_without_siret", label: "association sans SIRET : à vérifier à la main" }],
    },
];

/** The detail shown: a company whose name does not match the directory, with a SIRET another organization carries. */
const ATELIER = {
    id: 9,
    name: "Atelier de la Gare",
    slug: "atelier-de-la-gare",
    type: "business",
    registrationNumber: "91245678900011",
    postalCode: "83000",
    city: "Toulon",
    status: "pending",
    declaredAt: "2026-11-20T09:15:00+01:00",
    declarant: { firstName: "Jane", lastName: "Doe", email: "jane.doe@example.com", emailVerified: true },
    verification: {
        outcome: "needs_review",
        checkedAt: "2026-11-20T09:15:02+01:00",
        lookup: "found",
        siret: "91245678900011",
        matchedName: null,
        legalCategory: "5710",
        establishmentActive: true,
        legalUnitActive: true,
    },
    reasons: QUEUE[2].reasons,
    sameNumberHolders: [{ id: 4, name: "Atelier du Port", status: "approved", city: "Toulon" }],
    history: [
        { status: "rejected", reason: "Le nom ne correspond pas à celui de l'annuaire : indiquez la raison sociale exacte.", processedAt: "2026-11-21T14:02:00+01:00", automatic: false, reviewer: "Ada Lovelace" },
    ],
};

const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

/** Ada, an administrator, and the administration routes. */
async function logIn(page) {
    await page.route("**/api/me", (route) => route.fulfill(json(ada)));
    await page.route(/\/api\/admin\/organizations\?/, (route) => route.fulfill(json({ items: QUEUE, totalItems: 23, page: 1, itemsPerPage: 20 })));
    await page.route(/\/api\/admin\/organizations\/9$/, (route) => route.fulfill(json(ATELIER)));
}

/** No caret, no hover, no focus ring left by the script in the shot. */
async function rest(page) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
}

/** Brings an element to the top of the screen. */
async function scrollTo(page, locator) {
    await locator.waitFor();
    await locator.evaluate((element) => element.scrollIntoView({ block: "start" }));
    await page.evaluate(() => window.scrollBy(0, -16));
}

export const scenes = [
    {
        name: "la-file-a-traiter",
        caption: "La file « à traiter » : les structures qui attendent, la plus ancienne en premier. Chaque carte dit ce qui a été déclaré, pourquoi la structure attend, et où vérifier son numéro. Une mairie attend toujours un administrateur, quoi que dise l'annuaire.",
        alt: "La page « Structures à valider » : « 23 structures à valider. » Quatre cartes : « Ville de La Farlède », Collectivité ou mairie, numéro 21830000000012, déclarée le 5 novembre 2026, « Pourquoi elle attend : collectivité : toujours validée à la main… » avec le lien « Voir dans l'Annuaire des entreprises » ; « Comité des fêtes du village », Association, numéro W831000000, avec « Chercher au Journal officiel » et le bouton « Copier le numéro » ; « Atelier de la Gare » avec deux raisons ; « Les Amis du Vieux Toulon » sans numéro. Chaque carte a un bouton « Voir le détail et décider ».",
        async play(page) {
            await logIn(page);
            await page.goto("/admin/structures");
            await page.getByRole("heading", { level: 2, name: "Ville de La Farlède" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "le-detail-d-une-declaration",
        caption: "Le détail, avec de quoi décider : qui a déclaré (son e-mail se lit ici, jamais dans un e-mail envoyé), ce que l'annuaire a répondu, et les autres structures qui portent le même numéro. On décide ici, jamais depuis la liste.",
        alt: "La page « Atelier de la Gare », En attente de validation, avec les boutons « Valider » et « Refuser ». Les encadrés : « Déclaration » (Entreprise, numéro, Toulon, date), « Déclarée par » (Jane Doe, son e-mail, e-mail vérifié : oui), « Vérification » (le nom déclaré ne correspond à aucun nom de l'annuaire, trouvé dans l'annuaire, catégorie juridique 5710).",
        async play(page) {
            await logIn(page);
            await page.goto("/admin/structures/9");
            await page.getByRole("heading", { level: 1, name: "Atelier de la Gare" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "l-historique-et-le-meme-numero",
        caption: "Plus bas : les autres structures qui déclarent ce numéro (un lien vers chacune) et l'historique de toutes les décisions, la plus récente en premier : qui, quand, et le motif. Une décision n'est jamais modifiée, la suivante s'ajoute.",
        alt: "La suite de la page : l'encadré « Autres structures avec ce numéro » avec « Atelier du Port : validée, Toulon », puis « Historique des décisions » : « Refusée le 21 novembre 2026 à 14:02, par Ada Lovelace. Motif : Le nom ne correspond pas à celui de l'annuaire : indiquez la raison sociale exacte. »",
        async play(page) {
            await logIn(page);
            await page.goto("/admin/structures/9");
            await scrollTo(page, page.getByRole("heading", { level: 2, name: "Autres structures avec ce numéro" }));
            await rest(page);
        },
    },
    {
        name: "refuser-avec-un-motif",
        caption: "« Refuser » demande un motif : il est envoyé par e-mail à la personne, qui peut corriger sa déclaration et la renvoyer. Sans motif, la fenêtre l'explique et ne refuse rien. Le curseur arrive directement dans le champ.",
        alt: "La fenêtre « Refuser cette structure ? » : le rappel de ce qui va se passer, le champ « Motif du refus » avec son aide et le compteur « 0 / 1000 caractères », le message « Indiquez le motif du refus : il sera envoyé à la structure. », et les boutons « Garder en attente » et « Refuser la structure ».",
        async play(page) {
            await logIn(page);
            await page.goto("/admin/structures/9");
            await page.getByRole("button", { name: "Refuser", exact: true }).click();
            await page.getByRole("dialog").getByRole("button", { name: "Refuser la structure" }).click();
            await page.getByText("Indiquez le motif du refus : il sera envoyé à la structure.").waitFor();
        },
    },
    {
        name: "valider",
        caption: "« Valider » dit ce qui va se passer. Le focus du clavier arrive d'abord sur « Garder en attente », pour qu'un appui réflexe sur Entrée ne valide rien.",
        alt: "La fenêtre « Valider cette structure ? » : « « Atelier de la Gare » pourra publier ses événements. La personne qui l'a déclarée est prévenue par e-mail. », avec les boutons « Valider la structure » et « Garder en attente ».",
        async play(page) {
            await logIn(page);
            await page.goto("/admin/structures/9");
            await page.getByRole("button", { name: "Valider", exact: true }).click();
            await page.getByRole("dialog").getByRole("button", { name: "Garder en attente" }).waitFor();
        },
    },
];
