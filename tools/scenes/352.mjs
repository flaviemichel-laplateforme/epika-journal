/** The page of an event and its form (#352, #356, #360, #363). The public fake API, then the draft of #84 held in memory. */
import { BAL } from "./84.mjs";
import { bring, logInAsManager, rest } from "./shared.mjs";

async function openStep(page, step, changes = {}) {
    await logInAsManager(page);
    await page.route("**/api/me/organization/events/42", (route) => route.fulfill({ json: { ...BAL, photos: [], programPdfUrl: null, programSteps: [], ...changes } }));
    await page.goto(`/mon-espace/structure/evenements/42?etape=${step}`);
    await page.getByRole("heading", { level: 1 }).waitFor();
}

async function openPage(page) {
    await page.route("https://data.geopf.fr/**", (route) => route.abort());
    await page.goto("/evenements/fiche-complete");
    await page.getByRole("heading", { level: 1 }).waitFor();
}

export const scenes = [
    {
        name: "l-en-tete",
        caption: "La fiche dit l'essentiel une seule fois : le titre, la date et les heures, l'adresse avec « Voir sur la carte », l'organisateur.",
        alt: "Le haut de la page d'un événement : les pastilles, le titre, la date avec ses heures et l'adresse.",
        async play(page, context, format) {
            await openPage(page);
            await bring(page, page.getByRole("heading", { level: 1 }), format === "mobile" ? 90 : 200);
        },
    },
    {
        name: "les-infos-pratiques",
        caption: "Les informations pratiques ne sont plus cachées dans des volets : une carte par sujet, l'accessibilité en premier.",
        alt: "Les cartes d'informations pratiques, chacune avec son icône : accessibilité, tarifs, parking, restauration.",
        async play(page) {
            await openPage(page);
            await bring(page, page.getByRole("heading", { name: /^Accessibilité/ }).first(), 90);
        },
    },
    {
        name: "l-etape-tarif",
        caption: "Trois étapes suffisent pour publier. « Tarif » est la dernière obligatoire : son bouton mène à la publication, et les étapes facultatives sont proposées à part.",
        alt: "L'étape « Tarif et réservation » du formulaire, avec la progression des étapes en haut.",
        async play(page) {
            await openStep(page, "tarif");
            await rest(page);
        },
    },
    {
        name: "le-telephone-refuse",
        caption: "Un numéro réservé au démarchage téléphonique est refusé sous le champ, avec la raison.",
        alt: "Le champ du téléphone de contact, avec son message d'erreur.",
        async play(page) {
            await openStep(page, "tarif", { bookingMode: "contact", externalBookingUrl: null });
            const phone = page.getByRole("textbox", { name: /^Téléphone/ });
            await phone.fill("09 48 12 34 56");
            await phone.blur();
            await bring(page, phone, 220);
        },
    },
];
