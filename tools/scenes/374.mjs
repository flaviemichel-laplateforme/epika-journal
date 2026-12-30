/** Associations approved on probation (#374) and an organization's public contact (#375). Everything is fictitious. */
import { ada, at, bring, logInAsManager, rest } from "./shared.mjs";

const automatic = (processedAt) => ({ status: "approved", reason: null, processedAt, automatic: true, reviewer: null });

const organization = (id, name, type, number, days, verified) => ({
    id,
    name,
    type,
    registrationNumber: number,
    status: "approved",
    declaredAt: at(-days),
    history: [automatic(at(-days))],
    slug: `structure-${id}`,
    postalCode: "83000",
    city: "Toulon",
    trust: { level: "probation", probationEndsAt: at(30 - days) },
    declarant: { firstName: "Jane", lastName: "Doe", email: "jane.doe@example.com", emailVerified: true },
    verification: null,
    reasons: verified ? [] : [{ code: "association_without_siret", label: "association sans SIRET (RNA ou aucun numéro)" }],
    verified,
    decidedAt: at(-days),
    probationEndsAt: at(30 - days),
    sameNumberHolders: [],
    origin: "epika",
    onlineEvents: 1,
});

const REVIEW = [
    organization(15, "Les Joyeux Boulistes", "nonprofit", "W831009999", 6, false),
    organization(12, "Boulangerie du Mourillon", "business", "91245678900037", 2, true),
    organization(11, "Théâtre du Port", "business", "91245678900029", 9, true),
];

async function logInAsAda(page) {
    await page.route("**/api/me", (route) => route.fulfill({ json: ada }));
    await page.route("**/api/admin/import", (route) => route.fulfill({ json: { alert: null } }));
    await page.route(/\/api\/admin\/organizations\?/, (route) => route.fulfill({ json: { items: REVIEW, totalItems: 3, page: 1, itemsPerPage: 20, counts: { pending: 0, review: 3, suspended: 0, all: 3 } } }));
    await page.route(/\/api\/admin\/organizations\/15$/, (route) => route.fulfill({ json: REVIEW[0] }));
    await page.route(/\/api\/admin\/events\?/, (route) => route.fulfill({ json: { items: [], totalItems: 0, page: 1, itemsPerPage: 20, counts: { online: 0, finished: 0, suspended: 0 } } }));
}

export const scenes = [
    {
        name: "la-file-a-l-essai",
        caption: "Dans la file « À l'essai », les associations non vérifiées passent en premier, avec leur badge : c'est là que l'équipe doit regarder.",
        alt: "La file « À l'essai » : « Les Joyeux Boulistes » en tête, avec le badge « Non vérifiée », puis deux structures vérifiées.",
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures?file=a-l-essai");
            await page.getByText("Les Joyeux Boulistes").filter({ visible: true }).first().waitFor();
            await rest(page);
        },
    },
    {
        name: "ce-qui-n-a-pas-ete-verifie",
        caption: "Le détail dit ce qui n'a pas pu être vérifié, avant de confirmer ou de suspendre.",
        alt: "Le détail des « Joyeux Boulistes » : « Ce qui n'a pas été vérifié : association sans SIRET (RNA ou aucun numéro) ».",
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures/15");
            const what = page.getByText("Ce qui n'a pas été vérifié :");
            await bring(page, what, 260);
        },
    },
    {
        name: "le-contact-public",
        caption: "Dans « Mon profil public », le téléphone et l'e-mail sont facultatifs, et chacun rappelle : « Visible par tous. »",
        alt: "Les deux champs du contact public, téléphone et adresse e-mail, remplis avec des exemples.",
        async play(page) {
            await logInAsManager(page, { publicPhone: "0494000000", publicEmail: "contact@comite.example.org" });
            await page.goto("/mon-espace/structure/profil");
            const phone = page.getByRole("textbox", { name: /^Téléphone/ });
            await bring(page, phone, 200);
        },
    },
    {
        name: "la-page-de-la-structure",
        caption: "Sur la page publique, le téléphone et l'e-mail sont des liens : un toucher suffit pour appeler ou écrire.",
        alt: "La page publique d'un club de plongée fictif, avec son téléphone et son adresse e-mail.",
        async play(page) {
            await page.goto("/structures/club-de-plongee");
            await page.getByRole("heading", { level: 1 }).waitFor();
            await rest(page);
        },
    },
];
