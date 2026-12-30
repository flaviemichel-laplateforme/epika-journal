/** Camille, a participant: logs in from an event, keeps it, and finds it again in « Mon espace ». */
import { camille } from "../../scenes/84.mjs";
import { events } from "../demo-data.mjs";

const person = { ...camille, city: "Toulon", organization: null };

export const journey = {
    poster: 1,
    async open(page) {
        const kept = new Set(["trail-du-coudon"]);
        let loggedIn = false;
        await page.route("**/api/me", (route) => (loggedIn ? route.fulfill({ json: person }) : route.fallback()));
        await page.route("**/api/login", (route) => {
            loggedIn = true;

            return route.fulfill({ status: 204 });
        });
        await page.route("**/api/me/favorites/slugs", (route) => (loggedIn ? route.fulfill({ json: { slugs: [...kept] } }) : route.fulfill({ status: 401, json: { status: 401 } })));
        await page.route(/\/api\/me\/favorites(\?.*)?$/, (route) => {
            const items = events.filter(({ slug }) => kept.has(slug)).map((event) => ({ ...event, distanceKm: undefined }));

            return route.fulfill({ json: { items, totalItems: items.length, page: 1, itemsPerPage: 20 } });
        });
        await page.route(/\/api\/me\/favorites\/(?!slugs$)[^/?]+$/, (route) => {
            const slug = route.request().url().split("/").pop();
            route.request().method() === "PUT" ? kept.add(slug) : kept.delete(slug);

            return route.fulfill({ status: 204 });
        });
        await page.route(/\/api\/me\/organization/, (route) => route.fulfill({ status: 404, json: { status: 404 } }));
        await page.goto("/recherche?ville=Toulon");
        await page.getByRole("link", { name: "Se connecter" }).first().waitFor();
    },
    async play({ page, say, click, type, show, pause }) {
        const heart = (title) => page.getByRole("button", { name: `Ajouter « ${title} » aux favoris` });
        await say("Un événement vous plaît ? Le cœur le garde pour plus tard.", 1.8);
        await click(heart("Concert de l'harmonie"));
        await say("Il faut un compte : le site le propose, sans perdre la page.", 1.8);
        await click(page.getByRole("dialog").getByRole("link", { name: "Se connecter" }));
        await page.getByLabel("Adresse e-mail").waitFor();
        await say("La connexion ramène ensuite à la page d'où l'on vient.", 0.8);
        await type(page.getByLabel("Adresse e-mail"), camille.email);
        await type(page.getByLabel("Mot de passe", { exact: true }), "mot-de-passe-fictif", 30);
        await page.keyboard.press("Enter");
        await page.getByRole("heading", { level: 1, name: "Événements à Toulon" }).waitFor();
        await page.getByRole("link", { name: "Mon espace" }).first().waitFor();
        await say("De retour dans la recherche, un clic suffit.", 1.2);
        await click(heart("Concert de l'harmonie"));
        await pause(1.2);
        await click(heart("Lumières de la rade"));
        await pause(1.2);
        await say("« Mon espace » rappelle le prochain rendez-vous.", 0.8);
        await click(page.getByRole("link", { name: "Mon espace" }).first());
        await page.getByRole("region", { name: "Votre prochain rendez-vous" }).waitFor();
        await pause(2.8);
        await say("Tous les événements gardés sont dans « Mes favoris ».", 0.8);
        await click(page.getByRole("navigation", { name: "Mon espace" }).getByRole("link", { name: "Mes favoris" }));
        await page.getByRole("heading", { level: 1, name: "Mes favoris" }).waitFor();
        await pause(2.5);
        await say("On corrige ses informations soi-même. On peut aussi supprimer son compte, à tout moment.", 0.8);
        await click(page.getByRole("navigation", { name: "Mon espace" }).getByRole("link", { name: "Mes informations" }));
        await page.getByRole("heading", { level: 1, name: "Mes informations" }).waitFor();
        await pause(3.5);
    },
};
