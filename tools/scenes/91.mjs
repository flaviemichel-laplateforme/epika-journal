/**
 * The follow-up of the OpenAgenda import (#91, PRs #305 #306): the import page with a failure on top and the menu
 * entry marked, the pause and its window, the import paused, a shorter window and its count, the history, the page of a
 * run, and the mass-hiding guard with its command. Against Epika's production with the account and the administration
 * routes replaced by page.route / context.route, as in Epika's e2e/admin-import.spec.ts. Ada Lovelace is fictitious,
 * and so are every run, figure, keyword and agenda number.
 */

const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

const ada = { id: 1, email: "ada.lovelace@example.com", firstName: "Ada", lastName: "Lovelace", phone: null, city: null, roles: ["ROLE_USER", "ROLE_ADMIN"], emailVerified: true, organization: null };

const run = (id, mode, status, start, end, figures, stopReason = null) => ({
    id,
    mode,
    status,
    startedAt: start,
    finishedAt: end,
    readCount: figures[0],
    createdCount: figures[1],
    updatedCount: figures[2],
    removedCount: figures[3],
    errorCount: figures[4],
    stopReason,
});

// Newest first, as the API gives them. Paris times (UTC+1 in December).
const FAILED = run(46, "incremental", "failed", "2026-12-17T04:30:00+01:00", "2026-12-17T04:41:00+01:00", [320, 0, 12, 0, 3], "source_unavailable");
const SUCCEEDED = run(45, "incremental", "succeeded", "2026-12-16T04:30:00+01:00", "2026-12-16T04:52:00+01:00", [1480, 26, 212, 9, 0]);
const PARTIAL = run(44, "incremental", "partial", "2026-12-15T04:30:00+01:00", "2026-12-15T05:30:00+01:00", [90000, 180, 3400, 14, 0], "read_budget_reached");
const QUIET = run(43, "incremental", "succeeded", "2026-12-14T04:30:00+01:00", "2026-12-14T04:47:00+01:00", [1210, 19, 168, 6, 0]);
const FIRST = run(42, "full", "succeeded", "2026-12-13T03:00:00+01:00", "2026-12-13T06:10:00+01:00", [21000, 20480, 0, 0, 0]);
const GUARDED = run(47, "incremental", "guard_tripped", "2026-12-18T04:30:00+01:00", "2026-12-18T04:58:00+01:00", [2400, 3, 30, 0, 0], "mass_hiding_refused");

const HISTORY = [FAILED, SUCCEEDED, PARTIAL, QUIET, FIRST];

/** The report of the first import (AdminImportRunDetail): the sections the screen translates. */
const FIRST_REPORT = {
    run: FIRST,
    acceptedMassHiding: null,
    outcomes: [
        { key: "created", count: 20480 },
        { key: "ignored_already_past", count: 100 },
        { key: "rejected", count: 420 },
    ],
    rejections: [
        { key: "online_only", count: 300 },
        { key: "outside_france", count: 120 },
    ],
    errors: [],
    abandoned: [],
    busy: 0,
    removals: { read: 0, known: 0, unknown: 0, invalid: 0 },
    held: { verdict: null, heldCount: null, visibleKnown: null, threshold: null, accepted: null, released: 0, applied: [], applyFailed: 0, busy: 0, leftWaiting: 0, refused: 0 },
    classifiedByTitle: 1840,
    unrecognizedKeywords: [
        { key: "brocante", count: 42 },
        { key: "2026", count: 17 },
        { key: "vide-grenier", count: 9 },
        { key: "contes", count: 7 },
    ],
    unrecognizedKeywordsNotShown: 0,
    fallbackByAgenda: [{ key: "48215967", count: 51 }],
    geocoding: { requests: 1260, notFound: 14, verdicts: [{ key: "accepted", count: 1190 }, { key: "municipality_only", count: 56 }], unavailable: [] },
    interruptedRuns: 0,
    checkpointLagCapped: [],
};

const DAY = 24 * 3600 * 1000;

/**
 * Ada and the import routes. « guard »: the latest run was refused by the mass-hiding guard, instead of the failure.
 * The pause and the window are held in memory and changed as the API would.
 */
