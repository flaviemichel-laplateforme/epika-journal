/**
 * The dashboard and the journal of the administration (#92), with the administration routes played by page.route.
 * Ada and Grace are fictitious, and so are every organization, event and number.
 */
import { ada, at, bring, rest } from "./shared.mjs";

const ADA = { kind: "administrator", id: 1, name: "Ada Lovelace" };
const GRACE = { kind: "administrator", id: 2, name: "Grace Hopper" };
const line = (kind, action, author, target, performedAt, more = {}) => ({ kind, action, author, target: target && { ...target, exists: true }, ground: null, reason: null, details: null, performedAt, ...more });

const JOURNAL = [
    line("organization", "organization_approved", ADA, { id: 7, label: "Atelier de la Gare" }, at(-0.02, 8)),
    line("event", "event_suspended", ADA, { id: 21, label: "Brocante de la Rade" }, at(-1, 15), { ground: "misleading", reason: "Le lieu indiqué n'existe pas." }),
    line("report", "reports_retained", ADA, { id: 21, label: "Brocante de la Rade" }, at(-1, 15), { details: { reports: 2 } }),
    line("import", "import_window_changed", GRACE, null, at(-2, 9), { details: { from: 90, to: 60 } }),
    line("organization", "organization_approved_automatically", { kind: "automatic", id: null, name: null }, { id: 11, label: "Théâtre du Port" }, at(-3, 10)),
    line("import", "import_paused", { kind: "command", id: null, name: null }, null, at(-4, 7)),
    line("category", "subcategory_renamed", GRACE, { id: 12, label: "Conférence et rencontre" }, at(-5, 13), { details: { from: "Conférence" } }),
];

async function logIn(page) {
    await page.route("**/api/me", (route) => route.fulfill({ json: ada }));
    await page.route("**/api/admin/import", (route) => route.fulfill({ json: { alert: null } }));
    await page.route("**/api/admin/dashboard", (route) =>
        route.fulfill({
            json: {
                pendingOrganizations: 2,
                organizationsOnProbation: 3,
                reportedEvents: 1,
                firstPendingOrganizations: [
                    { id: 9, name: "Ville de La Farlède", waitingSince: at(-6) },
                    { id: 10, name: "Boulangerie du Mourillon", waitingSince: at(-3) },
                ],
                firstReportedEvents: [{ id: 22, title: "Bal du village", accounts: 2, visitors: 1, waitingSince: at(-2) }],
                import: { pausedAt: null, running: null, lastEnded: null, alert: null },
                onlineEventsByOrganizations: 42,
                onlineImportedEvents: 1280,
                accounts: 87,
                approvedOrganizations: 19,
                latestActions: JOURNAL.slice(0, 5),
            },
        }),
    );
    await page.route(/\/api\/admin\/journal\?/, (route) => {
        const query = new URL(route.request().url()).searchParams;
        const items = JOURNAL.filter((each) => (query.get("kind") || each.kind) === each.kind && (query.get("admin") || String(each.author.id)) === String(each.author.id));

        return route.fulfill({ json: { items, totalItems: items.length, page: 1, itemsPerPage: 20, administrators: [ADA, GRACE] } });
    });
}

export const scenes = [
    {
        name: "le-tableau-de-bord",
        caption: "L'administration s'ouvre sur ce qui attend : trois tuiles, chacune mène à sa file, puis les premiers de chaque file, à un clic de la décision.",
        alt: "Le tableau de bord de l'administration : sous « À traiter », 2 structures à traiter, 3 structures à l'essai et 1 événement signalé.",
        async play(page) {
            await logIn(page);
            await page.goto("/admin");
            await page.getByRole("heading", { name: "À traiter", exact: true }).waitFor();
            await rest(page);
        },
    },
    {
        name: "les-dernieres-actions",
        caption: "Plus bas, les dernières décisions : l'action, sur quoi, quand, et par qui. « Hier » vient du calendrier, à l'heure de Paris.",
        alt: "La partie « Dernières actions » du tableau de bord : structure validée, événement suspendu, signalements retenus, fenêtre de l'import changée, structure validée automatiquement.",
        async play(page) {
            await logIn(page);
            await page.goto("/admin");
            await bring(page, page.getByRole("heading", { name: "Dernières actions" }), 40);
        },
    },
    {
        name: "le-journal",
        caption: "Le journal complet : un tableau sur ordinateur, des cartes sur téléphone. Chaque ligne nomme son auteur, même quand c'est une vérification automatique ou une commande.",
        alt: { desktop: "La page « Journal » : les filtres par type et par administrateur, puis un tableau : date, action, sur quoi, par qui, motif.", mobile: "Le journal en cartes : « Structure validée », puis « Événement suspendu » avec son motif." },
        async play(page, context, format) {
            await logIn(page);
            await page.goto("/admin/journal");
            await page.getByText(/7 actions/).waitFor();
            if (format === "mobile") {
                await bring(page, page.getByText(/7 actions/), 24);
            }
            await rest(page);
        },
    },
    {
        name: "le-journal-filtre",
        caption: "Filtré sur les structures : le filtre ne s'applique qu'au bouton « Filtrer », et il reste dans l'adresse de la page.",
        alt: "Le journal filtré sur les structures : deux actions, et le lien « Effacer les filtres ».",
        async play(page, context, format) {
            await logIn(page);
            await page.goto("/admin/journal?type=structures");
            await page.getByText(/2 actions/).waitFor();
            if (format === "mobile") {
                await bring(page, page.getByRole("combobox", { name: "Type" }), 60);
            }
            await rest(page);
        },
    },
];
