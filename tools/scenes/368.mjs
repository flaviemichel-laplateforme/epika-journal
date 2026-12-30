/** One default image per category (#368) and the thumbnails (#365, first lot). The drawings of #84 stand for the images. */
import { PICTURES } from "./84.mjs";
import { LINES, MEDIA, ada, bring, logInAsManager, pictures, rest } from "./shared.mjs";

const category = (id, label, slug, imageUrl) => ({ id, label, slug, active: true, fallback: false, deletable: false, ...(imageUrl ? { imageUrl } : {}), subcategories: [{ id: id * 10, label: "Concert", slug: `sous-${id}`, active: true, usable: true, fallback: false, eventCount: 48, keywordCount: 8, deletable: false }] });

async function openCategories(page, withImage) {
    await pictures(page);
    await page.route("**/api/me", (route) => route.fulfill({ json: ada }));
    await page.route("**/api/admin/import", (route) => route.fulfill({ json: { alert: null } }));
    await page.route(/\/api\/admin\/categories$/, (route) =>
        route.fulfill({ json: { categories: [category(1, "Musique", "musique", withImage ? `${MEDIA}/orchestre.svg` : undefined), category(2, "Spectacles", "spectacles", `${MEDIA}/piste.svg`)] } }),
    );
    await page.goto("/admin/categories");
    await page.getByRole("button", { name: "Musique", exact: true }).click();
    await page.getByText("Image par défaut", { exact: true }).first().waitFor();
}

export const scenes = [
    {
        name: "sans-image",
        caption: "Chaque catégorie a sa partie « Image par défaut ». Sans image, la ligne le dit, même quand le bloc est replié.",
        alt: "La catégorie Musique dépliée dans l'administration : « Sans image par défaut », et le champ pour choisir une image avec la case des droits.",
        async play(page) {
            await openCategories(page, false);
            await bring(page, page.getByRole("region", { name: "Musique" }).getByText("Image par défaut", { exact: true }).first(), 220);
        },
    },
    {
        name: "avec-image",
        caption: "L'image est montrée dans le même cadre que les cartes d'événements ; elle se remplace ou se retire à tout moment.",
        alt: "La même partie avec une image enregistrée : l'aperçu et le bouton « Retirer l'image ».",
        async play(page) {
            await openCategories(page, true);
            await bring(page, page.getByRole("region", { name: "Musique" }).getByText("Image par défaut", { exact: true }).first(), 60);
        },
    },
    {
        name: "une-fiche-sans-photo",
        caption: "Un concert publié sans photo montre l'image de la catégorie Musique, au lieu du même dessin pour tout le site.",
        alt: "La page d'un concert sans photo : à la place des photos, l'image de la catégorie, un orchestre dessiné.",
        async play(page) {
            await page.route("https://api.epika.test/media/**", (route) => route.fulfill({ contentType: "image/svg+xml", body: PICTURES["orchestre.svg"] }));
            await page.goto("/evenements/concert-sans-photo");
            await page.getByRole("heading", { level: 1 }).waitFor();
            await rest(page);
        },
    },
    {
        name: "les-vignettes",
        caption: "Le tableau de bord de l'organisateur montre l'image de chaque événement, et une icône devant la date et les vues.",
        alt: "« À venir » et « Les plus vus » : chaque événement avec sa vignette, sa date et ses vues.",
        async play(page) {
            await logInAsManager(page);
            await page.route("**/api/me/organization/dashboard", (route) =>
                route.fulfill({ json: { organizationBlockers: [], counts: { all: 3, draft: 0, published: 2, finished: 1, cancelled: 0, suspended: 0 }, totalViews: 887, drafts: [], suspendedEvents: [], upcomingEvents: [LINES.ball, LINES.concert], mostViewedEvents: [LINES.past, LINES.ball, LINES.concert] } }),
            );
            await page.goto("/mon-espace/structure/tableau-de-bord");
            await bring(page, page.getByRole("heading", { name: "À venir", exact: true }), 40);
        },
    },
];
