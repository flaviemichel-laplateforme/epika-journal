/** A visitor, without an account: from the home page to a date in their calendar. */
export const journey = {
    poster: 1,
    async open(page) {
        await page.goto("/");
        await page.getByRole("heading", { level: 1 }).waitFor();
    },
    async play({ page, say, click, type, show, pause, pointAt }) {
        await say("Sans compte, on cherche une sortie près de chez soi.", 2.5);
        const form = page.getByRole("search", { name: "Rechercher un événement" });
        await say("On tape le début de sa ville : le site propose les communes.", 1.5);
        await type(form.getByLabel("Où ?"), "Toul", 140);
        await click(page.getByRole("option", { name: /^Toulon/ }));
        await click(form.getByRole("button", { name: "Rechercher" }));
        await page.getByRole("heading", { level: 1, name: "Événements à Toulon" }).waitFor();
        await say("Les événements des environs, avec la date, le lieu et le prix.", 2.5);
        await say("Les filtres affinent la liste. Ici, seulement les sorties gratuites.", 1.5);
        await click(page.getByRole("complementary").getByText("Gratuit uniquement", { exact: true }));
        await page.getByRole("button", { name: "Gratuit : retirer ce filtre" }).waitFor();
        await pause(1.5);
        await say("Un clic ouvre la page de l'événement.", 1.2);
        await click(page.getByRole("link", { name: "Concert de l'harmonie", exact: true }));
        await page.getByRole("heading", { level: 1, name: "Concert de l'harmonie" }).waitFor();
        await pause(1.8);
        await say("La description, le programme, le lieu et l'accessibilité : tout est sur la même page.", 1);
        await show(page.getByRole("heading", { name: "Programme détaillé" }));
        await pause(2.5);
        await say("La date s'ajoute à son agenda : Google, Apple, Outlook ou un autre.", 1);
        const calendar = page.getByRole("region", { name: "Ajouter à mon agenda" });
        await click(calendar.locator("summary"));
        await pause(2.8);
        await say("Et si une information est fausse, chacun peut le signaler, même sans compte.", 1);
        await click(page.getByRole("button", { name: "Signaler un problème sur cet événement" }));
        await pointAt(page.getByRole("dialog").getByText("Informations erronées", { exact: false }).first());
        await pause(3);
    },
};
