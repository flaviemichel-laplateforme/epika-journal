/** The address and the venue suggested while typing (#221, #355). The suggestions are played by page.route. */
import { BAL } from "./84.mjs";
import { bring, logInAsManager } from "./shared.mjs";

const VENUES = [
    { group: "own", venueName: "Salle des fêtes", address: "30 avenue de la République", postalCode: "83210", city: "La Farlède", accessibility: "Accès en fauteuil par la cour.", parkingAccess: "Parking derrière la mairie." },
    { group: "epika", venueName: "Salle Gérard Philipe", address: "4 place Camus", postalCode: "83000", city: "Toulon", accessibility: null, parkingAccess: null },
    { group: "epika", venueName: "Salle des lices", address: "12 rue du Marché", postalCode: "83000", city: "Toulon", accessibility: null, parkingAccess: null },
];

async function openPlace(page) {
    await logInAsManager(page);
    await page.route("**/api/me/organization/events/42", (route) => route.fulfill({ json: { ...BAL, venueName: null, address: null, accessibility: null, parkingAccess: null, photos: [], programPdfUrl: null, programSteps: [] } }));
    await page.route("**/api/me/organization/venues?*", (route) => route.fulfill({ json: { items: VENUES } }));
    await page.route("**/api/geo/addresses?*", (route) =>
        route.fulfill({ json: { items: ["12 Avenue de la République", "120 Avenue de la République", "12 Bis Avenue de la République"].map((address) => ({ address, postcode: "83210", city: "La Farlède" })) } }),
    );
    await page.goto("/mon-espace/structure/evenements/42?etape=lieu");
    await page.getByRole("combobox", { name: /^Nom du lieu/ }).waitFor();
}

export const scenes = [
    {
        name: "les-lieux-proposes",
        caption: "Trois lettres suffisent : d'abord les lieux déjà utilisés par la structure, puis ceux des autres événements publics.",
        alt: "La liste sous « Nom du lieu » : « Vos lieux » avec la salle des fêtes, puis « Sur Epika » avec deux salles de Toulon.",
        async play(page) {
            await openPlace(page);
            const venue = page.getByRole("combobox", { name: /^Nom du lieu/ });
            await venue.pressSequentially("salle");
            await page.getByRole("option", { name: /^Salle des fêtes/ }).waitFor();
            await bring(page, venue, 160);
        },
    },
    {
        name: "le-lieu-repris",
        caption: "Un choix remplit tout : l'adresse, le code postal, la ville, et pour un lieu à soi, l'accessibilité et le parking.",
        alt: "Le lieu repris : le nom, l'adresse, le code postal et la ville remplis, puis l'accessibilité.",
        async play(page) {
            await openPlace(page);
            const venue = page.getByRole("combobox", { name: /^Nom du lieu/ });
            await venue.pressSequentially("salle");
            await page.getByRole("option", { name: /^Salle des fêtes/ }).click();
            await page.getByText(/^Lieu repris/).waitFor();
            await bring(page, venue, 160);
        },
    },
    {
        name: "l-adresse-proposee",
        caption: "Pour un lieu nouveau, l'adresse officielle est proposée pendant la frappe, d'abord dans la commune déjà indiquée.",
        alt: "La liste sous le champ « Adresse » : trois adresses de l'avenue de la République, à La Farlède.",
        async play(page) {
            await openPlace(page);
            const address = page.getByRole("combobox", { name: /^Adresse/ });
            await address.pressSequentially("12 avenue de la r");
            await page.getByRole("option", { name: /^12 Avenue/ }).waitFor();
            await bring(page, address, 200);
        },
    },
];
