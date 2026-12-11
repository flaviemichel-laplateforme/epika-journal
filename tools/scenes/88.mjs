/**
 * The moderation of events (#88), told as one story: Ada, an administrator, finds « Bal du village » in the queues,
 * suspends it with a ground and the facts, hides one of its images, then reactivates it; a second administrator acting
 * meanwhile gets a clear refusal; Camille, its organizer, reads why in « Mes événements » and on the event, then sees
 * the hidden image; the three e-mails she receives. Against Epika's production with the account and the API routes
 * replaced by page.route, as in the scenes of #242. The e-mails are Epika's own templates (templates/emails), rendered
 * by Symfony with the fictitious data of 88-mails/. Fictitious people (Ada Lovelace, Grace Hopper, Camille Martin),
 * organizations and events; the « photos » are the drawings of the scene of #84, never real pictures.
 */
import { readFile } from "node:fs/promises";
import { BAL, camille, comite, PICTURES } from "./84.mjs";

const ada = { id: 9, email: "ada.lovelace@example.com", firstName: "Ada", lastName: "Lovelace", phone: null, city: null, roles: ["ROLE_USER", "ROLE_ADMIN"], emailVerified: true, organization: null };

const MEDIA = "https://media.epika.test/events";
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

/** What Ada types: the same words as in the e-mails of 88-mails/. */
const FACTS = "L'adresse annoncée ne correspond à aucune salle.\nLa mairie confirme qu'aucun bal n'est prévu à cette date.";
const IMAGE_FACTS = "Une personne reconnaissable au premier plan, qui demande le retrait de l'image.";

const photo = (id, file, caption, credit, position) => ({ id, url: `${MEDIA}/${file}`, caption, credit, primary: position === 0, position, hidden: false, hiddenGround: null, hiddenReason: null });

const BAL_PHOTOS = () => [
    photo(31, "lampions.svg", "La place du village sous les lampions", "Comité des fêtes du village", 0),
    photo(32, "orchestre.svg", "L'orchestre sur la scène", "Comité des fêtes du village", 1),
    photo(33, "piste.svg", "La piste de danse", "Camille Martin", 2),
];

function startingEvents() {
    return [
        { id: 21, title: "Bal du village", organization: comite.name, status: "published", imported: false, firstPublishedAt: "2026-12-01T10:00:00+01:00", photos: BAL_PHOTOS(), history: [] },
        { id: 24, title: "Marché de Noël", organization: "Association des commerçants", status: "published", imported: false, firstPublishedAt: "2026-11-28T09:00:00+01:00", photos: [], history: [] },
        { id: 22, title: "Concert d'automne", organization: "Les Amis de la musique", status: "published", imported: true, firstPublishedAt: "2026-11-20T10:00:00+01:00", photos: [], history: [] },
        {
            id: 23,
            title: "Brocante de Noël",
            organization: "Brocante de la Rade",
            status: "suspended",
            imported: false,
            firstPublishedAt: "2026-11-10T10:00:00+01:00",
            photos: [],
            history: [{ action: "suspend", ground: GROUNDS.not_a_local_event, reason: "Des annonces de vente en ligne, sans lieu ni date.", photoId: null, photoSource: null, performedAt: "2026-12-02T09:00:00+01:00", moderator: "Grace Hopper" }],
        },
    ];
}

function suspensionOf(held) {
    const line = held.status === "suspended" ? held.history.find((each) => each.action === "suspend") : undefined;

    return line === undefined ? null : { ground: line.ground, reason: line.reason, suspendedAt: line.performedAt, contactEmail: "contact@epika.events" };
}

const detailOf = (held) => ({
    id: held.id,
    title: held.title,
    slug: `evenement-${held.id}`,
    publicationStatus: held.status,
    imported: held.imported,
    organizationId: 7,
    organizationName: held.organization,
    photos: held.photos,
    suspension: suspensionOf(held),
    history: held.history,
});

/**
 * Ada and the administration routes, the events held in memory and changed as the real API would. « meanwhile »: Grace,
 * another administrator, suspends that event just before Ada decides (409, with the API's real message).
 */
