/**
 * The handling of reports (#89, with #44 and #289), told as one story: a visitor reports « Bal du village » and is told
 * an answer will come; its manager cannot report it; Ada, an administrator, reads the queue, opens the reports of the
 * bal, retains them and suspends it; she closes another one without suspending; a report arrives while she reads;
 * Grace decides meanwhile and Ada is told. Then the e-mails: the acknowledgement, the two answers (and the one sent late
 * once the suspension is lifted, #289), and the organizer's suspension e-mail. Against Epika's production with the
 * account and the administration routes replaced by page.route, as in the scenes of #88 and Epika's
 * e2e/admin-reports.spec.ts. The e-mails are Epika's own templates (templates/emails), rendered by Symfony with the
 * fictitious data of 89-mails/. Fictitious people (Ada Lovelace, Grace Hopper, Camille Martin, Jane Doe), organizations
 * and events; the « photos » are the drawings of the scene of #84, never real pictures.
 */
import { readFile } from "node:fs/promises";
import { PICTURES } from "./84.mjs";

const ada = { id: 9, email: "ada.lovelace@example.com", firstName: "Ada", lastName: "Lovelace", phone: null, city: null, roles: ["ROLE_USER", "ROLE_ADMIN"], emailVerified: true, organization: null };
const camille = { id: 1, email: "camille.martin@example.com", firstName: "Camille", lastName: "Martin", phone: null, city: null, roles: ["ROLE_USER"], emailVerified: true, organization: { name: "Atelier de la Terre", slug: "atelier-de-la-terre", status: "approved" } };

const MEDIA = "https://media.epika.test/events";
const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

const SUBJECTS = {
    wrong_info: "Informations erronées (date, lieu, prix)",
    cancelled: "Événement annulé ou reporté",
    inappropriate: "Contenu inapproprié",
    scam: "Arnaque ou spam",
    other: "Autre",
};
const REJECTIONS = { resolved: "Corrigé depuis, ou traité autrement", within_rules: "Rien de contraire à nos règles", not_enough_information: "Informations insuffisantes", other: "Autre" };

/** What Ada types: the same words as in the organizer's e-mail of 89-mails/. */
const FACTS = "Plusieurs personnes signalent que le bal a été annulé par la mairie.\nL'événement reste annoncé pour le 20 décembre.";
const NOTE = "L'organisatrice a corrigé l'heure le 10 décembre.";

const report = (id, day, subject, message, sender = "account") => ({ id, subject, message, sender, reportedAt: `2026-12-${String(day).padStart(2, "0")}T09:15:00+01:00`, decision: null });

function startingEvents() {
    return [
        {
            id: 21,
            title: "Bal du village",
            status: "published",
            organization: "Comité des fêtes du village",
            imageUrl: `${MEDIA}/lampions.svg`,
            reports: [
                report(5, 2, "cancelled", "La mairie a annulé le bal : l'affiche est sur la porte de la salle des fêtes."),
                report(7, 3, "cancelled", "Le bal n'aura pas lieu, la salle est fermée pour travaux jusqu'en janvier.", "visitor"),
                report(9, 4, "wrong_info", "L'adresse indiquée mène à un champ.\nLa salle des fêtes est de l'autre côté du village."),
            ],
        },
        {
            id: 24,
            title: "Stage de yoga offert",
            status: "published",
            organization: "Bien-être pour tous",
            imageUrl: null,
            reports: [
                report(11, 8, "scam", "Annoncé gratuit, mais on demande un virement pour « réserver sa place »."),
                report(12, 9, "scam", "Le lien de réservation mène à un site qui demande ma carte bancaire."),
            ],
        },
        {
            id: 23,
            title: "Brocante de Noël",
            status: "suspended",
            organization: "Brocante de la Rade",
            imageUrl: null,
            reports: [report(8, 5, "inappropriate", "L'affiche reprend des propos insultants envers les exposants.")],
        },
        {
            id: 26,
            title: "Loto de l'école",
            status: "published",
            organization: "Association des parents d'élèves",
            imageUrl: `${MEDIA}/orchestre.svg`,
            reports: [report(14, 9, "wrong_info", "Le loto commence à 14 h, pas à 15 h comme indiqué.", "visitor")],
        },
    ];
}

const lineOf = (held) => ({ ...held, subjectLabel: SUBJECTS[held.subject] });
const pendingOf = (event) => event.reports.filter((held) => held.decision === null);