async function logInAsAda(page, context, { guard = false } = {}) {
    const held = { pausedAt: null, windowDays: 90 };
    const runs = guard ? [GUARDED, ...HISTORY] : HISTORY;
    const alert = guard
        ? { kind: "guard_tripped", aboutARun: true, since: GUARDED.finishedAt, runId: GUARDED.id, stopReason: null, heldToAccept: 412, interruptedFound: null }
        : { kind: "failed", aboutARun: true, since: FAILED.finishedAt, runId: FAILED.id, stopReason: "source_unavailable", heldToAccept: null, interruptedFound: null };
    const state = () => ({
        pausedAt: held.pausedAt,
        resumedAt: null,
        windowDays: held.windowDays,
        windowDaysMin: 7,
        windowDaysMax: 365,
        importedImagesShown: true,
        firstImportDone: true,
        running: null,
        lastEnded: runs[0],
        lastSucceeded: SUCCEEDED,
        readsLast24Hours: guard ? 2400 : 320,
        readBudget: 90000,
        alert: { ...alert, paused: held.pausedAt !== null },
    });

    await page.route("**/api/me", (route) => route.fulfill(json(ada)));
    await context.route(/\/api\/admin\/import(\/[^?]*)?(\?.*)?$/, (route) => {
        const request = route.request();
        const url = new URL(request.url());
        const path = url.pathname;
        if (request.method() === "GET") {
            if (path === "/api/admin/import/window-impact") {
                const days = Number(url.searchParams.get("days"));
                return route.fulfill(json({ days, windowEnd: new Date(Date.now() + days * DAY).toISOString(), eventsWithDatesBeyond: 848, eventsOnlyBeyond: 37 }));
            }
            if (path === "/api/admin/import/runs") {
                return route.fulfill(json({ items: runs, totalItems: runs.length, page: 1, itemsPerPage: 20 }));
            }
            if (path === `/api/admin/import/runs/${FIRST.id}`) {
                return route.fulfill(json(FIRST_REPORT));
            }
            return route.fulfill(json(state()));
        }
        if (path === "/api/admin/import/pause") {
            // A fixed moment, so the shot and its alternative text say the same time at every capture.
            held.pausedAt = "2026-12-18T09:10:00+01:00";
        } else if (path === "/api/admin/import/resume") {
            held.pausedAt = null;
        } else {
            const body = JSON.parse(request.postData() ?? "{}");
            held.windowDays = body.windowDays ?? held.windowDays;
        }
        return route.fulfill(json(state()));
    });
}

/** No caret, no hover, no focus ring left by the script in the shot. */
async function rest(page) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
}

async function openImport(page, context, options) {
    await logInAsAda(page, context, options);
    await page.goto("/admin/import");
    await page.getByRole("heading", { name: "Historique des synchronisations" }).waitFor();
    await page.getByRole("button", { name: /^(Mettre l'import en pause|Reprendre l'import)$/ }).waitFor();
}

const scrollTo = (locator) => locator.evaluate((element) => {
    element.scrollIntoView({ block: "start" });
    window.scrollBy(0, -16);
});