async function logInAsAda(page, { meanwhile, before = (events) => events } = {}) {
    const state = { events: before(startingEvents()) };
    const find = (id) => state.events.find((held) => held.id === id);
    const log = (held, line, moderator = "Ada Lovelace", performedAt = "2026-12-11T10:00:00+01:00") => {
        held.history = [{ ...line, performedAt, moderator }, ...held.history];
    };

    await page.route("**/api/me", (route) => route.fulfill(json(ada)));
    await page.route(`${MEDIA}/**`, (route) => route.fulfill({ contentType: "image/svg+xml", body: PICTURES[new URL(route.request().url()).pathname.split("/").pop()] }));
    await page.route(/\/api\/admin\/events\?/, (route) => {
        const url = new URL(route.request().url());
        const suspended = url.searchParams.get("queue") === "suspended";
        const words = (url.searchParams.get("q") ?? "").toLowerCase();
        const items = state.events.filter((held) => (held.status === "suspended") === suspended && `${held.title} ${held.organization}`.toLowerCase().includes(words));

        return route.fulfill(
            json({
                items: items.map((held) => ({
                    id: held.id,
                    title: held.title,
                    slug: `evenement-${held.id}`,
                    publicationStatus: held.status,
                    imported: held.imported,
                    organizationName: held.organization,
                    firstPublishedAt: held.firstPublishedAt,
                    suspendedAt: suspensionOf(held)?.suspendedAt ?? null,
                    hiddenPhotos: held.photos.filter((each) => each.hidden).length,
                })),
                totalItems: items.length,
                page: 1,
                itemsPerPage: 20,
            }),
        );
    });
    await page.route(/\/api\/admin\/events\/\d+$/, (route) => {
        const held = find(Number(route.request().url().split("/").at(-1)));

        return route.fulfill(held === undefined ? json({ status: 404 }, 404) : json(detailOf(held)));
    });
    await page.route(/\/api\/admin\/events\/\d+\/(suspension|reactivation|photos\/\d+\/(hiding|showing))$/, (route) => {
        const path = new URL(route.request().url()).pathname.split("/");
        const held = find(Number(path[4]));
        if (meanwhile === held.id && held.status !== "suspended") {
            held.status = "suspended";
            log(held, { action: "suspend", ground: GROUNDS.other, reason: "Signalé trois fois pour un lieu fermé.", photoId: null, photoSource: null }, "Grace Hopper", "2026-12-11T09:58:00+01:00");
        }
        const body = JSON.parse(route.request().postData() ?? "{}");
        const action = path.at(-1);
        if (action === "suspension") {
            if (held.status === "suspended") {
                return route.fulfill({
                    status: 409,
                    contentType: "application/problem+json",
                    body: JSON.stringify({ status: 409, detail: "Cet événement est déjà suspendu : la dernière décision est dans son historique. Actualisez la page." }),
                });
            }
            held.status = "suspended";
            log(held, { action: "suspend", ground: GROUNDS[body.ground], reason: body.reason, photoId: null, photoSource: null });
        } else if (action === "reactivation") {
            held.status = "published";
            log(held, { action: "reactivate", ground: null, reason: null, photoId: null, photoSource: null });
        } else {
            const target = held.photos.find((each) => each.id === Number(path[6]));
            const hide = action === "hiding";
            Object.assign(target, { hidden: hide, hiddenGround: hide ? GROUNDS[body.ground] : null, hiddenReason: hide ? body.reason : null });
            log(held, { action: hide ? "hide_photo" : "show_photo", ground: target.hiddenGround, reason: target.hiddenReason, photoId: target.id, photoSource: `events/${target.id}.webp` });
        }

        return route.fulfill(json(detailOf(held)));
    });
}

/** « Bal du village » suspended by Ada on the morning of 11 December, as the organizer reads it. */
const SUSPENDED_BAL = (events) =>
    events.map((held) =>
        held.id === 21 ? { ...held, status: "suspended", history: [{ action: "suspend", ground: GROUNDS.misleading, reason: FACTS, photoId: null, photoSource: null, performedAt: "2026-12-11T10:00:00+01:00", moderator: "Ada Lovelace" }] } : held,
    );

