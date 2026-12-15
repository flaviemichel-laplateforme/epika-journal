/**
 * Removing the programme PDF of an event (#288), told as one story: Ada, an administrator, opens « Bal du village »,
 * finds its PDF, removes it for good with a ground and the facts; another time, its organizer sent a new PDF while Ada
 * was reading, and nothing is removed; the window « Suspendre » reminds that a suspension hides no file; Camille, the
 * organizer, reads why at the step where she would send another one; the e-mail she receives. Against Epika's
 * production with the account and the API routes replaced by page.route, as in the scenes of #88 and Epika's
 * e2e/admin-events.spec.ts. The e-mail is Epika's own template (templates/emails), rendered by Symfony with the
 * fictitious data of 288-mails/. Fictitious people (Ada Lovelace, Camille Martin), organization and event; the « photos »
 * are the drawings of the scene of #84, never real pictures.
 */
import { readFile } from "node:fs/promises";
import { BAL, camille, comite, PICTURES } from "./84.mjs";

const ada = { id: 9, email: "ada.lovelace@example.com", firstName: "Ada", lastName: "Lovelace", phone: null, city: null, roles: ["ROLE_USER", "ROLE_ADMIN"], emailVerified: true, organization: null };

const MEDIA = "https://media.epika.test/events";
const PDF = `${MEDIA}/programme-du-bal.pdf`;
const NEW_PDF = `${MEDIA}/programme-du-bal-v2.pdf`;
const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
const EMPTY_TILE = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

const GROUNDS = {
    illegal_content: "Contenu illicite",
    misleading: "Information trompeuse ou frauduleuse",
    inappropriate: "Contenu inapproprié",
    not_a_local_event: "Ce n'est pas un événement local",
    third_party_rights: "Atteinte aux droits d'autrui",
    other: "Autre",
};

/** What Ada types: the same words as in the e-mail of 288-mails/. */
const FACTS = "Le PDF reproduit les pages d'un guide de danse vendu en librairie.\nSon éditeur demande le retrait.";

const photo = (id, file, caption, position) => ({ id, url: `${MEDIA}/${file}`, caption, credit: "Comité des fêtes du village", primary: position === 0, position, hidden: false, hiddenGround: null, hiddenReason: null });

/**
 * Ada and the routes of the moderation of « Bal du village », held in memory and changed as the real API would.
 * « replaced »: Camille sends another PDF just before Ada decides (409, with the API's real message).
 */
async function logInAsAda(page, { replaced = false } = {}) {
    const held = { status: "published", pdf: PDF, history: [] };
    const detail = () => ({
        id: 21,
        title: "Bal du village",
        slug: "bal-du-village",
        publicationStatus: held.status,
        imported: false,
        past: false,
        hasManagerToTell: true,
        organizationId: 7,
        organizationName: comite.name,
        photos: [photo(31, "lampions.svg", "La place du village sous les lampions", 0), photo(32, "orchestre.svg", "L'orchestre sur la scène", 1)],
        programPdfUrl: held.pdf,
        suspension: null,
        history: held.history,
        pendingReports: 0,
    });

    await page.route(`${MEDIA}/**`, (route) => route.fulfill({ contentType: "image/svg+xml", body: PICTURES[new URL(route.request().url()).pathname.split("/").pop()] ?? PICTURES["lampions.svg"] }));
    await page.route("**/api/me", (route) => route.fulfill(json(ada)));
    await page.route(/\/api\/admin\/events\/21$/, (route) => route.fulfill(json(detail())));
    await page.route(/\/api\/admin\/events\/21\/program-pdf\/removal$/, (route) => {
        const body = route.request().postDataJSON();
        if (replaced) {
            held.pdf = NEW_PDF;
        }
        if (body.programPdfUrl !== held.pdf) {
            return route.fulfill({ status: 409, contentType: "application/problem+json", body: JSON.stringify({ status: 409, detail: "Ce PDF a changé entre-temps. Actualisez la page." }) });
        }
        held.pdf = null;
        held.history = [{ action: "remove_program_pdf", ground: GROUNDS[body.ground], reason: body.reason.trim(), photoId: null, fileSource: "events/programme-du-bal.pdf", performedAt: "2026-12-14T10:00:00+01:00", moderator: "Ada Lovelace" }];

        return route.fulfill(json(detail()));
    });
}