export const scenes = [
    {
        name: "un-echec",
        caption: "La page « Import OpenAgenda », le lendemain d'un échec. Un bandeau le dit en haut, avec sa raison et ce qui va se passer, et mène au rapport de cette synchronisation. Dans le menu, l'entrée « Import » porte un triangle rouge, et son nom dit « Import, 1 alerte » aux lecteurs d'écran : on le voit depuis n'importe quelle page de l'administration.",
        alt: {
            desktop: "La page « Import OpenAgenda » de l'administration. À gauche, la barre bleu nuit : Structures, Événements, Signalements, Catégories, puis Import, sélectionné, avec un rond blanc et un triangle rouge à droite. À droite, le titre, le repli « Comment fonctionne l'import ? », puis un bandeau rouge « La dernière synchronisation a échoué » : « La synchronisation terminée le 17 décembre 2026 à 04:41 a échoué : OpenAgenda n'a pas répondu. La suivante réessaiera. Si l'échec se répète, lisez son rapport. », et le lien « Lire le rapport de cette synchronisation ». Dessous, le bloc « État » : le badge « Actif » à côté du titre, le bouton « Mettre l'import en pause », sa phrase d'aide, puis la dernière synchronisation (Échouée, le 17 décembre 2026 à 04:41, il y a 28 h, « Voir son rapport »), la dernière réussie (le 16 décembre 2026 à 04:52) et les lectures : 320 sur 90 000 ces dernières 24 heures.",
            mobile: "La même page sur téléphone : le titre « Import OpenAgenda », le repli « Comment fonctionne l'import ? », puis le bandeau rouge « La dernière synchronisation a échoué », sa raison (OpenAgenda n'a pas répondu), « La suivante réessaiera », et le lien vers le rapport. Dessous, le haut du bloc « État », le badge « Actif ».",
        },
        async play(page, context) {
            await openImport(page, context);
            await rest(page);
        },
    },
    {
        name: "mettre-en-pause",
        caption: "« Mettre l'import en pause » ouvre une fenêtre qui dit d'abord ce qui va se passer : plus aucune lecture, une synchronisation en cours qui se termine, un rappel par e-mail après trois jours, et une première synchronisation plus lourde à la reprise. Le focus est d'abord sur « Annuler », le choix sans risque.",
        alt: "La fenêtre « Mettre l'import en pause ? », ouverte au-dessus de la page assombrie. Elle dit : « Les prochaines synchronisations ne liront plus rien : les nouveautés, les changements et les retraits faits sur OpenAgenda n'arriveront plus. Une synchronisation déjà en cours se termine normalement. Après 3 jours de pause, un e-mail de rappel part chaque jour. À la reprise, la première synchronisation lit tout ce qui a changé pendant la pause : elle peut s'arrêter sur le budget de lectures, et le garde-fou des masquages se déclenche plus facilement. » Puis les boutons « Annuler » et « Mettre en pause ».",
        async play(page, context) {
            await openImport(page, context);
            await page.getByRole("button", { name: "Mettre l'import en pause" }).click();
            await page.getByRole("dialog").waitFor();
            await page.mouse.move(0, 0);
        },
    },
    {
        name: "en-pause",
        caption: "L'import en pause : la ligne de statut le dit, le badge donne la date, et le même bouton devient « Reprendre l'import », en gardant le focus. Le bandeau change ses mots : en pause, il ne promet plus que « la suivante réessaiera », il dit de reprendre l'import.",
        alt: {
            desktop: "La page de l'import après la pause. En haut, la ligne de statut « L'import est en pause. Les prochaines synchronisations ne liront rien jusqu'à sa reprise. » Le bandeau rouge dit maintenant « L'import est en pause : reprenez-le pour qu'il réessaie. ». Dans le bloc « État », le badge jaune « En pause depuis le 18 décembre 2026 à 09:10 » à côté du titre, puis le bouton plein « Reprendre l'import » et sa phrase : « Rien n'est perdu : la prochaine synchronisation lit tout ce qui a changé depuis la pause. »",
            mobile: "La même page sur téléphone, après la pause : la ligne de statut « L'import est en pause… », puis le bandeau rouge et sa nouvelle phrase, « L'import est en pause : reprenez-le pour qu'il réessaie. », et le bloc « État » : le badge jaune « En pause depuis le 18 décembre 2026 à 09:10 », le bouton plein « Reprendre l'import » et sa phrase d'aide.",
        },
        async play(page, context) {
            await openImport(page, context);
            await page.getByRole("button", { name: "Mettre l'import en pause" }).click();
            await page.getByRole("dialog").getByRole("button", { name: "Mettre en pause" }).click();
            await page.getByRole("button", { name: "Reprendre l'import" }).waitFor();
            await page.getByText("L'import est en pause. Les prochaines").waitFor();
            await scrollTo(page.getByRole("main").getByRole("status").first());
            await rest(page);
        },
    },
    {
        name: "reduire-la-fenetre",
        caption: "La fenêtre dit jusqu'où dans le temps l'import lit les dates. L'agrandir est enregistré aussitôt. La réduire demande une confirmation, avec le nombre d'événements touchés : rien ne change tout de suite, mais chacun perdra ses dates trop lointaines à sa prochaine modification sur OpenAgenda.",
        alt: "La fenêtre « Réduire la fenêtre à 60 jours ? », au-dessus de la page assombrie : « 848 événements importés en ligne ont au moins une date au-delà du 16 février 2027. Ils restent en ligne pour l'instant. Quand son organisateur modifie l'un d'eux sur OpenAgenda, la synchronisation suivante lui retire ses dates au-delà de 60 jours. 37 d'entre eux n'ont aucune date avant : ils seraient masqués. » Puis les boutons « Annuler » et « Réduire à 60 jours ».",
        async play(page, context) {
            await openImport(page, context);
            await page.getByLabel("Fenêtre d'import (en jours)").fill("60");
            await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
            await page.getByRole("dialog").waitFor();
            await page.mouse.move(0, 0);
        },
    },
    {
        name: "l-historique",
        caption: "L'historique des synchronisations, les plus récentes d'abord : la date et le mode, la durée, le statut (toujours une icône et un mot), puis les nombres lus, créés, mis à jour, retirés et les erreurs. Un tableau sur ordinateur, des cartes sur téléphone ; chaque ligne mène au rapport.",
        alt: {
            desktop: "La section « Historique des synchronisations » : « 5 synchronisations. Les plus récentes d'abord. », puis un tableau aux colonnes Date, Durée, Statut, Lus, Créés, Mis à jour, Retirés, Erreurs et Rapport. 17/12/2026 04:30, Changements du jour, 11 min, Échouée, 320 lus, 3 erreurs ; 16/12, Réussie, 1 480 lus, 26 créés, 212 mis à jour, 9 retirés ; 15/12, Partielle, 1 h 00, 90 000 lus ; 14/12, Réussie ; 13/12/2026 03:00, Lecture complète, 3 h 10, Réussie, 21 000 lus, 20 480 créés. Chaque ligne a un bouton « Voir ».",
            mobile: "L'historique sur téléphone : « 5 synchronisations. Les plus récentes d'abord. », puis une carte par synchronisation : la date en titre, le mode, la durée, le statut, les cinq nombres, et le lien « Voir le rapport ».",
        },
        async play(page, context) {
            await openImport(page, context);
            await scrollTo(page.getByRole("heading", { name: "Historique des synchronisations" }));
            await rest(page);
        },
    },
    {
        name: "le-rapport",
        caption: "Le rapport d'une synchronisation, traduit en français : les cinq nombres, puis seulement les parties qui ont quelque chose à dire. Ici, la première importation : ce que sont devenus les événements lus, les refus et leurs motifs, les mots-clés que l'import n'a pas reconnus (à ajouter dans « Catégories » s'ils le méritent), et le classement.",
        alt: {
            desktop: "La page « Synchronisation du 13/12/2026 03:00 » : le lien « Retour à l'import », le badge « Réussie » et « Lecture complète », le début, la fin et la durée (3 h 10), puis cinq tuiles : 21 000 lus, 20 480 créés, 0 mis à jour, 0 retiré, 0 erreur. Dessous, « Ce que sont devenus les événements lus » (Créés 20 480, Déjà passés 100, Refusés 420), « Événements refusés, par motif » (En ligne uniquement 300, Hors de France 120), et le début de « Mots-clés non reconnus » : brocante (42), 2026 (17), vide-grenier (9), contes (7).",
            mobile: "La même page sur téléphone : le lien « Retour à l'import », le titre « Synchronisation du 13/12/2026 03:00 », le badge « Réussie », « Lecture complète », le début, la fin, la durée, et les premières tuiles : 21 000 lus, 20 480 créés.",
        },
        async play(page, context) {
            await openImport(page, context);
            await page.getByRole("link", { name: "Voir le rapport de la synchronisation du 13/12/2026 03:00" }).click();
            await page.getByRole("heading", { level: 1, name: "Synchronisation du 13/12/2026 03:00" }).waitFor();
            await page.getByRole("heading", { name: "Mots-clés non reconnus" }).waitFor();
            await rest(page);
        },
    },
    {
        name: "le-garde-fou",
        caption: "Quand une synchronisation voudrait masquer trop d'événements d'un coup, le garde-fou les retient et le bandeau le dit : les événements restent en ligne. Si la vague est réelle, il donne la commande exacte à lancer sur le serveur ; accepter ne se fait jamais d'un clic dans le navigateur.",
        alt: {
            desktop: "La page de l'import, un bandeau rouge en haut : « Des masquages attendent votre décision ». « La synchronisation terminée le 18 décembre 2026 à 04:58 a retenu 412 masquages : plus que le garde-fou n'en accepte en une fois. Les événements concernés restent en ligne. Si cette vague est réelle (une structure qui retire sa saison, par exemple), lancez la commande ci-dessous sur le serveur. Sinon, ne faites rien et signalez-le à OpenAgenda. », puis la commande « php bin/console app:openagenda:sync --accept-mass-hiding=412 » et le lien « Lire le rapport de cette synchronisation ».",
            mobile: "Le même bandeau sur téléphone : « Des masquages attendent votre décision », 412 masquages retenus, les événements restent en ligne, ce qu'il faut faire, la commande « php bin/console app:openagenda:sync --accept-mass-hiding=412 » et le lien « Lire le rapport de cette synchronisation ».",
        },
        async play(page, context, format) {
            await openImport(page, context, { guard: true });
            const heading = page.getByRole("heading", { name: "Des masquages attendent votre décision" });
            await heading.waitFor();
            if (format === "mobile") {
                await scrollTo(heading);
            }
            await rest(page);
        },
    },
];