/** Camille's lines in « Mes événements ». */
const myLine = (id, title, status, changes = {}) => ({
    id,
    title,
    slug: `evenement-${id}`,
    status,
    nextOccurrenceStart: "2026-12-12T20:00:00+01:00",
    lastOccurrenceEnd: "2026-12-13T01:00:00+01:00",
    occurrenceCount: 1,
    firstPublishedAt: status === "draft" ? null : "2026-12-01T10:00:00+01:00",
    viewCount: 0,
    ...changes,
});

/** « Bal du village » as Camille's form reads it: suspended, or published again with its third image hidden. */
function myBal(suspended) {
    const photos = BAL_PHOTOS().map((each) => (each.id === 33 && !suspended ? { ...each, hidden: true, hiddenGround: GROUNDS.third_party_rights, hiddenReason: IMAGE_FACTS } : each));

    return {
        ...BAL,
        status: suspended ? "suspended" : "published",
        publicUrl: suspended ? null : "/evenements/bal-du-village-la-farlede",
        firstPublishedAt: "2026-12-01T10:00:00+01:00",
        canPublish: false,
        allowedActions: suspended ? [] : ["edit", "unpublish", "cancel"],
        photos,
        programPdfUrl: null,
        programSteps: [],
        viewCount: 312,
        suspension: suspended ? { ground: GROUNDS.misleading, reason: FACTS, suspendedAt: "2026-12-11T10:00:00+01:00", contactEmail: "contact@epika.events" } : null,
    };
}

async function logInAsCamille(page, { suspended }) {
    await page.route(`${MEDIA}/**`, (route) => route.fulfill({ contentType: "image/svg+xml", body: PICTURES[new URL(route.request().url()).pathname.split("/").pop()] }));
    await page.route("https://data.geopf.fr/**", (route) => route.fulfill({ contentType: "image/png", body: EMPTY_TILE }));
    await page.route("**/api/me", (route) => route.fulfill(json({ ...camille, organization: { name: comite.name, slug: comite.slug, status: comite.status } })));
    await page.route("**/api/me/organization", (route) => route.fulfill(json(comite)));
    await page.route(/\/api\/me\/organization\/events\?/, (route) => {
        const items = [
            myLine(42, "Bal du village", suspended ? "suspended" : "published", { occurrenceCount: 1, viewCount: 312 }),
            myLine(43, "Marché de Noël", "published", { nextOccurrenceStart: "2026-12-19T09:00:00+01:00", lastOccurrenceEnd: "2026-12-21T19:00:00+01:00", occurrenceCount: 3, viewCount: 88 }),
            myLine(44, "Vide-grenier de printemps", "draft", { nextOccurrenceStart: "2027-04-11T07:00:00+02:00", lastOccurrenceEnd: "2027-04-11T18:00:00+02:00" }),
        ];

        return route.fulfill(json({ items, totalItems: items.length, page: 1, itemsPerPage: 20 }));
    });
    await page.route("**/api/me/organization/events/42", (route) => route.fulfill(json(myBal(suspended))));
}

/** No caret, no hover, no focus ring left by the script in the shot. */
async function rest(page) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
}

/** Brings an element to the top of the screen. */
async function scrollTo(page, locator) {
    await locator.waitFor();
    await locator.evaluate((element) => element.scrollIntoView({ block: "start" }));
    await page.evaluate(() => window.scrollBy(0, -16));
}

async function openDetail(page, id = 21) {
    await page.goto(`/admin/evenements/${id}`);
    await page.getByRole("heading", { level: 1 }).waitFor();
}

async function showMail(page, name) {
    await page.setContent(await readFile(new URL(`./88-mails/${name}.html`, import.meta.url), "utf8"));
}

