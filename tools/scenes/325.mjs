/**
 * « Ma structure » once approved (#323), « Mon profil public » with its live preview (#325), and the account's locked
 * e-mail (#326). Fictitious person and association.
 */
import { bring, logInAsManager, rest } from "./shared.mjs";

const profile = (page, changes = {}) => logInAsManager(page, { description: null, profileComplete: false, missingProfileFields: ["description", "image"], publicPhone: null, publicEmail: null, ...changes });

async function openProfile(page) {
    await page.goto("/mon-espace/structure/profil");
    await page.getByRole("heading", { level: 2, name: "Aperçu de ma fiche" }).waitFor();
}

export const scenes = [
    {
        name: "ma-structure-validee",
        caption: "« Ma structure » une fois validée : l'état du profil et une seule action principale, sans les étapes déjà passées.",
        alt: "La page « Ma structure » d'un comité des fêtes validé : la suite à donner, le résumé et la partie « Profil public ».",
        async play(page) {
            await logInAsManager(page);
            await page.goto("/mon-espace/structure");
            await page.getByRole("heading", { name: "Profil public" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "l-apercu-en-direct",
        caption: "Sur un grand écran, l'aperçu de la fiche suit la frappe, à côté du formulaire. Sur téléphone et tablette, il est à la fin de la page.",
        alt: "La page « Mon profil public » pendant la saisie de la présentation.",
        async play(page, context, format) {
            await profile(page);
            await openProfile(page);
            const text = page.getByRole("textbox", { name: "Présentation" });
            await text.fill("Le comité organise le bal d'été, le marché de Noël et le vide-grenier du village, toute l'année, avec ses bénévoles.");
            await bring(page, format === "desktop" ? text : page.getByRole("heading", { level: 2, name: "Aperçu de ma fiche" }), format === "desktop" ? 240 : 24);
        },
    },
    {
        name: "longueur-suffisante",
        caption: "Dès que la présentation atteint 80 caractères, une coche et une phrase le disent, une seule fois pour un lecteur d'écran.",
        alt: "Le champ « Présentation » rempli, avec « Longueur suffisante pour un profil complet. »",
        async play(page) {
            await profile(page);
            await openProfile(page);
            const text = page.getByRole("textbox", { name: "Présentation" });
            await text.fill("Le comité organise le bal d'été, le marché de Noël et le vide-grenier du village, toute l'année, avec ses bénévoles.");
            await page.getByText("Longueur suffisante pour un profil complet.").waitFor();
            await bring(page, text, 160);
        },
    },
    {
        name: "ce-qui-est-verrouille",
        caption: "Ce qui ne peut pas être changé a partout la même allure : un fond neutre et un cadenas. Ici, l'adresse e-mail du compte. « Supprimer mon compte » est maintenant en bas de cette page.",
        alt: "La page « Mes informations » : l'adresse e-mail sur un fond neutre avec un cadenas, le bouton « Enregistrer », puis « Supprimer mon compte ».",
        async play(page, context, format) {
            await logInAsManager(page);
            await page.goto("/mon-espace/informations");
            await page.getByRole("button", { name: "Enregistrer" }).waitFor();
            if (format === "mobile") {
                await bring(page, page.getByText("camille.martin@example.com"), 200);
            }
            await rest(page);
        },
    },
];
