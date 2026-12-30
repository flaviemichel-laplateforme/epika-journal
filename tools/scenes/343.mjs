/** The photo of the home page (#343), the photos in large (#337) and the sort by distance (#380): the public fake API. */
import { pictures, rest } from "./shared.mjs";
import { PICTURES } from "./84.mjs";


async function openPhotos(page) {
    await pictures(page);
    await page.route("https://img.openagenda.com/**", (route) => route.fulfill({ contentType: "image/svg+xml", body: PICTURES["orchestre.svg"] }));
    await page.route("https://data.geopf.fr/**", (route) => route.abort());
    await page.goto("/evenements/plongee");
    await page.getByRole("button", { name: /^Agrandir la photo 1/ }).waitFor();
}

export const scenes = [
    {
        name: "la-photo-de-l-accueil",
        caption: "L'accueil a une vraie photo, sous un voile bleu nuit assez sombre pour que le texte reste lisible partout.",
        alt: "Le haut de la page d'accueil : la photo de fond, le titre, puis la recherche avec ses champs et le bouton « Autour de moi ».",
        async play(page) {
            await page.goto("/");
            await page.getByRole("heading", { level: 1 }).waitFor();
            await rest(page);
        },
    },
    {
        name: "la-photo-en-grand",
        caption: "Une photo s'ouvre en grand, entière, avec son crédit, et sa légende quand elle en a une. Échap la ferme et rend le focus à la photo.",
        alt: "La fenêtre « Photo agrandie » : la photo entière (un dessin d'orchestre), son crédit et le bouton « Fermer ».",
        async play(page) {
            await openPhotos(page);
            await page.getByRole("button", { name: /^Agrandir la photo 1/ }).click();
            await page.getByRole("dialog", { name: /^Photo agrandie/ }).waitFor();
            await page.mouse.move(0, 0);
        },
    },
    {
        name: "plus-proche-d-abord",
        caption: "Sur ordinateur, « Plus proche d'abord » est sur la ligne du nombre de résultats : les événements remontent d'environ 70 pixels.",
        alt: "La recherche à Toulon : le nombre d'événements, le bouton « Plus proche d'abord » et le choix entre liste et cartes.",
        async play(page) {
            await page.goto("/recherche?ville=Toulon");
            await page.getByRole("heading", { level: 1 }).waitFor();
            await rest(page);
        },
    },
];