export const scenes = [
    {
        name: "la-file-en-ligne",
        caption: "La page « Événements » de l'administration : deux files, « En ligne » et « Suspendus ». « En ligne » montre tout ce que le public peut voir, le dernier mis en ligne en premier : la structure, l'état, l'origine (créé sur Epika ou importé d'OpenAgenda).",
        alt: {
            desktop: "La page « Événements », avec « Événements » surligné dans la barre « Administration » à gauche : les onglets « En ligne », sélectionné, et « Suspendus », le champ « Titre, description ou structure » et le bouton « Rechercher », puis « 3 événements en ligne. » et les cartes « Bal du village » (Comité des fêtes du village, Publié, Créé sur Epika, mis en ligne le 1 décembre 2026) et « Marché de Noël », chacune avec le bouton « Voir et modérer ».",
            mobile: "La page « Événements » : les onglets « En ligne », sélectionné, et « Suspendus », le champ « Titre, description ou structure » et le bouton « Rechercher », puis « 3 événements en ligne. » et la carte « Bal du village » (Comité des fêtes du village, Publié, Créé sur Epika, mis en ligne le 1 décembre 2026) avec le bouton « Voir et modérer ».",
        },
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/evenements");
            await page.getByRole("heading", { level: 2, name: "Concert d'automne" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "la-recherche",
        caption: "La recherche porte sur le titre, la description courte et le nom de la structure, sans tenir compte des accents. Elle reste dans l'adresse de la page, et l'onglet « Suspendus » la garde.",
        alt: "La page « Événements » après une recherche sur « bal » : « 1 événement en ligne pour « bal ». », la carte « Bal du village », et le lien « Effacer la recherche ».",
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/evenements?q=bal");
            await page.getByRole("heading", { level: 2, name: "Bal du village" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "le-detail",
        caption: "Le détail d'un événement avant de décider : son état, sa structure (un lien vers sa fiche, pour la suspendre si besoin), son origine, et le lien vers sa page publique. Le bouton « Suspendre » est en rouge : il retire quelque chose.",
        alt: "La page « Bal du village », avec le lien « Retour aux événements en ligne », le bouton rouge « Suspendre », puis l'encadré « Résumé » : État Publié, Structure Comité des fêtes du village (un lien), Origine Créé sur Epika, et le lien « Voir la page publique ». En dessous commence la section « Images ».",
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/evenements?q=bal");
            await page.getByRole("link", { name: "Voir et modérer : Bal du village" }).click();
            await page.getByRole("heading", { level: 1, name: "Bal du village" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "suspendre-motif-et-faits",
        caption: "« Suspendre » dit ce qui va se passer et qui sera prévenu. Il demande un motif dans une liste de six, et les faits constatés : sans eux, rien n'est suspendu, et le message dit quoi compléter.",
        alt: {
            desktop: "Le milieu de la fenêtre « Suspendre cet événement ? », envoyée sans rien remplir : le groupe « Motif » avec ses six choix (Contenu illicite, Information trompeuse ou frauduleuse, Contenu inapproprié, Ce n'est pas un événement local, Atteinte aux droits d'autrui, Autre) et le message « Choisissez un motif. », puis le champ « Faits », vide et encadré en rouge, avec le message « Décrivez les faits : ils expliquent la décision à la structure. »",
            mobile: "La fenêtre « Suspendre cet événement ? », envoyée sans rien remplir : « « Bal du village » n'est plus visible du public (sa page, la recherche, l'accueil, les favoris) et sa structure ne peut plus le modifier, jusqu'à une nouvelle décision. Le motif et les faits sont envoyés par e-mail à la personne qui gère la structure, avec l'adresse pour contester. » Puis le groupe « Motif » avec ses six choix et le message « Choisissez un motif. »",
        },
        async play(page) {
            await logInAsAda(page);
            await openDetail(page);
            await page.getByRole("button", { name: "Suspendre", exact: true }).click();
            const dialog = page.getByRole("dialog", { name: "Suspendre cet événement ?" });
            await dialog.getByRole("button", { name: "Suspendre l'événement" }).click();
            await dialog.getByText("Choisissez un motif.").waitFor();
            await page.mouse.move(0, 0);
        },
    },
    {
        name: "suspendu",
        caption: "Une fois suspendu, la ligne en haut dit ce qui s'est passé, et l'encadré « Suspension en cours » montre ce que la structure lira : le motif, les faits avec leurs retours à la ligne, la date et l'adresse pour contester. Le bouton devient « Réactiver ».",
        alt: "La page « Bal du village », statut Suspendu : « « Bal du village » est suspendu : il n'est plus visible du public. La personne qui gère la structure est prévenue par e-mail. », le bouton « Réactiver », puis l'encadré « Suspension en cours » : Motif Information trompeuse ou frauduleuse, les faits sur deux lignes, Suspendu le 11 décembre 2026 à 10:00, Pour contester contact@epika.events.",
        async play(page) {
            await logInAsAda(page);
            await openDetail(page);
            await page.getByRole("button", { name: "Suspendre", exact: true }).click();
            const dialog = page.getByRole("dialog", { name: "Suspendre cet événement ?" });
            await dialog.getByRole("radio", { name: GROUNDS.misleading }).check();
            await dialog.getByRole("textbox", { name: /Faits/ }).fill(FACTS);
            await dialog.getByRole("button", { name: "Suspendre l'événement" }).click();
            await page.getByRole("region", { name: "Suspension en cours" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "masquer-une-image",
        caption: "Une seule image peut être masquée, sans suspendre tout l'événement : avec un motif et les faits, comme une suspension. Si c'était l'image principale, la suivante prend sa place.",
        alt: {
            desktop: "La fenêtre « Masquer cette image ? » : « L'image 3 de « Bal du village » n'est plus affichée au public. Si c'était l'image principale, la suivante prend sa place. Le motif et les faits sont envoyés par e-mail à la personne qui gère la structure, avec l'adresse pour contester. » Le motif « Atteinte aux droits d'autrui » coché, et le champ « Faits » rempli : « Une personne reconnaissable au premier plan, qui demande le retrait de l'image. »",
            mobile: "Le bas de la fenêtre « Masquer cette image ? » : le motif « Atteinte aux droits d'autrui » coché, le champ « Faits » rempli (« Une personne reconnaissable au premier plan, qui demande le retrait de l'image. »), et les boutons « Masquer l'image » et « Ne rien changer ».",
        },
        async play(page) {
            await logInAsAda(page, { before: SUSPENDED_BAL });
            await openDetail(page);
            await page.getByRole("button", { name: "Masquer l'image 3" }).click();
            const dialog = page.getByRole("dialog", { name: "Masquer cette image ?" });
            await dialog.getByRole("radio", { name: GROUNDS.third_party_rights }).check();
            await dialog.getByRole("textbox", { name: /Faits/ }).fill(IMAGE_FACTS);
            await rest(page);
        },
    },
    {
        name: "image-masquee-et-historique",
        caption: "L'administratrice voit toujours l'image masquée, marquée, avec son motif et ses faits. En dessous, l'historique garde chaque décision, la plus récente en premier : qui, quand, pourquoi, et sur quelle image.",
        alt: "La section « Images » : l'image 3, marquée « Masquée par la modération », avec son crédit (Camille Martin), le motif Atteinte aux droits d'autrui, les faits et le bouton « Réafficher l'image ». Puis la section « Historique de la modération » : « Image masquée (image 3) le 11 décembre 2026 à 10:00, par Ada Lovelace », avec son motif et ses faits, et en dessous « Suspendu le 11 décembre 2026 à 10:00, par Ada Lovelace ».",
        async play(page) {
            await logInAsAda(page, { before: SUSPENDED_BAL });
            await openDetail(page);
            await page.getByRole("button", { name: "Masquer l'image 3" }).click();
            const dialog = page.getByRole("dialog", { name: "Masquer cette image ?" });
            await dialog.getByRole("radio", { name: GROUNDS.third_party_rights }).check();
            await dialog.getByRole("textbox", { name: /Faits/ }).fill(IMAGE_FACTS);
            await dialog.getByRole("button", { name: "Masquer l'image" }).click();
            await page.getByText("Masquée par la modération").waitFor();
            await scrollTo(page, page.getByText("Masquée par la modération"));
            await rest(page);
        },
    },
    {
        name: "la-file-suspendus",
        caption: "« Suspendus » est le chemin vers les événements à réactiver, le dernier suspendu en premier, chacun avec sa date de suspension.",
        alt: "La page « Événements », onglet « Suspendus » sélectionné : « 2 événements suspendus. » Les cartes « Bal du village », suspendu le 11 décembre 2026, et « Brocante de Noël », suspendu le 2 décembre 2026.",
        async play(page) {
            await logInAsAda(page, { before: SUSPENDED_BAL });
            await page.goto("/admin/evenements?file=suspendus");
            await page.getByRole("heading", { level: 2, name: "Brocante de Noël" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "reactiver",
        caption: "« Réactiver » rend à l'événement l'état qu'il avait avant : publié, ou annulé s'il l'était. Rien à remplir : le focus du clavier arrive sur « Ne rien changer ».",
        alt: "La fenêtre « Réactiver cet événement ? » : « « Bal du village » retrouve son état d'avant la suspension (publié, annulé ou masqué par sa source), et sa structure peut de nouveau le modifier. La personne qui gère la structure est prévenue par e-mail. », avec les boutons « Réactiver l'événement » et « Ne rien changer ».",
        async play(page) {
            await logInAsAda(page, { before: SUSPENDED_BAL });
            await openDetail(page);
            await page.getByRole("button", { name: "Réactiver", exact: true }).click();
            await page.getByRole("dialog").getByRole("button", { name: "Ne rien changer" }).waitFor();
            await page.mouse.move(0, 0);
        },
    },
    {
        name: "deux-administratrices",
        caption: "Deux administratrices sur le même événement : la seconde arrive après la décision de la première. Rien n'est suspendu deux fois ; la fenêtre dit pourquoi, et la page derrière montre déjà la décision prise.",
        alt: {
            desktop: "La fenêtre « Suspendre cet événement ? » sur « Marché de Noël » : le motif « Information trompeuse ou frauduleuse » coché, les faits « Les horaires annoncés sont faux. », et le message d'erreur « Cet événement est déjà suspendu : la dernière décision est dans son historique. Actualisez la page. » Derrière la fenêtre, la page montre déjà le bouton « Réactiver » et l'encadré « Suspension en cours ».",
            mobile: "La fenêtre « Suspendre cet événement ? » : le motif « Information trompeuse ou frauduleuse » coché, les faits « Les horaires annoncés sont faux. », le message d'erreur « Cet événement est déjà suspendu : la dernière décision est dans son historique. Actualisez la page. », et le bouton « Suspendre l'événement ».",
        },
        async play(page) {
            await logInAsAda(page, { meanwhile: 24 });
            await openDetail(page, 24);
            await page.getByRole("button", { name: "Suspendre", exact: true }).click();
            const dialog = page.getByRole("dialog", { name: "Suspendre cet événement ?" });
            await dialog.getByRole("radio", { name: GROUNDS.misleading }).check();
            await dialog.getByRole("textbox", { name: /Faits/ }).fill("Les horaires annoncés sont faux.");
            await dialog.getByRole("button", { name: "Suspendre l'événement" }).click();
            await dialog.getByText(/déjà suspendu/).waitFor();
            await rest(page);
        },
    },
    {
        name: "mes-evenements-voir-pourquoi",
        caption: "Côté organisatrice, « Mes événements » dit qu'un événement est suspendu, qu'il n'est plus visible et ne peut plus être modifié, et propose « Voir pourquoi ».",
        alt: {
            desktop: "La page « Mes événements » de Camille : « 3 événements. », puis la carte « Bal du village », marquée Suspendu, avec sa prochaine date, 312 vues, la phrase « Suspendu par l'équipe d'Epika : il n'est plus visible et ne peut pas être modifié. » et le bouton « Voir pourquoi » ; puis la carte « Marché de Noël », Publié, avec les boutons Modifier, Voir la page publique, Repasser en brouillon et Annuler.",
            mobile: "La carte « Bal du village » dans « Mes événements », marquée Suspendu, avec sa prochaine date, 312 vues, la phrase « Suspendu par l'équipe d'Epika : il n'est plus visible et ne peut pas être modifié. » et le bouton « Voir pourquoi ».",
        },
        async play(page, context, format) {
            await logInAsCamille(page, { suspended: true });
            await page.goto("/mon-espace/structure/evenements");
            await page.getByRole("link", { name: /Voir pourquoi/ }).waitFor();
            // On a phone, the card of the suspended event is below the filters.
            if (format === "mobile") {
                await scrollTo(page, page.getByRole("heading", { level: 2, name: "Bal du village" }));
            }
            await rest(page);
        },
    },
    {
        name: "evenement-suspendu",
        caption: "L'événement s'ouvre sur « Événement suspendu » à la place du formulaire : depuis quand, le motif, les faits tels qu'ils ont été écrits, et un lien qui prépare un e-mail pour contester, avec le titre en objet.",
        alt: "La page de « Bal du village », marquée Suspendu, avec l'encadré « Événement suspendu » : « L'équipe d'Epika a suspendu cet événement le 11 décembre 2026 à 10:00 : il n'est plus visible du public et ne peut pas être modifié, jusqu'à une nouvelle décision. » Le motif Information trompeuse ou frauduleuse, les faits sur deux lignes, « Vous pouvez contester cette décision en écrivant à contact@epika.events. », et le lien « Retour à mes événements ».",
        async play(page) {
            await logInAsCamille(page, { suspended: true });
            await page.goto("/mon-espace/structure/evenements/42");
            await page.getByRole("heading", { level: 1, name: "Événement suspendu" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "image-masquee-organisatrice",
        caption: "Après la réactivation, l'événement est de nouveau visible, sans l'image masquée. L'organisatrice la voit toujours dans « Photos et programme », marquée, avec le motif et les faits : elle peut la supprimer, pas la choisir comme image principale.",
        alt: "L'étape « Photos et programme » : la photo « La piste de danse », crédit Camille Martin, marquée « Masquée par l'équipe d'Epika », avec « Elle n'est plus affichée au public. Vous pouvez la supprimer. », le motif Atteinte aux droits d'autrui et les faits, et les boutons Monter, Descendre (inactif, c'est la dernière), Modifier et Supprimer, sans « Choisir comme image principale ».",
        async play(page) {
            await logInAsCamille(page, { suspended: false });
            await page.goto("/mon-espace/structure/evenements/42?etape=photos");
            await page.getByRole("heading", { level: 1, name: "Photos et programme" }).waitFor();
            await scrollTo(page, page.getByText("Masquée par l'équipe d'Epika"));
            await rest(page);
        },
    },
    {
        name: "e-mail-suspension",
        caption: "L'e-mail de suspension, écrit phrase par phrase : le titre dans l'objet, le motif, les faits, ce que la suspension change, qu'une personne de l'équipe a décidé, comment contester, et un bouton vers le détail de la décision.",
        alt: "L'e-mail « Votre événement « Bal du village » est suspendu » : Bonjour Camille, l'équipe d'Epika a suspendu votre événement, le motif, les faits sur deux lignes, ce que la suspension change, « Cette décision a été prise par une personne de l'équipe, après examen de votre événement. », l'adresse pour contester, et le bouton « Voir le détail de la décision ».",
        async play(page) {
            await showMail(page, "suspension");
        },
    },
    {
        name: "e-mail-image-masquee",
        caption: "L'e-mail d'une image masquée la nomme par sa légende et son crédit, dit que le reste de l'événement reste visible, et mène directement à l'étape des photos.",
        alt: "L'e-mail « Une image de votre événement « Bal du village » est masquée » : l'image nommée « (légende : La piste de danse ; crédit : Camille Martin) », le motif, les faits, ce qui change, l'adresse pour contester, et le bouton « Voir l'image ».",
        async play(page) {
            await showMail(page, "image-masquee");
        },
    },
    {
        name: "e-mail-reactivation",
        caption: "L'e-mail de réactivation dit l'état retrouvé. Il ne promet de pouvoir modifier l'événement que s'il est publié : un événement annulé ne se modifie plus.",
        alt: "L'e-mail « Votre événement « Bal du village » est de nouveau visible » : « Bonne nouvelle : l'équipe d'Epika a levé la suspension de votre événement « Bal du village ». Il est de nouveau visible sur Epika, et vous pouvez de nouveau le modifier. », et le bouton « Voir mon événement ».",
        async play(page) {
            await showMail(page, "reactivation");
        },
    },
];
