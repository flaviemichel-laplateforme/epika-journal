/**
 * The organizer's dashboard (#312) and « Mes événements » (#327, #329). The comité des fêtes du village is fictitious,
 * and so are its events and its views.
 */
import { LINES, at, bring, logInAsManager, rest } from "./shared.mjs";

const EVENTS = [LINES.ball, LINES.sale, LINES.bingo, LINES.concert, LINES.past];
const COUNTS = { all: 5, draft: 2, published: 2, finished: 1, cancelled: 0, suspended: 0 };
const tabOf = (event) => (event.status === "published" && event.nextOccurrenceStart === null ? "finished" : event.status);

async function logIn(page) {
    await logInAsManager(page);
    await page.route("**/api/me/organization/dashboard", (route) =>
        route.fulfill({
            json: {
                organizationBlockers: [],
                counts: { ...COUNTS, suspended: 1 },
                totalViews: 887,
                drafts: [
                    { id: 2, title: "Vide-grenier de printemps", publishable: false, blockers: [{ code: "short_description", field: "shortDescription", message: "Ajoutez une description courte." }, { code: "address", field: "address", message: "Indiquez une adresse." }] },
                    { id: 6, title: "Loto des aînés", publishable: true, blockers: [] },
                ],
                suspendedEvents: [{ id: 8, title: "Brocante de Noël", suspension: { ground: "Information trompeuse ou frauduleuse", reason: "Le lieu n'existe pas.", suspendedAt: at(-4), contactEmail: "contact@epika.events" } }],
                upcomingEvents: [LINES.ball, LINES.concert],
                mostViewedEvents: [LINES.past, LINES.ball, LINES.concert],
            },
        }),
    );
    await page.route(/\/api\/me\/organization\/events\?/, (route) => {
        const tab = new URL(route.request().url()).searchParams.get("status");
        const items = EVENTS.filter((event) => tab === null || tabOf(event) === tab);

        return route.fulfill({ json: { items, totalItems: items.length, page: 1, itemsPerPage: 20, counts: COUNTS } });
    });
}

export const scenes = [
    {
        name: "a-faire",
        caption: "L'espace organisateur s'ouvre sur ce qui reste à faire : chaque brouillon dit ce qui lui manque, et son bouton mène à la bonne étape du formulaire.",
        alt: "Le tableau de bord d'une structure : « Il manque : description courte, adresse reconnue sur la carte » pour le vide-grenier, « Prêt à publier » pour le loto.",
        async play(page) {
            await logIn(page);
            await page.goto("/mon-espace/structure/tableau-de-bord");
            await page.getByRole("heading", { level: 1, name: "Tableau de bord" }).waitFor();
            await page.getByText("Loto des aînés").first().waitFor();
            await rest(page);
        },
    },
    {
        name: "a-venir-et-en-chiffres",
        caption: "Puis ce qui vient et ce qui marche : les prochains événements avec leurs vues, quatre chiffres, et les plus vus.",
        alt: "Les parties « À venir » et « En chiffres » : le bal et le concert avec leur image, leur date et leurs vues.",
        async play(page) {
            await logIn(page);
            await page.goto("/mon-espace/structure/tableau-de-bord");
            await bring(page, page.getByRole("heading", { name: "À venir", exact: true }), 40);
        },
    },
    {
        name: "mes-evenements",
        caption: "« Mes événements » parle comme le tableau de bord : une icône devant chaque action, et pour un brouillon l'action qui le fait avancer.",
        alt: "La page « Mes événements » : les onglets par statut, le bal du village publié, puis le vide-grenier en brouillon.",
        async play(page) {
            await logIn(page);
            await page.goto("/mon-espace/structure/evenements");
            await page.getByRole("heading", { name: "Bal du village" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "un-evenement-termine",
        caption: "Un événement terminé propose d'ajouter une date, et ne propose plus de l'annuler.",
        alt: "L'onglet « Terminés » de « Mes événements » : la fête de la musique, avec le bouton pour ajouter une date.",
        async play(page) {
            await logIn(page);
            await page.goto("/mon-espace/structure/evenements?statut=termines");
            await page.getByRole("heading", { name: "Fête de la musique" }).waitFor();
            await rest(page);
        },
    },
];
