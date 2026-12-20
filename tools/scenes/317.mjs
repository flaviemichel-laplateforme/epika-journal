/**
 * The empty-favourites discovery flow (#317), against Epika's production build with fictitious account and events.
 * The session and favourites API are played by page.route, as in Epika's end-to-end tests.
 */

const jane = {
    id: 7,
    email: "jane@example.com",
    firstName: "Jane",
    lastName: "Doe",
    phone: null,
    city: "Toulon",
    roles: ["ROLE_USER"],
    emailVerified: true,
    organization: null,
};

const hours = 3600 * 1000;

function card(number, startsInHours) {
    const start = new Date(Date.now() + startsInHours * hours);

    return {
        slug: `evenement-${number}`,
        title: ["Concert en plein air", "Atelier de poterie", "Bal du quartier"][number - 41],
        organizerName: ["Association des concerts du Var", "Atelier de la Terre", "Comité des fêtes"][number - 41],
        city: "Toulon",
        start: start.toISOString(),
        end: new Date(start.getTime() + 2 * hours).toISOString(),
        otherDates: 0,
        cancelled: false,
        free: number !== 42,
        priceKnown: true,
        subcategoryLabel: number === 42 ? "Atelier" : "Concert",
        categoryLabel: number === 42 ? "Arts" : "Musique",
    };
}

const suggestions = [card(41, 30), card(42, 52), card(43, 75)];
const saved = new Set();

async function login(page) {
    await page.route("**/api/me", (route) => route.fulfill({ json: jane }));
    await page.route("**/api/me/favorites/slugs", (route) => route.fulfill({ json: { slugs: [...saved] } }));
    await page.route(/\/api\/me\/favorites(\?.*)?$/, (route) => {
        const items = [...saved].map((slug) => suggestions.find((event) => event.slug === slug)).filter(Boolean);

        return route.fulfill({ json: { items, totalItems: items.length, page: 1, itemsPerPage: 20 } });
    });
    await page.route(/\/api\/me\/favorites\/(?!slugs$)[^/?]+$/, async (route) => {
        const slug = decodeURIComponent(route.request().url().split("/").pop() ?? "");
        if (route.request().method() === "PUT") {
            saved.add(slug);
        } else {
            saved.delete(slug);
        }

        return route.fulfill({ status: 204 });
    });
    await page.route(/\/api\/home\?city=Toulon$/, (route) =>
        route.fulfill({ json: { items: suggestions, scope: "local", radiusKm: 20, cityLocated: true } }),
    );
}

async function open(page, path) {
    await page.goto(path);
    await page.getByRole("navigation", { name: "Mon espace" }).waitFor();
}

async function showFrom(page, heading) {
    await page.getByRole("heading", { name: heading }).evaluate((element) => window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - 24));
    await page.mouse.move(0, 0);
}

export const scenes = [
    {
        name: "mon-espace-suggestions",
        caption: "Sans favori à venir, « Mon espace » explique pourquoi et propose trois événements proches. Le titre précise le rayon réellement utilisé; chaque petite carte garde son cœur.",
        alt: "Le bloc « Mes favoris » de « Mon espace » : aucun favori à venir, puis trois suggestions près de Toulon dans un rayon de 20 km, chacune avec un cœur.",
        async play(page) {
            saved.clear();
            await login(page);
            await open(page, "/mon-espace");
            await page.getByRole("list", { name: "Suggestions près de Toulon (20 km)" }).waitFor();
            await showFrom(page, "Mes favoris");
        },
    },
    {
        name: "mes-favoris-suggestions",
        caption: "La page « Mes favoris » garde son explication, avec les mêmes suggestions et le chemin vers toute la recherche autour de Toulon.",
        alt: "La page « Mes favoris » vide : un cœur, une phrase sur les événements passés, trois suggestions près de Toulon dans un rayon de 20 km, et le lien vers les événements autour de la ville.",
        async play(page) {
            saved.clear();
            await login(page);
            await open(page, "/mon-espace/favoris");
            await page.getByRole("list", { name: "Suggestions près de Toulon (20 km)" }).waitFor();
            await showFrom(page, "Aucun favori à venir pour le moment");
        },
    },
    {
        name: "favori-ajoute",
        caption: "Un toucher sur le cœur suffit : l'événement rejoint aussitôt « Mes favoris » et les suggestions disparaissent, sans recharger la page.",
        alt: "Le bloc « Mes favoris » de « Mon espace » après l'ajout du concert en plein air : une carte de favori avec le cœur plein.",
        async play(page) {
            saved.clear();
            await login(page);
            await open(page, "/mon-espace");
            await page.getByRole("list", { name: "Suggestions près de Toulon (20 km)" }).waitFor();
            await page.getByRole("button", { name: "Ajouter « Concert en plein air » aux favoris" }).click();
            await page.getByRole("region", { name: "Mes favoris" }).getByRole("heading", { name: "Concert en plein air" }).waitFor();
            await page.getByRole("list", { name: "Suggestions près de Toulon (20 km)" }).waitFor({ state: "detached" });
            await showFrom(page, "Mes favoris");
        },
    },
];
