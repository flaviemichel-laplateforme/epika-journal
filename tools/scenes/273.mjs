/**
 * The interface of the account spaces (#273, PRs #297 #298 #299 #301): the switcher between « Mon espace », « Espace
 * organisateur » and « Administration »; the administration events and organizations as tables (from 1024 px, cards
 * below), their live search, filters and counts, the tab « À l'essai »; the details of an event in two columns; « Mes
 * événements » as cards with their image, coloured status and « Plus d'actions ». Against Epika's production with the
 * account and the administration routes replaced by page.route, as in Epika's e2e/admin-events.spec.ts,
 * admin-organizations.spec.ts and my-events.spec.ts. Fictitious people (Ada Lovelace, Grace Hopper, Jane Doe),
 * organizations and events; the « photos » are the drawings of the scene of #84, never real pictures. Toulon, Hyères,
 * La Farlède, Nice are real towns, public.
 */
import { PICTURES } from "./84.mjs";

const MEDIA = "https://media.epika.test/events";
const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
const DAY = 24 * 3600 * 1000;

const FARLEDE = { name: "Comité des fêtes de La Farlède", slug: "comite-des-fetes-de-la-farlede", status: "approved" };
const ada = { id: 1, email: "ada.lovelace@example.com", firstName: "Ada", lastName: "Lovelace", phone: null, city: null, roles: ["ROLE_USER", "ROLE_ADMIN"], emailVerified: true, organization: FARLEDE };
const jane = { ...ada, id: 2, email: "jane.doe@example.com", firstName: "Jane", lastName: "Doe", roles: ["ROLE_USER"] };

/** « days » from now at 20:30, Paris time: the dates stay ahead of the clock of the capture. */
function at(days, hour = 19) {
    const moment = new Date(Date.now() + days * DAY);
    moment.setUTCHours(hour, 30, 0, 0);

    return moment.toISOString().replace(".000Z", "+00:00");
}

const photo = (id, file, primary) => ({ id, url: `${MEDIA}/${file}`, caption: null, credit: "Comité des fêtes", primary, position: primary ? 0 : 1, hidden: false, hiddenGround: null, hiddenReason: null });

/** The events of the administration: published ones to come, one over, one suspended. */
const ADMIN_EVENTS = [
    { id: 21, title: "Bal du village", status: "published", imported: false, organization: "Comité des fêtes de La Farlède", city: "La Farlède", photos: [photo(31, "lampions.svg", true), photo(32, "piste.svg", false)], next: at(5), last: at(5), count: 1, publishedAt: "2026-12-01T10:00:00+01:00" },
    { id: 22, title: "Concert de Noël de l'harmonie", status: "published", imported: true, organization: "Harmonie municipale de Hyères", city: "Hyères", photos: [photo(33, "orchestre.svg", true)], next: at(9), last: at(9), count: 1, publishedAt: "2026-11-20T10:00:00+01:00" },
    { id: 25, title: "Atelier poterie du mercredi", status: "published", imported: false, organization: "Atelier de la Terre", city: "Toulon", photos: [], next: at(2, 13), last: at(93, 13), count: 14, publishedAt: "2026-11-28T10:00:00+01:00" },
    { id: 26, title: "Marché de Noël du port", status: "published", imported: true, organization: "Office de tourisme", city: "Toulon", photos: [photo(34, "lampions.svg", true)], next: at(1, 9), last: at(10, 9), count: 10, publishedAt: "2026-11-15T10:00:00+01:00" },
    { id: 27, title: "Fête de la musique", status: "published", imported: false, organization: "Comité des fêtes de La Farlède", city: "La Farlède", photos: [], next: null, last: "2026-06-21T20:00:00+02:00", count: 1, publishedAt: "2026-05-02T10:00:00+02:00", past: true },
    {
        id: 23,
        title: "Brocante de Noël",
        status: "suspended",
        imported: false,
        organization: "Brocante de la Rade",
        city: "Toulon",
        photos: [],
        next: at(12, 8),
        last: at(12, 8),
        count: 1,
        publishedAt: "2026-11-10T10:00:00+01:00",
        history: [{ action: "suspend", ground: "Information trompeuse ou frauduleuse", reason: "Le lieu indiqué n'existe pas.", photoId: null, fileSource: null, performedAt: "2026-12-02T09:00:00+01:00", moderator: "Grace Hopper" }],
    },
];

