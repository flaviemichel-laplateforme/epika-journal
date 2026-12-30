/**
 * Moving between the spaces on a phone (#310, #313), « Mon espace » for the participant (#311), and the text at 200 %
 * (#318, #319). Fictitious people and events; the account routes are played by page.route.
 */
import { MEDIA, ada, at, bring, camille, manager, pictures, rest, spaceMenu } from "./shared.mjs";

const card = (index) => ({
    slug: `evenement-${index}`,
    title: ["Bal du village", "Concert de l'harmonie", "Atelier de poterie", "Vide-grenier du port"][index % 4],
    city: ["La Farlède", "Hyères", "Toulon", "Bandol"][index % 4],
    start: at(3 + index * 4),
    end: at(3 + index * 4, 22),
    otherDates: 0,
    cancelled: false,
    free: true,
    priceKnown: true,
    ...(index % 4 === 2 ? {} : { photoUrl: `${MEDIA}/${["lampions.svg", "orchestre.svg", "", "piste.svg"][index % 4]}` }),
    organizerName: ["Comité des fêtes du village", "Harmonie municipale", "Atelier de la Terre", "Association du port"][index % 4],
});

async function logIn(page, user, favourites = 3) {
    const items = Array.from({ length: favourites }, (_, index) => card(index));
    await pictures(page);
    await page.route(/\/api\/(me\/organization|admin)(\/.*)?(\?.*)?$/, (route) => route.fulfill({ status: 404, json: { status: 404 } }));
    await page.route("**/api/me", (route) => route.fulfill({ json: user }));
    await page.route("**/api/me/favorites/slugs", (route) => route.fulfill({ json: { slugs: items.map(({ slug }) => slug) } }));
    await page.route(/\/api\/me\/favorites(\?.*)?$/, (route) => route.fulfill({ json: { items, totalItems: items.length, page: 1, itemsPerPage: 20 } }));
}

const jane = { ...camille, city: "Toulon", organization: null };

export const scenes = [
    {
        name: "la-barre-d-espace",
        caption: "Sur téléphone, une barre bleu nuit dit où l'on est : l'espace, la page, et « Menu ». Sur ordinateur, rien ne change : la barre latérale reste la seule navigation.",
        alt: { mobile: "La page « Mes favoris » sur téléphone : sous l'en-tête, la barre « Mon espace, Mes favoris, Menu ».", desktop: "La page « Mes favoris » avec la barre latérale de « Mon espace » à gauche." },
        async play(page) {
            await logIn(page, { ...manager, city: "Toulon" });
            await page.goto("/mon-espace/favoris");
            await page.getByRole("heading", { name: "Bal du village" }).first().waitFor();
            await rest(page);
        },
    },
    {
        name: "le-menu-deplie",
        caption: "Dépliée, la barre donne les pages de l'espace, puis les autres espaces. Elle pousse la page, elle ne la recouvre jamais. Sur ordinateur, le même choix est dans la barre latérale.",
        alt: { mobile: "La barre dépliée : les pages de « Mon espace », puis « Changer d'espace » avec les autres espaces.", desktop: "La barre latérale avec la liste des espaces ouverte." },
        async play(page, context, format) {
            await logIn(page, { ...ada, organization: manager.organization });
            await page.goto("/mon-espace/favoris");
            await page.getByRole("heading", { name: "Bal du village" }).first().waitFor();
            if (format === "mobile") {
                await spaceMenu(page).click();
            } else {
                await page.getByRole("navigation", { name: "Mon espace" }).getByRole("button", { name: /Changer d'espace$/ }).click();
            }
            await rest(page);
        },
    },
    {
        name: "l-espace-du-participant",
        caption: "« Mon espace » ne parle plus que de la personne : son prochain rendez-vous, « Devenir organisateur » pour qui n'a pas de structure, ses favoris, son compte.",
        alt: "La page « Mon espace » : l'accueil, puis « Votre prochain rendez-vous » avec le bal du village.",
        async play(page) {
            await logIn(page, jane);
            await page.goto("/mon-espace");
            await page.getByRole("region", { name: "Votre prochain rendez-vous" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "haut-de-page",
        caption: "Au bout d'une page de plus de quatre écrans, « Haut de page » ramène à la barre d'espace. Le lien n'existe que sur téléphone et tablette, et seulement quand la page est longue.",
        alt: { mobile: "Le bas d'une longue liste de favoris : le lien « Haut de page » sous la dernière carte.", desktop: "Le bas de la même liste sur ordinateur, sans lien « Haut de page »." },
        async play(page) {
            await logIn(page, jane, 20);
            await page.goto("/mon-espace/favoris");
            await page.getByRole("heading", { name: "Bal du village" }).first().waitFor();
            await page.waitForLoadState("networkidle").catch(() => {});
            await page.evaluate(() => window.scrollTo(0, document.querySelector("main").getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 90));
            await rest(page);
        },
    },
    {
        name: "texte-a-200",
        caption: "Avec le texte agrandi à 200 %, les boutons grandissent avec leurs mots. Sur un petit écran, la barre du bas ne garde que ses icônes : les quatre mots se chevauchaient.",
        alt: "« Mon espace » avec le texte à 200 % : un bouton dont le libellé tient sur plusieurs lignes, entier dans son fond.",
        async play(page) {
            await logIn(page, jane);
            await page.goto("/mon-espace");
            await page.getByRole("link", { name: "Déclarer ma structure" }).waitFor();
            await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
            await bring(page, page.getByRole("link", { name: "Déclarer ma structure" }), 300);
        },
    },
];
