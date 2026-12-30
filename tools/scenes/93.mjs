/** The legal pages (#93) and the contact form (#386). Fictitious message; nothing leaves for a real API. */
import { bring, rest } from "./shared.mjs";

async function fill(page) {
    await page.goto("/contact", { waitUntil: "networkidle" });
    await page.getByLabel("Sujet").selectOption("Contester une décision");
    await page.getByLabel("Message").fill("Mon événement a été suspendu, et je ne comprends pas pourquoi.");
    await page.getByLabel("Adresse e-mail").fill("jane.doe@example.com");
}

export const scenes = [
    {
        name: "le-formulaire",
        caption: "Le formulaire de contact d'abord. L'aide sous « Message » suit le sujet choisi, pour dire ce qu'il est utile d'écrire.",
        alt: "La page « Contact » : le sujet « Contester une décision », le message et son aide, l'adresse e-mail.",
        async play(page) {
            await fill(page);
            await rest(page);
            await page.evaluate(() => window.scrollTo(0, 0));
        },
    },
    {
        name: "le-message-envoye",
        caption: "Après l'envoi, le message reste à l'écran avec « Copier le message » : le site ne le garde pas, la personne peut le garder.",
        alt: "« Merci, votre message a été envoyé. », suivi du message et du bouton « Copier le message ».",
        async play(page) {
            await page.route("**/api/contact", (route) => route.fulfill({ status: 202, body: "" }));
            await fill(page);
            await page.getByRole("button", { name: "Envoyer le message" }).click();
            await page.getByRole("heading", { name: "Merci, votre message a été envoyé." }).waitFor();
            await rest(page);
        },
    },
    {
        name: "les-conditions",
        caption: "Chaque page légale commence par sa date et un sommaire, et ses titres disent ce qu'on y trouve.",
        alt: "Le haut de la page « Conditions générales d'utilisation » : le titre, la date de mise à jour et le sommaire.",
        async play(page) {
            await page.goto("/cgu");
            await page.getByRole("heading", { level: 1 }).waitFor();
            await rest(page);
        },
    },
    {
        name: "le-pied-de-page",
        caption: "Les quatre pages sont reliées depuis le pied de page, sur tout le site.",
        alt: "Le pied de page du site, avec les liens Contact, Mentions légales, Conditions d'utilisation et Confidentialité.",
        async play(page) {
            await page.goto("/cgu");
            await page.getByRole("heading", { level: 1 }).waitFor();
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await rest(page);
        },
    },
];