const queueOfEvent = (held) => (held.status === "suspended" ? "suspended" : held.past ? "finished" : "online");
const departmentOf = (held) => (held.city === "Hyères" || held.city === "Toulon" || held.city === "La Farlède" ? "83" : "06");

function suspensionOf(held) {
    const line = held.history?.find((each) => each.action === "suspend");

    return held.status === "suspended" && line !== undefined ? { ground: line.ground, reason: line.reason, suspendedAt: line.performedAt, contactEmail: "contact@epika.events" } : null;
}

/** Approved by the SIRET check on this day: on probation for 30 days. */
const automatic = (processedAt) => ({ status: "approved", reason: null, processedAt, automatic: true, reviewer: null });

const ORGANIZATIONS = [
    { id: 7, name: "Comité des fêtes de Solliès-Pont", type: "nonprofit", registrationNumber: "W833001234", status: "pending", declaredAt: "2026-12-05T10:00:00+01:00", history: [], probationEndsAt: null, postalCode: "83210" },
    { id: 9, name: "Atelier de la Gare", type: "business", registrationNumber: "91245678900011", status: "pending", declaredAt: "2026-12-10T09:15:00+01:00", history: [], probationEndsAt: null, postalCode: "83000" },
    { id: 11, name: "Théâtre du Port", type: "business", registrationNumber: "91245678900029", status: "approved", declaredAt: "2026-11-27T17:00:00+01:00", history: [automatic("2026-11-28T09:00:05+01:00")], probationEndsAt: "2026-12-28T09:00:05+01:00", postalCode: "83000", onlineEvents: 3 },
    { id: 12, name: "Boulangerie du Mourillon", type: "business", registrationNumber: "91245678900037", status: "approved", declaredAt: "2026-12-04T15:00:00+01:00", history: [automatic("2026-12-04T15:00:04+01:00")], probationEndsAt: "2027-01-03T15:00:04+01:00", postalCode: "83000", onlineEvents: 1 },
    { id: 15, name: "Les Tréteaux d'Hyères", type: "business", registrationNumber: "91245678900029", status: "approved", declaredAt: "2026-10-12T10:00:00+02:00", history: [{ status: "approved", reason: null, processedAt: "2026-10-13T09:00:00+02:00", automatic: false, reviewer: "Grace Hopper" }], probationEndsAt: null, postalCode: "83400", onlineEvents: 7 },
    {
        id: 13,
        name: "Brocante de la Rade",
        type: "nonprofit",
        registrationNumber: "W833005678",
        status: "suspended",
        declaredAt: "2026-10-02T11:00:00+02:00",
        history: [
            { status: "suspended", reason: "Des annonces de vente sans lien avec un événement.", processedAt: "2026-12-01T16:30:00+01:00", automatic: false, reviewer: "Grace Hopper" },
            { status: "approved", reason: null, processedAt: "2026-10-03T09:00:00+02:00", automatic: false, reviewer: "Grace Hopper" },
        ],
        probationEndsAt: null,
        postalCode: "83000",
    },
    { id: 14, name: "Agenda de la Métropole", type: "unknown", registrationNumber: null, status: "unclaimed", declaredAt: "2026-10-30T08:00:00+01:00", history: [], probationEndsAt: null, postalCode: "06000", onlineEvents: 12 },
];

const REASONS = { 7: [{ code: "association_without_siret", label: "association sans SIRET : à vérifier à la main" }], 9: [{ code: "name_mismatch", label: "le nom déclaré ne correspond à aucun nom de l'annuaire" }] };
const plain = (text) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const originOf = (held) => (held.status === "unclaimed" ? "openagenda" : "epika");

function organizationQueue(queue, search = new URLSearchParams()) {
    const name = search.get("q") ?? "";
    switch (queue) {
        case "all":
            return ORGANIZATIONS.filter((held) => plain(held.name).includes(plain(name)))
                .filter((held) => search.get("origin") === null || originOf(held) === search.get("origin"))
                .sort((a, b) => a.name.localeCompare(b.name, "fr"));
        case "review":
            return ORGANIZATIONS.filter((held) => held.status === "approved" && held.probationEndsAt !== null).sort((a, b) => b.history[0].processedAt.localeCompare(a.history[0].processedAt));
        case "suspended":
            return ORGANIZATIONS.filter((held) => held.status === "suspended");
        default:
            return ORGANIZATIONS.filter((held) => held.status === "pending");
    }
}