/** Camille on her « Bal du village », whose PDF the team removed. */
async function logInAsCamille(page) {
    const view = {
        ...BAL,
        photos: [],
        programPdfUrl: null,
        programPdfRemoval: { ground: GROUNDS.third_party_rights, reason: FACTS, removedAt: "2026-12-14T10:00:00+01:00" },
        programSteps: [],
    };
    await page.route("https://data.geopf.fr/**", (route) => route.fulfill({ contentType: "image/png", body: EMPTY_TILE }));
    await page.route("**/api/me", (route) => route.fulfill(json({ ...camille, organization: { name: comite.name, slug: comite.slug, status: comite.status } })));
    await page.route("**/api/me/organization", (route) => route.fulfill(json(comite)));
    await page.route("**/api/me/organization/events/42", (route) => route.fulfill(json(view)));
}

/** No caret, no hover, no focus ring left by the script in the shot. */
async function rest(page) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
}

async function scrollTo(page, locator, above = 16) {
    await locator.waitFor();
    await locator.evaluate((element) => element.scrollIntoView({ block: "start" }));
    await page.evaluate((space) => window.scrollBy(0, -space), above);
}

async function openDetail(page) {
    await page.goto("/admin/evenements/21");
    await page.getByRole("region", { name: "PDF du programme" }).waitFor();
}

/** The window « Retirer ce PDF ? », filled in as Ada does. */
async function fillRemoval(page) {
    await page.getByRole("region", { name: "PDF du programme" }).getByRole("button", { name: "Retirer le PDF" }).click();
    const dialog = page.getByRole("dialog", { name: "Retirer ce PDF ?" });
    await dialog.getByRole("radio", { name: GROUNDS.third_party_rights }).check();
    await dialog.getByRole("textbox", { name: /Faits/ }).fill(FACTS);

    return dialog;
}