const detailOf = (event) => ({
    id: event.id,
    title: event.title,
    slug: `evenement-${event.id}`,
    publicationStatus: event.status,
    imported: false,
    hasManagerToTell: true,
    organizationId: 7,
    organizationName: event.organization,
    imageUrl: event.imageUrl,
    pendingTotal: pendingOf(event).length,
    pending: pendingOf(event).map(lineOf),
    processed: event.reports.filter((held) => held.decision !== null).map(lineOf),
});

/** The queue as the API sorts it: the most accounts first, then the oldest report. Visitors never move a line up. */
function queueOf(events) {
    const items = events
        .filter((event) => pendingOf(event).length > 0)
        .map((event) => {
            const pending = pendingOf(event);
            const counts = new Map();
            pending.forEach((held) => counts.set(held.subject, (counts.get(held.subject) ?? 0) + 1));

            return {
                eventId: event.id,
                title: event.title,
                publicationStatus: event.status,
                imported: false,
                organizationName: event.organization,
                imageUrl: event.imageUrl,
                accounts: pending.filter((held) => held.sender === "account").length,
                visitors: pending.filter((held) => held.sender === "visitor").length,
                subjects: [...counts].sort((a, b) => b[1] - a[1]).map(([subject, reports]) => ({ subject, label: SUBJECTS[subject], reports })),
                oldestReportedAt: pending[0].reportedAt,
            };
        })
        .sort((a, b) => b.accounts - a.accounts || a.oldestReportedAt.localeCompare(b.oldestReportedAt));

    return { items, totalItems: items.length, page: 1, itemsPerPage: 20 };
}