function organizationLine(held) {
    const { probationEndsAt, onlineEvents, postalCode, ...organization } = held;

    return {
        ...organization,
        slug: `structure-${held.id}`,
        postalCode,
        city: postalCode === "06000" ? "Nice" : postalCode === "83400" ? "Hyères" : "Toulon",
        trust: held.status !== "approved" ? null : probationEndsAt === null ? { level: "confirmed", probationEndsAt: null } : { level: "probation", probationEndsAt },
        declarant: held.status === "unclaimed" ? null : { firstName: "Jane", lastName: "Doe", email: "jane.doe@example.com", emailVerified: true },
        verification: null,
        reasons: held.status === "pending" ? (REASONS[held.id] ?? []) : [],
        decidedAt: held.status === "pending" || held.status === "unclaimed" ? null : held.history[0].processedAt,
        probationEndsAt,
        sameNumberHolders: ORGANIZATIONS.filter((other) => other.id !== held.id && other.registrationNumber !== null && other.registrationNumber === held.registrationNumber).map((other) => ({ id: other.id, name: other.name, status: other.status, city: "Hyères" })),
        origin: originOf(held),
        onlineEvents: onlineEvents ?? 0,
    };
}

/** Ada, administrator and manager of the Comité des fêtes, with the administration routes. */
async function logInAsAda(page) {
    await page.route("**/api/me", (route) => route.fulfill(json(ada)));
    await page.route(`${MEDIA}/**`, (route) => route.fulfill({ contentType: "image/svg+xml", body: PICTURES[new URL(route.request().url()).pathname.split("/").pop()] ?? PICTURES["lampions.svg"] }));
    await page.route(/\/api\/admin\/events\?/, (route) => {
        const url = new URL(route.request().url());
        const words = plain(url.searchParams.get("q") ?? "");
        const matching = ADMIN_EVENTS.filter((held) => plain(held.title).includes(words))
            .filter((held) => [null, held.imported ? "openagenda" : "epika"].includes(url.searchParams.get("origin")))
            .filter((held) => [null, departmentOf(held)].includes(url.searchParams.get("department")));
        const items = matching.filter((held) => queueOfEvent(held) === (url.searchParams.get("queue") ?? "online"));
        const counts = Object.fromEntries(["online", "finished", "suspended"].map((queue) => [queue, matching.filter((held) => queueOfEvent(held) === queue).length]));

        return route.fulfill(
            json({
                items: items.map((held) => ({
                    id: held.id,
                    title: held.title,
                    slug: `evenement-${held.id}`,
                    publicationStatus: held.status,
                    imported: held.imported,
                    organizationName: held.organization,
                    city: held.city,
                    imageUrl: held.photos.find((each) => each.primary)?.url ?? null,
                    nextOccurrenceStart: held.next,
                    lastOccurrenceStart: held.last,
                    occurrenceCount: held.count,
                    firstPublishedAt: held.publishedAt,
                    suspendedAt: suspensionOf(held)?.suspendedAt ?? null,
                    hiddenPhotos: 0,
                })),
                totalItems: items.length,
                page: 1,
                itemsPerPage: 20,
                counts,
            }),
        );
    });
    await page.route(/\/api\/admin\/events\/\d+$/, (route) => {
        const held = ADMIN_EVENTS.find((each) => each.id === Number(route.request().url().split("/").at(-1)));

        return route.fulfill(
            json({
                id: held.id,
                title: held.title,
                slug: `evenement-${held.id}`,
                publicationStatus: held.status,
                imported: held.imported,
                past: held.past ?? false,
                hasManagerToTell: !held.imported,
                organizationId: 7,
                organizationName: held.organization,
                photos: held.photos,
                programPdfUrl: null,
                suspension: suspensionOf(held),
                history: held.history ?? [],
                pendingReports: 0,
            }),
        );
    });
    await page.route(/\/api\/admin\/organizations\?/, (route) => {
        const url = new URL(route.request().url());
        const items = organizationQueue(url.searchParams.get("queue") ?? "pending", url.searchParams);

        return route.fulfill(
            json({
                items: items.map(organizationLine),
                totalItems: items.length,
                page: 1,
                itemsPerPage: 20,
                counts: Object.fromEntries(["pending", "review", "suspended", "all"].map((queue) => [queue, organizationQueue(queue).length])),
            }),
        );
    });
}