export const scenes = [
    {
        name: "le-pdf-sur-la-fiche",
        caption: "Sur la fiche d'un événement, l'administration voit maintenant son PDF du programme, à côté de ses images : un lien pour le lire, et « Retirer le PDF ».",
        alt: {
            desktop: "La fiche « Bal du village » de l'administration, défilée jusqu'à l'encadré « PDF du programme » : le lien « Voir le PDF (nouvel onglet) » et le bouton « Retirer le PDF ».",
            mobile: "La fiche « Bal du village » sur téléphone, défilée jusqu'à l'encadré « PDF du programme » : le lien « Voir le PDF (nouvel onglet) » et le bouton « Retirer le PDF ».",
        },
        async play(page) {
            await logInAsAda(page);
            await openDetail(page);
            await scrollTo(page, page.getByRole("region", { name: "PDF du programme" }), 120);
            await rest(page);
        },
    },
    {
        name: "retirer-ce-pdf",
        caption: "La fenêtre dit que le retrait est définitif : contrairement à une image masquée, rien ne remet ce PDF en ligne. Un motif, des faits, et la structure est prévenue par e-mail.",
        alt: {
            desktop: "La fenêtre « Retirer ce PDF ? » : « Le PDF du programme de « Bal du village » est supprimé pour de bon : il ne pourra pas être remis en ligne. Le reste de l'événement ne change pas. Le motif et les faits sont envoyés par e-mail à la personne qui gère la structure, avec l'adresse pour contester. », puis le motif « Atteinte aux droits d'autrui » coché parmi six, et le début des faits.",
            mobile: "La fenêtre « Retirer ce PDF ? » sur téléphone : la phrase « … est supprimé pour de bon : il ne pourra pas être remis en ligne. », ce qui est envoyé à la structure, puis le motif « Atteinte aux droits d'autrui » coché parmi six.",
        },
        async play(page) {
            await logInAsAda(page);
            await openDetail(page);
            const dialog = await fillRemoval(page);
            await dialog.getByRole("heading", { name: "Retirer ce PDF ?" }).evaluate((element) => element.scrollIntoView({ block: "start" }));
            await rest(page);
        },
    },
    {
        name: "pdf-retire",
        caption: "Retiré : le fichier est supprimé, son adresse ne répond plus. L'encadré dit « Aucun PDF. », et l'historique de la modération garde la décision, avec qui, quand, le motif et les faits.",
        alt: {
            desktop: "La fiche « Bal du village » après le retrait : le message « Le PDF du programme est retiré. La personne qui gère la structure est prévenue par e-mail. », l'encadré « PDF du programme » qui dit « Aucun PDF. », et dans l'historique « PDF du programme retiré » par Ada Lovelace, avec le motif et les faits.",
            mobile: "La fiche « Bal du village » sur téléphone après le retrait : l'encadré « PDF du programme » qui dit « Aucun PDF. », puis le début de l'historique de la modération.",
        },
        async play(page) {
            await logInAsAda(page);
            await openDetail(page);
            const dialog = await fillRemoval(page);
            await dialog.getByRole("button", { name: "Retirer le PDF" }).click();
            await page.getByRole("status").filter({ hasText: "Le PDF du programme est retiré." }).waitFor();
            await scrollTo(page, page.getByRole("region", { name: "PDF du programme" }), 120);
            await rest(page);
        },
    },
    {
        name: "change-entre-temps",
        caption: "L'organisatrice a envoyé un nouveau PDF pendant qu'Ada lisait l'ancien. Personne n'a lu le nouveau : rien n'est retiré, et la fenêtre le dit.",
        alt: "La fenêtre « Retirer ce PDF ? » avec le message « Ce PDF a changé entre-temps. Actualisez la page. »",
        async play(page) {
            await logInAsAda(page, { replaced: true });
            await openDetail(page);
            const dialog = await fillRemoval(page);
            await dialog.getByRole("button", { name: "Retirer le PDF" }).click();
            const message = dialog.getByText("Ce PDF a changé entre-temps. Actualisez la page.");
            await message.waitFor();
            await message.evaluate((element) => element.scrollIntoView({ block: "center" }));
            await rest(page);
        },
    },
    {
        name: "la-suspension-ne-cache-pas-les-fichiers",
        caption: "Une suspension cache la page de l'événement, pas ses fichiers : une image ou un PDF reste lisible par qui a gardé son adresse. La fenêtre « Suspendre » le rappelle, et dit comment les retirer aussi.",
        alt: "La fenêtre « Suspendre cet événement ? » : ce que la suspension change, puis le rappel « Les images et le PDF restent accessibles à qui a gardé leur adresse directe. Si l'un d'eux pose problème, masquez l'image ou retirez le PDF. », et le début des motifs.",
        async play(page) {
            await logInAsAda(page);
            await openDetail(page);
            await page.getByRole("button", { name: "Suspendre", exact: true }).click();
            const reminder = page.getByRole("dialog").getByText(/Les images et le PDF restent accessibles/);
            await reminder.waitFor();
            await reminder.evaluate((element) => element.scrollIntoView({ block: "center" }));
            await rest(page);
        },
    },
    {
        name: "cote-organisatrice",
        caption: "Côté organisatrice, l'explication est là où elle enverrait un nouveau fichier : « PDF retiré par l'équipe d'Epika », quand, le motif et les faits. Elle disparaît dès qu'un nouveau PDF est envoyé.",
        alt: "L'étape « Photos et programme » du formulaire de Camille : sous « PDF du programme (facultatif) », l'encadré « PDF retiré par l'équipe d'Epika », « Le 14 décembre 2026. Vous pouvez envoyer un nouveau PDF, sans ce qui a posé problème. », le motif « Atteinte aux droits d'autrui » et les faits sur deux lignes, puis le bouton « Ajouter un PDF du programme ».",
        async play(page) {
            await logInAsCamille(page);
            await page.goto("/mon-espace/structure/evenements/42?etape=photos");
            await page.getByRole("heading", { level: 1, name: "Photos et programme" }).waitFor();
            await scrollTo(page, page.getByText("PDF retiré par l'équipe d'Epika"), 120);
            await rest(page);
        },
    },
    {
        name: "e-mail-pdf-retire",
        caption: "L'e-mail dit que le fichier est supprimé et que le reste de l'événement ne change pas. Il propose d'envoyer un nouveau PDF seulement quand c'est encore possible, et mène directement à l'étape des photos et du programme.",
        alt: {
            desktop: "L'e-mail « Le PDF du programme de votre événement « Bal du village » a été retiré » : le motif « Atteinte aux droits d'autrui », les faits, « Le fichier est supprimé d'Epika ; le reste de l'événement ne change pas. Vous pouvez envoyer un nouveau PDF, sans ce qui a posé problème. », qu'une personne de l'équipe a décidé, l'adresse pour contester et le bouton « Voir mon événement ».",
            mobile: "Le début de l'e-mail « Le PDF du programme de votre événement « Bal du village » a été retiré » sur téléphone : Bonjour Camille, le motif « Atteinte aux droits d'autrui », les faits, et le début de ce qui change.",
        },
        async play(page) {
            await page.setContent(await readFile(new URL("./288-mails/pdf-retire.html", import.meta.url), "utf8"));
        },
    },
];
