/**
 * « Ajouter à mon agenda » (#254), against Epika's fake API: « plongee », 12 dates, and « atelier-poterie », one
 * date; the same selectors as Epika's e2e/event-page.spec.ts. Nothing of Google nor of OpenAgenda is called.
 * The fake API starts its events 24 hours from now: run the captures in the daytime, or the dive is at night.
 */

/** The event page, once its title is written; the photo of OpenAgenda is refused: its placeholder is shown. */
async function open(page, context, slug = "plongee") {
    await context.route("https://img.openagenda.com/**", (route) => route.fulfill({ status: 404 }));
    await page.goto(`/evenements/${slug}`);
    await page.getByRole("heading", { level: 1 }).first().waitFor();
}

/** Scrolls an element near the top of the screen, and moves the mouse away (no hover left). */
async function bring(page, locator, above) {
    await locator.evaluate((element, margin) => {
        window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - margin);
    }, above);
    await page.mouse.move(0, 0);
}

const block = (page) => page.getByRole("region", { name: "Ajouter à mon agenda" });

export const scenes = [
    {
        name: "bouton",
        caption: "Le bouton « Ajouter à mon agenda », menu fermé. Sur ordinateur, il forme une carte avec la date, jumelle de la carte de réservation ; sur téléphone, il est centré.",
        alt: "La page « Plongée sous-marine », avec le bouton « Ajouter à mon agenda » au-dessus des dates.",
        async play(page, context) {
            await open(page, context);
            await bring(page, block(page), 330);
        },
    },
    {
        name: "choix",
        caption: "Le menu ouvert : la date en toutes lettres, avec l'année, puis quatre choix. Le rappel sur les modifications n'apparaît qu'ici.",
        alt: "Le menu ouvert : Google Agenda, « S'ouvre déjà rempli » ; Apple Calendrier, Outlook et Autres calendriers, « Télécharger le fichier .ics » ; puis la phrase « Les modifications de l'événement ne sont pas synchronisées avec votre agenda. »",
        async play(page, context, format) {
            await open(page, context);
            await block(page).locator("summary").click();
            await bring(page, block(page), format === "mobile" ? 16 : 120);
        },
    },
    {
        name: "autre-date",
        caption: "Chaque autre date a son propre menu, avec les mêmes choix. Sur téléphone, la ligne montre seulement l'icône et « Agenda ».",
        alt: "La section « Les dates (12) » : le menu de la deuxième date est ouvert, avec les quatre choix d'agenda.",
        async play(page, context, format) {
            await open(page, context);
            const dates = page.getByRole("region", { name: "Les dates (12)" });
            await dates.locator("summary").first().click();
            await bring(page, dates, format === "mobile" ? 16 : 90);
        },
    },
    {
        name: "seance-terminee",
        caption: "La séance s'est terminée pendant que la page était ouverte : le clic ramène à la page à jour, avec un message.",
        alt: "Le haut de la page « Atelier poterie », avec le message « Cette séance ne peut plus être ajoutée à votre agenda. Voici les informations à jour. »",
        async play(page, context) {
            await open(page, context, "atelier-poterie");
            const outlook = block(page).getByRole("link", { name: /^Outlook/ });
            await block(page).locator("summary").click();
            // The link as an old tab keeps it: an occurrence the API no longer gives.
            await outlook.evaluate((link) => link.setAttribute("href", "/api/events/atelier-poterie/occurrences/999.ics"));
            await outlook.click();
            await page.waitForURL(/agenda=indisponible$/);
            await page.getByText("Cette séance ne peut plus être ajoutée à votre agenda.").waitFor();
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.mouse.move(0, 0);
        },
    },
];