const MY_EVENT = (id, title, changes = {}) => ({ id, title, slug: `evenement-${id}`, status: "draft", nextOccurrenceStart: at(20), lastOccurrenceEnd: at(20, 22), occurrenceCount: 1, firstPublishedAt: null, viewCount: 0, imageUrl: null, ...changes });

const MY_EVENTS = [
    MY_EVENT(1, "Bal du village", { status: "published", nextOccurrenceStart: at(5), lastOccurrenceEnd: at(5, 23), firstPublishedAt: "2026-11-20T10:00:00+01:00", viewCount: 1240, imageUrl: `${MEDIA}/lampions.svg` }),
    MY_EVENT(2, "Vide-grenier de printemps", { nextOccurrenceStart: at(120, 7), lastOccurrenceEnd: at(120, 16), imageUrl: `${MEDIA}/piste.svg` }),
    MY_EVENT(3, "Concert de l'harmonie", { status: "published", nextOccurrenceStart: at(26), lastOccurrenceEnd: at(54), occurrenceCount: 3, firstPublishedAt: "2026-12-02T10:00:00+01:00", viewCount: 312, imageUrl: `${MEDIA}/orchestre.svg` }),
    MY_EVENT(4, "Loto des aînés", { status: "cancelled", nextOccurrenceStart: null, firstPublishedAt: "2026-10-01T10:00:00+02:00", viewCount: 87 }),
    MY_EVENT(5, "Fête de la musique", { status: "published", nextOccurrenceStart: null, lastOccurrenceEnd: "2026-06-22T01:00:00+02:00", firstPublishedAt: "2026-05-01T10:00:00+02:00", viewCount: 2051 }),
];

const tabOf = (event) => (event.status === "published" && event.nextOccurrenceStart === null ? "finished" : event.status);

/** Jane, manager of the Comité des fêtes, with her events. */
async function logInAsJane(page) {
    await page.route("**/api/me", (route) => route.fulfill(json(jane)));
    await page.route("**/api/me/organization", (route) => route.fulfill(json({ ...FARLEDE, postalCode: "83210", city: "La Farlède" })));
    await page.route(`${MEDIA}/**`, (route) => route.fulfill({ contentType: "image/svg+xml", body: PICTURES[new URL(route.request().url()).pathname.split("/").pop()] ?? PICTURES["lampions.svg"] }));
    await page.route(/\/api\/me\/organization\/events\?/, (route) => {
        const query = new URL(route.request().url()).searchParams;
        const tab = query.get("status");
        const kept = MY_EVENTS.filter((event) => tab === null || tabOf(event) === tab);
        const count = (name) => MY_EVENTS.filter((event) => tabOf(event) === name).length;
        const counts = { all: MY_EVENTS.length, ...Object.fromEntries(["draft", "published", "finished", "cancelled", "suspended"].map((name) => [name, count(name)])) };

        return route.fulfill(json({ items: kept, totalItems: kept.length, page: 1, itemsPerPage: 20, counts }));
    });
}

/** No caret, no hover, no focus ring left by the script in the shot. */
async function rest(page) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
}