/** Ada and the routes of the reports, held in memory and decided on as the real API would (docs/reports.md of Epika). */
async function logInAsAda(page) {
    const state = { events: startingEvents() };
    const find = (path) => state.events.find((event) => event.id === Number(path.split("/")[4]));

    await page.route(`${MEDIA}/**`, (route) => route.fulfill({ contentType: "image/svg+xml", body: PICTURES[new URL(route.request().url()).pathname.split("/").pop()] }));
    await page.route("**/api/me", (route) => route.fulfill(json(ada)));
    await page.route(/\/api\/admin\/reports\?/, (route) => route.fulfill(json(queueOf(state.events))));
    await page.route(/\/api\/admin\/events\/\d+\/reports$/, (route) => route.fulfill(json(detailOf(find(new URL(route.request().url()).pathname)))));
    await page.route(/\/api\/admin\/events\/\d+\/reports\/(retention|rejection)$/, (route) => {
        const path = new URL(route.request().url()).pathname;
        const body = route.request().postDataJSON();
        const event = find(path);
        const decided = event.reports.filter((held) => body.reportIds.includes(held.id));
        if (decided.some((held) => held.decision !== null)) {
            return route.fulfill({ status: 409, contentType: "application/problem+json", body: JSON.stringify({ status: 409, detail: "Un de ces signalements n'est plus en attente. Actualisez la page." }) });
        }
        const retained = path.endsWith("/retention");
        for (const held of decided) {
            held.decision = {
                status: retained ? "retained" : "rejected",
                processedAt: "2026-12-10T10:00:00+01:00",
                moderator: "Ada Lovelace",
                rejectionGround: retained ? null : REJECTIONS[body.ground],
                rejectionNote: retained ? null : body.reason,
            };
        }
        if (retained) {
            event.status = "suspended";
        }

        return route.fulfill(json(detailOf(event)));
    });

    return state;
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

async function openReports(page, id) {
    await page.goto(`/admin/signalements/${id}`);
    await page.getByRole("region", { name: "Signalements en attente" }).waitFor();
}

/** The window « Retenir et suspendre » of the bal, filled in as Ada does. */
async function fillRetention(page) {
    await page.getByRole("button", { name: "Retenir et suspendre" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("radio", { name: "Information trompeuse ou frauduleuse" }).check();
    await dialog.getByRole("textbox", { name: /Faits/ }).fill(FACTS);

    return dialog;
}

/** The event page of Epika's fake API, the report window open: the send button waits for the session. */
async function openReportWindow(page) {
    await page.goto("/evenements/atelier-poterie");
    await page.getByRole("button", { name: "Signaler un problème sur cet événement" }).click();
    const dialog = page.getByRole("dialog", { name: "Signaler un problème" });
    await page.waitForFunction(() => !document.querySelector("dialog[open] button[type=submit]")?.disabled);

    return dialog;
}

async function showMail(page, name) {
    await page.setContent(await readFile(new URL(`./89-mails/${name}.html`, import.meta.url), "utf8"));
}

export const scenes = [
    {
        name: "signalement-envoye",
        caption: "Côté visiteur, la fenêtre de signalement ne change presque pas (#76). Sa confirmation promet désormais une réponse par e-mail : une personne regardera, et dira ce qu'elle a décidé.",
        alt: "La fenêtre « Signaler un problème » après l'envoi : « Merci, votre signalement a été envoyé. L'équipe d'Epika va le vérifier. Vous recevrez une réponse par e-mail. »",
        async play(page) {
            const dialog = await openReportWindow(page);
            await dialog.getByRole("radio", { name: SUBJECTS.wrong_info }).check();
            await dialog.getByLabel("Décrivez le problème").fill("L'atelier a lieu à 14 h, et non à 10 h comme indiqué.");
            await dialog.getByLabel("Adresse e-mail").fill("jane.doe@example.com");
            await dialog.getByRole("button", { name: "Envoyer le signalement" }).click();
            await dialog.getByText("Vous recevrez une réponse par e-mail.").waitFor();
            await rest(page);
        },
    },
    {
        name: "vous-gerez-cet-evenement",
        caption: "La personne qui gère l'événement ne peut pas le signaler : elle peut le corriger elle-même. Avant, elle pouvait signaler son propre brouillon, puis ne plus pouvoir le supprimer.",
        alt: "La fenêtre « Signaler un problème », ouverte par la personne qui gère l'événement, avec le message « Vous gérez cet événement : corrigez-le depuis « Mes événements ». »",
        async play(page) {
            await page.route("**/api/me", (route) => route.fulfill(json(camille)));
            await page.route("**/api/events/atelier-poterie/reports", (route) =>
                route.fulfill({ status: 403, contentType: "application/problem+json", body: JSON.stringify({ status: 403, detail: "Vous gérez cet événement : corrigez-le depuis « Mes événements »." }) }),
            );
            const dialog = await openReportWindow(page);
            await dialog.getByRole("radio", { name: SUBJECTS.wrong_info }).check();
            await dialog.getByLabel("Décrivez le problème").fill("L'heure du début a changé depuis la publication.");
            await dialog.getByRole("button", { name: "Envoyer le signalement" }).click();
            await dialog.getByText(/Vous gérez cet événement/).waitFor();
            await dialog.getByText(/Vous gérez cet événement/).evaluate((element) => element.scrollIntoView({ block: "center" }));
            await rest(page);
        },
    },
    {
        name: "la-file",
        caption: "« Signalements » : un événement par ligne, celui que le plus de comptes ont signalé en premier. Les visiteurs sans compte sont comptés à part et ne font jamais monter une ligne : leur adresse n'est pas vérifiée. « Arnaque ou spam » et « Contenu inapproprié » ressortent en rouge.",
        alt: {
            desktop: "La page « Signalements » de l'administration : « 4 événements signalés. », « Triés par nombre de comptes distincts, puis par ancienneté. », puis un tableau : Bal du village (2 comptes, 1 visiteur, « Événement annulé ou reporté » et « Informations erronées »), Stage de yoga offert (2 comptes, « Arnaque ou spam » en rouge), Brocante de Noël, suspendu (1 compte, « Contenu inapproprié » en rouge), Loto de l'école (1 visiteur), chacun avec son lien « Voir ».",
            mobile: "La page « Signalements » sur téléphone : « 4 événements signalés. », l'ordre expliqué, puis la carte « Bal du village » : Publié, 2 comptes et 1 visiteur, ses deux sujets, le plus ancien le 2 décembre 2026, et le bouton « Voir les signalements ».",
        },
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/signalements");
            await page.getByRole("status").filter({ hasText: "4 événements signalés." }).waitFor();
            await rest(page);
        },
    },
    {
        name: "les-signalements-d-un-evenement",
        caption: "Les signalements d'un événement, du plus ancien au plus récent : le sujet, le message tel qu'il a été écrit (jamais du HTML, jamais un lien), et seulement « compte » ou « visiteur sans compte ». Ni nom, ni adresse : décider n'en demande aucun.",
        alt: {
            desktop: "La page « Bal du village » : à gauche, le résumé avec l'image, l'état Publié, la structure et les liens ; à droite, « Signalements en attente » avec trois messages (deux comptes, un visiteur sans compte), puis les boutons « Retenir et suspendre » et « Classer sans suspendre ».",
            mobile: "La page « Bal du village » sur téléphone : le résumé, puis le début des signalements en attente.",
        },
        async play(page) {
            await logInAsAda(page);
            await openReports(page, 21);
            await rest(page);
        },
    },
    {
        name: "retenir-et-suspendre",
        caption: "« Retenir et suspendre » reprend la fenêtre de la modération (#88) : un motif, les faits qui seront envoyés à la structure. La fenêtre dit qui recevra un e-mail, et le bouton qui ne décide rien s'appelle « Fermer sans décider ».",
        alt: "La fenêtre pour retenir les trois signalements, défilée jusqu'aux champs : « Tous les champs sont obligatoires. », le motif « Information trompeuse ou frauduleuse » coché parmi six, les faits sur deux lignes, « Plusieurs personnes signalent que le bal a été annulé par la mairie. L'événement reste annoncé pour le 20 décembre. », puis les boutons « Fermer sans décider » et « Retenir et suspendre ».",
        async play(page) {
            await logInAsAda(page);
            await openReports(page, 21);
            const dialog = await fillRetention(page);
            await dialog.getByRole("textbox", { name: /Faits/ }).evaluate((element) => element.scrollIntoView({ block: "center" }));
            await rest(page);
        },
    },
    {
        name: "retenu",
        caption: "Décidé : l'événement est suspendu par le même code que la modération, les trois signalements passent dans « Derniers signalements traités », avec qui a décidé et quand. Chaque personne qui a signalé reçoit sa réponse.",
        alt: {
            desktop: "La page « Bal du village » après la décision : « 3 signalements retenus : « Bal du village » est suspendu. », l'état Suspendu, « Aucun signalement en attente pour cet événement. », puis les trois signalements traités, « Retenu le 10 décembre 2026 par Ada Lovelace ».",
            mobile: "La page « Bal du village » après la décision sur téléphone : le message « 3 signalements retenus : « Bal du village » est suspendu. » et le résumé, état Suspendu.",
        },
        async play(page) {
            await logInAsAda(page);
            await openReports(page, 21);
            const dialog = await fillRetention(page);
            await dialog.getByRole("button", { name: "Retenir et suspendre" }).click();
            await page.getByRole("status").filter({ hasText: "3 signalements retenus" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "classer-sans-suspendre",
        caption: "« Classer sans suspendre » demande une raison, qui est dite à la personne qui a signalé, et une note pour l'équipe seulement, qui ne sort jamais de l'administration.",
        alt: "La fenêtre « Classer ce signalement sans suspendre ? » pour « Loto de l'école » : la raison « Corrigé depuis, ou traité autrement » cochée, et la note interne « L'organisatrice a corrigé l'heure le 10 décembre. »",
        async play(page) {
            await logInAsAda(page);
            await openReports(page, 26);
            await page.getByRole("button", { name: "Classer sans suspendre" }).click();
            const dialog = page.getByRole("dialog");
            await dialog.getByRole("radio", { name: REJECTIONS.resolved }).check();
            await dialog.getByRole("textbox", { name: /Note interne/ }).fill(NOTE);
            await dialog.getByRole("textbox", { name: /Note interne/ }).evaluate((element) => element.scrollIntoView({ block: "center" }));
            await rest(page);
        },
    },
    {
        name: "nouveaux-signalements",
        caption: "Un signalement arrive pendant la lecture : la liste ne change pas sous les yeux. Un encadré l'annonce, et il faut « Actualiser » pour le lire. Une décision ne répond qu'aux signalements lus.",
        alt: "La page « Bal du village » avec l'encadré « 1 nouveau signalement : actualiser pour le lire » et son bouton « Actualiser », au-dessus des trois signalements déjà affichés.",
        async play(page) {
            const api = await logInAsAda(page);
            await openReports(page, 21);
            api.events[0].reports.push(report(15, 10, "cancelled", "Arrivé pendant la lecture."));
            await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
            const banner = page.getByText("1 nouveau signalement : actualiser pour le lire");
            await scrollTo(page, banner, 120);
            await rest(page);
        },
    },
    {
        name: "decide-entre-temps",
        caption: "Grace, une autre administratrice, a classé l'un des signalements pendant qu'Ada écrivait. La décision d'Ada est refusée en entier, la page se relit et le dit. Ce qu'Ada a tapé lui est rendu si elle rouvre la fenêtre.",
        alt: "La page « Bal du village » avec l'alerte « Un de ces signalements n'est plus en attente. La page vient d'être actualisée. », deux signalements encore en attente, et plus bas le signalement classé par Grace Hopper.",
        async play(page) {
            const api = await logInAsAda(page);
            await openReports(page, 21);
            const dialog = await fillRetention(page);
            api.events[0].reports[0].decision = { status: "rejected", processedAt: "2026-12-10T09:59:00+01:00", moderator: "Grace Hopper", rejectionGround: REJECTIONS.not_enough_information, rejectionNote: "Vu avec le comité." };
            await dialog.getByRole("button", { name: "Retenir et suspendre" }).click();
            const alert = page.getByRole("alert").filter({ hasText: "n'est plus en attente" });
            await scrollTo(page, alert, 120);
            await rest(page);
        },
    },
    {
        name: "e-mail-accuse-de-reception",
        caption: "L'accusé de réception : une personne va regarder, un e-mail dira la décision. Et si l'on n'a rien signalé, on peut l'ignorer : un visiteur peut taper l'adresse de quelqu'un d'autre.",
        alt: "L'e-mail « Nous avons bien reçu votre signalement » : « Nous avons bien reçu votre signalement sur l'événement « Bal du village ». Une personne de l'équipe d'Epika va l'examiner. Vous recevrez un e-mail quand une décision aura été prise. Si vous n'avez rien signalé, ne tenez pas compte de cet e-mail : une autre personne a indiqué votre adresse. »",
        async play(page) {
            await showMail(page, "accuse-de-reception");
        },
    },
    {
        name: "e-mail-retenu",
        caption: "Retenu : l'événement est suspendu. Ni le message envoyé, ni les faits, ni l'organisateur, ni les autres personnes qui ont signalé : rien qu'Epika livrerait à une adresse non vérifiée.",
        alt: "L'e-mail « Votre signalement a été retenu » : « Vous nous avez signalé l'événement « Bal du village ». Après examen par une personne de l'équipe, nous l'avons suspendu : il n'est plus visible sur Epika. Merci d'avoir pris le temps de nous prévenir. »",
        async play(page) {
            await showMail(page, "retenu");
        },
    },
    {
        name: "e-mail-examine",
        caption: "Classé : aucune suspension, et la phrase de la raison. « Informations insuffisantes » invite à signaler de nouveau avec plus de précisions ; l'adresse pour contester est toujours là.",
        alt: "L'e-mail « Votre signalement a été examiné » : « Une personne de l'équipe l'a examiné : votre signalement n'a pas donné lieu à une suspension. Les informations reçues ne suffisent pas pour prendre une décision. Vous pouvez signaler à nouveau l'événement en donnant plus de précisions. », puis l'adresse contact@epika.events pour contester.",
        async play(page) {
            await showMail(page, "examine");
        },
    },
    {
        name: "e-mail-retenu-suspension-levee",
        caption: "Une réponse qui n'est pas partie est renvoyée plus tard (#289). Si la suspension a été levée entre-temps, l'e-mail ne prétend plus que l'événement est invisible : il dit qu'il a été suspendu, puis que la suspension a été levée.",
        alt: "L'e-mail « Votre signalement a été retenu », envoyé plus tard : « Après examen par une personne de l'équipe, nous l'avons suspendu. Depuis, cette suspension a été levée. Merci d'avoir pris le temps de nous prévenir. »",
        async play(page) {
            await showMail(page, "retenu-suspension-levee");
        },
    },
    {
        name: "e-mail-structure",
        caption: "La structure reçoit l'e-mail de suspension de #88, avec une phrase de plus : « Elle fait suite à un signalement. » Jamais qui, ni quoi, ni combien.",
        alt: {
            desktop: "L'e-mail « Votre événement « Bal du village » est suspendu » envoyé à Camille : le motif « Information trompeuse ou frauduleuse », les faits sur deux lignes, ce que la suspension change, « Cette décision a été prise par une personne de l'équipe, après examen de votre événement. Elle fait suite à un signalement. », l'adresse pour contester et le bouton « Voir le détail de la décision ».",
            mobile: "Le début de l'e-mail « Votre événement « Bal du village » est suspendu » sur téléphone : Bonjour Camille, le motif « Information trompeuse ou frauduleuse », les faits, et ce que la suspension change.",
        },
        async play(page) {
            await showMail(page, "suspension-organisateur");
        },
    },
];
