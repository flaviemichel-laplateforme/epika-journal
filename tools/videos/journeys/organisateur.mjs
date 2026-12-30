/** Camille again, for the « Comité des fêtes du village »: creates an event in three steps and puts it online. */
import { BAL, camille, comite } from "../../scenes/84.mjs";
import { MEDIA, at } from "../demo-data.mjs";

const line = (id, title, day, picture, viewCount) => ({ id, title, slug: `evenement-${id}`, status: "published", nextOccurrenceStart: at(day, 20), lastOccurrenceEnd: at(day, 23), occurrenceCount: 1, firstPublishedAt: at(-20, 10), viewCount, imageUrl: `${MEDIA}/${picture}.svg` });
const LINES = [line(3, "Concert de Nouvel An", 12, "orchestre", 212), line(4, "Vide-grenier du village", 40, "marche", 96)];

export const journey = {
    poster: 1,
    async open(page) {
        let event = null;
        const view = () => {
            const published = event.status === "published";

            return { ...event, publicUrl: published ? `/evenements/${event.slug}` : null, viewCount: 0, publicationBlockers: [], canPublish: !published, allowedActions: published ? ["edit", "unpublish", "cancel"] : ["edit", "publish", "delete"] };
        };
        const lines = () => [...(event ? [{ ...line(42, event.title, 7, "lampions", 0), imageUrl: null, status: event.status, nextOccurrenceStart: event.occurrences[0].startAt, blockers: [], publishable: true }] : []), ...LINES];
        await page.route("**/api/me", (route) => route.fulfill({ json: { ...camille, organization: { name: comite.name, slug: comite.slug, status: "approved" } } }));
        await page.route(/\/api\/me\/favorites/, (route) => route.fulfill({ json: { slugs: [], items: [], totalItems: 0, page: 1, itemsPerPage: 20 } }));
        await page.route("**/api/me/organization", (route) => route.fulfill({ json: comite }));
        await page.route("**/api/me/organization/dashboard", (route) => {
            const upcomingEvents = lines().filter(({ status }) => status === "published");

            return route.fulfill({
                json: { organizationBlockers: [], counts: { all: lines().length, draft: 0, published: upcomingEvents.length, finished: 0, cancelled: 0, suspended: 0 }, totalViews: 308, drafts: [], suspendedEvents: [], upcomingEvents, mostViewedEvents: LINES },
            });
        });
        await page.route("**/api/me/organization/venues?*", (route) =>
            route.fulfill({ json: { items: [{ group: "own", venueName: "Salle des fêtes", address: "Place de la Mairie", postalCode: "83210", city: "La Farlède", accessibility: "Salle de plain-pied.", parkingAccess: "Parking derrière la mairie." }] } }),
        );
        await page.route("**/api/me/organization/events", (route) => {
            event = { ...BAL, shortDescription: null, description: null, address: null, venueName: null, accessibility: null, catering: null, price: null, externalBookingUrl: null, photos: [], programSteps: [], programPdfUrl: null, ...route.request().postDataJSON() };

            return route.fulfill({ status: 201, json: view() });
        });
        await page.route("**/api/me/organization/events/42", (route) => {
            if (route.request().method() !== "GET") {
                event = { ...event, ...route.request().postDataJSON() };
            }

            return route.fulfill({ json: view() });
        });
        await page.route("**/api/me/organization/events/42/publication", (route) => {
            event = { ...event, status: "published", firstPublishedAt: new Date().toISOString() };

            return route.fulfill({ json: view() });
        });
        await page.goto("/mon-espace/structure/tableau-de-bord");
        await page.getByText("Concert de Nouvel An").first().waitFor();
    },
    async play({ page, say, click, type, show, pause }) {
        const title = (name) => page.getByRole("heading", { level: 1, name }).waitFor();
        const next = () => page.getByRole("button", { name: /^(Suivant|Créer le brouillon)/ });
        await say("Le tableau de bord d'une association : ses événements et leurs vues.", 3);
        await say("Trois étapes suffisent pour publier. D'abord, l'essentiel.", 0.8);
        await click(page.getByRole("link", { name: "Créer un événement" }).first());
        await title("L'essentiel");
        await type(page.getByRole("textbox", { name: /^Titre/ }), "Bal du village", 60);
        await click(page.getByText("Musique", { exact: true }));
        await click(page.locator("label").filter({ hasText: /^Bal et soirée dansante$/ }));
        await say("Une fin après minuit ? Le site comprend que c'est le lendemain.", 0.6);
        await show(page.getByLabel(/^Jour/), 200);
        // A native date field cannot be typed into letter by letter: filled at once.
        await page.getByLabel(/^Jour/).fill(at(7, 20).slice(0, 10));
        await pause(0.5);
        await page.getByLabel(/^Début/).fill("20:00");
        await pause(0.5);
        await page.getByLabel(/^Fin/).fill("01:00");
        await pause(1.8);
        await type(page.getByRole("textbox", { name: /^Description courte/ }), "Grand bal sur la place, avec un orchestre et une buvette.", 28);
        await click(next());
        await title("Le lieu");
        await say("Ensuite, le lieu. Une salle déjà utilisée remplit toute l'adresse.", 0.8);
        await type(page.getByRole("combobox", { name: /^Nom du lieu/ }), "Salle", 110);
        await click(page.getByRole("option", { name: /^Salle des fêtes/ }));
        await pause(1.6);
        await click(next());
        await title("Tarif et réservation");
        await say("Enfin, le tarif et la réservation.", 0.8);
        await click(page.getByText("Gratuit", { exact: true }));
        await type(page.getByRole("textbox", { name: /^Lien de réservation/ }), "https://comite.example.org/bal", 30);
        await click(page.getByRole("button", { name: /^Vérifier et publier/ }));
        await title("Vérifier et publier");
        await say("Le site vérifie que rien ne manque avant de publier.", 2.5);
        await click(page.getByRole("button", { name: "Publier l'événement" }));
        await page.getByRole("heading", { name: "Votre événement est en ligne" }).waitFor();
        await say("L'événement est en ligne : les visiteurs peuvent le trouver.", 0.4);
        await show(page.getByRole("heading", { name: "Votre événement est en ligne" }), 160);
        await pause(3);
    },
};