const switcher = (page) => page.getByRole("navigation", { name: "Mon espace" }).getByRole("button", { name: /Changer d'espace$/ });

export const scenes = [
    {
        name: "les-espaces",
        caption: "Une administratrice qui gère aussi une structure a trois espaces : « Mon espace », « Espace organisateur » et « Administration ». Le bouton en haut de la barre dit où elle est et ouvre la liste des espaces, dans la barre elle-même. Sur téléphone, rien ne change : pas de barre, et les tableaux deviennent des cartes.",
        alt: {
            desktop: "La page « Événements » de l'administration. À gauche, la barre bleu nuit : le logo Epika, puis le bouton « Administration, Changer d'espace », ouvert ; sous lui la liste des espaces : Mon espace, Espace organisateur, Administration (cochée). Puis les entrées Structures, Événements (sélectionnée), Signalements, Retour au site, Se déconnecter. À droite, les onglets En ligne (4), Terminés (1), Suspendus (1), le champ « Rechercher par titre, description ou structure », les listes Origine et Département, « 4 événements en ligne. » et le tableau : Bal du village, Concert de Noël de l'harmonie, Atelier poterie du mercredi, Marché de Noël du port, chacun avec son image, sa structure, sa ville, l'état Publié, sa date (« Dans 5 jours », « Demain », « 14 dates »), son origine (Epika ou OpenAgenda), sa date de mise en ligne et un bouton « Voir ».",
            mobile: "La même page sur téléphone, sans barre de gauche : le titre « Événements », les onglets En ligne (4), Terminés (1), Suspendus (1), le champ de recherche, les listes Origine (Toutes) et Département (Tous), « 4 événements en ligne. », puis la première carte : Bal du village, Comité des fêtes de La Farlède, La Farlède, État Publié, A lieu le 20 décembre 2026. En bas, la barre de navigation Accueil, Événements, Favoris, Compte.",
        },
        async play(page, context, format) {
            await logInAsAda(page);
            await page.goto("/admin/evenements");
            await page.getByText("Bal du village").first().waitFor();
            if (format === "desktop") {
                await switcher(page).click();
                await page.getByRole("list", { name: "Espaces" }).waitFor();
                await page.mouse.move(0, 0);
            } else {
                await rest(page);
            }
        },
    },
    {
        name: "les-evenements-filtres",
        caption: "Les filtres « Origine » et « Département » restent dans l'adresse de la page : le lien se partage, et la page rechargée garde la sélection. La phrase au-dessus du tableau dit ce qui est filtré, et les nombres des onglets suivent la recherche.",
        alt: {
            desktop: "La page « Événements » filtrée : Origine Epika, Département 83 – Var. Les onglets disent En ligne (2), Terminés (1), Suspendus (1). La phrase « 2 événements en ligne (origine : Epika, département : 83 – Var). » est suivie du lien « Effacer les filtres ». Le tableau n'a plus que Bal du village et Atelier poterie du mercredi.",
            mobile: "La même page filtrée sur téléphone : les listes Origine (Epika) et Département (83 – Var), la phrase « 2 événements en ligne (origine : Epika, département : 83 – Var). », le lien « Effacer les filtres », puis la carte Bal du village.",
        },
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/evenements?origine=epika&departement=83");
            await page.getByText("Bal du village").first().waitFor();
            await rest(page);
        },
    },
    {
        name: "le-detail-en-deux-colonnes",
        caption: "Le détail d'un événement sur deux colonnes, dès que l'écran est assez large : à gauche, la décision (« Suspendre ») et le résumé ; à droite, les pièces à regarder (images, PDF du programme, historique). Le lien du haut ramène à la liste avec sa recherche et ses filtres.",
        alt: {
            desktop: "Le détail de « Bal du village » sur ordinateur. Au-dessus, le lien « Retour aux événements en ligne ». Colonne de gauche : le bouton rouge « Suspendre », puis le bloc Résumé (État Publié, Structure Comité des fêtes de La Farlède en lien, Origine Créé sur Epika, lien « Voir la page publique »). Colonne de droite : le bloc Images avec deux images (la première marquée « Image principale », crédit Comité des fêtes, chacune avec un bouton « Masquer l'image »), le bloc « PDF du programme » (Aucun PDF.) et le bloc « Historique de la modération » (Aucune décision pour l'instant.).",
            mobile: "Le même détail sur téléphone, en une seule colonne : le lien « Retour aux événements en ligne », le titre Bal du village, le bouton « Suspendre » sur toute la largeur, le bloc Résumé, puis le début du bloc Images.",
        },
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/evenements/21");
            await page.getByRole("heading", { name: "Bal du village" }).first().waitFor();
            await rest(page);
        },
    },
    {
        name: "les-structures-a-l-essai",
        caption: "L'onglet « À l'essai » (anciennement « À revoir ») : les structures validées automatiquement par leur SIRET, en ligne pendant 30 jours d'essai, que l'administration peut confirmer plus tôt. Le SIRET mène à l'annuaire des entreprises, et un même numéro déclaré par une autre structure est signalé.",
        alt: {
            desktop: "La page « Structures » de l'administration, onglet « À l'essai (2) » sélectionné parmi À traiter (2), À l'essai (2), Suspendues (1), Toutes (7). Le champ « Rechercher par nom, SIRET ou RNA », puis « 2 structures à l'essai. » et un tableau aux colonnes Structure, SIRET / RNA, Validée automatiquement le, À l'essai jusqu'au, Action : Boulangerie du Mourillon (Entreprise, 83000 Toulon, validée le 4 décembre 2026, à l'essai jusqu'au 3 janvier 2027) et Théâtre du Port (validé le 28 novembre 2026, à l'essai jusqu'au 28 décembre 2026), dont le SIRET porte la mention « Aussi déclaré par Les Tréteaux d'Hyères », en lien. Chaque ligne a son bouton « Voir ».",
            mobile: "La même page sur téléphone : les onglets sur deux lignes, « À l'essai (2) » sélectionné, le champ de recherche, « 2 structures à l'essai. », puis la carte Boulangerie du Mourillon : Type Entreprise, SIRET / RNA, Commune 83000 Toulon, Déclarée le 4 décembre 2026, Validée automatiquement le 4 décembre 2026, À l'essai jusqu'au 3 janvier 2027.",
        },
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures?file=a-l-essai");
            await page.getByText("Théâtre du Port").first().waitFor();
            await rest(page);
        },
    },
    {
        name: "toutes-les-structures",
        caption: "L'onglet « Toutes » : chaque structure avec son statut, en mots et avec une icône, son origine (créée sur Epika ou importée d'OpenAgenda) et le nombre de ses événements en ligne. La recherche se lance pendant la frappe, et deux filtres n'existent que dans cet onglet.",
        alt: {
            desktop: "L'onglet « Toutes (7) » : le champ de recherche, les listes Origine et Département, « 7 structures. » et un tableau aux colonnes Structure, Statut, SIRET / RNA, Événements en ligne, Déclarée ou importée le, Action. Agenda de la Métropole (Type inconnu, badge « Importée d'OpenAgenda », 06000 Nice, statut « Structure importée, à revendiquer », SIRET Non renseigné, 12 événements en ligne), Atelier de la Gare (badge « Créée sur Epika », « En attente de validation », aucun événement), Boulangerie du Mourillon (« Validée », 1 événement), Brocante de la Rade (« Suspendue »).",
            mobile: "L'onglet « Toutes (7) » sur téléphone : les onglets, la recherche, les listes Origine et Département, « 7 structures. », puis la carte Agenda de la Métropole avec le statut « Structure importée, à revendiquer » et le badge « Importée d'OpenAgenda ».",
        },
        async play(page) {
            await logInAsAda(page);
            await page.goto("/admin/structures?file=toutes");
            await page.getByText("Agenda de la Métropole").first().waitFor();
            await rest(page);
        },
    },
    {
        name: "mes-evenements",
        caption: "« Mes événements » d'une organisatrice : six onglets avec leurs nombres (« Suspendus » seulement quand il y en a), une carte par événement avec son image, son état en couleur, en mots et avec une icône, sa prochaine date et ses vues. Les actions rares sont rangées derrière « Plus d'actions » (« … »), ouvert ici : la liste s'ouvre dans la carte, sans rien couvrir.",
        alt: {
            desktop: "La page « Mes événements » de Jane Doe. La barre de gauche est sur « Espace organisateur » : Ma structure, Mon profil public, Mes événements (sélectionné). En haut à droite, le bouton « Créer un événement ». Les onglets Tous (5), Brouillons (1), Publiés (2), Terminés (1), Annulés (1), puis « 5 événements. » et, à droite, « Comment les vues sont-elles comptées ? ». Première carte : Bal du village, badge Publié, prochaine date dimanche 20 décembre à 20:30, 1240 vues, boutons Modifier, Voir la page publique et « … » ouvert, qui montre « Repasser en brouillon » et « Annuler ». Deuxième carte : Vide-grenier de printemps, badge Brouillon, boutons Vérifier et publier, Modifier, « … ». Troisième : Concert de l'harmonie, Publié, 3 dates au total, 312 vues.",
            mobile: "La même page sur téléphone : « 5 événements. », « Comment les vues sont-elles comptées ? », puis la carte Bal du village, l'image à gauche du titre, le badge Publié sous le titre, la prochaine date, 1240 vues, les boutons Modifier et Voir la page publique, le bouton « … » ouvert avec « Repasser en brouillon » et « Annuler » ; puis le haut de la carte Vide-grenier de printemps, badge Brouillon.",
        },
        async play(page) {
            await logInAsJane(page);
            await page.goto("/mon-espace/structure/evenements");
            await page.getByText("Bal du village").first().waitFor();
            await page.getByRole("button", { name: "Plus d'actions : Bal du village" }).click();
            await page.mouse.move(0, 0);
        },
    },
];
