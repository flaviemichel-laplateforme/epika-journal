/**
 * The administration of the categories (#90, PRs #302 #303 #304): the categories screen (folded blocks, a line's state,
 * events and import keywords, « Plus d'actions »), the window of a deactivation, the page of a subcategory's import
 * keywords (adding, the rules folded, a version conflict from another tab), and « Autres ». Against Epika's production
 * with the account and the administration routes replaced by page.route / context.route, as in Epika's
 * e2e/admin-categories.spec.ts and e2e/admin-keywords.spec.ts. Ada Lovelace is fictitious; the categories and their
 * starting import keywords are the reference data of Epika (docs/categories.md), the numbers of events are invented, and
 * « Chorale » is a subcategory made up for the scene.
 */

const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
const problem = (status, body) => ({ status, contentType: "application/problem+json", body: JSON.stringify({ status, ...body }) });

const ada = { id: 1, email: "ada.lovelace@example.com", firstName: "Ada", lastName: "Lovelace", phone: null, city: null, roles: ["ROLE_USER", "ROLE_ADMIN"], emailVerified: true, organization: null };

const kw = (keyword, matchInTitle = false) => ({ keyword, matchInTitle });

/** The starting keywords of « Bal et soirée dansante », as the migration loads them. */
const BAL = [
    kw("bal", true),
    kw("balfolk", true),
    kw("baltrad", true),
    kw("electro"),
    kw("guinguette", true),
    kw("hard techno"),
    kw("hardcore"),
    kw("house"),
    kw("soiree dansante", true),
    kw("tech house"),
    kw("techno"),
];

/** [id, label, events, keywords, keywords looked for in the titles] */
const TREE = [
    ["musique", "Musique", [[1, "Concert", 48, 8, 3], [2, "Festival de musique", 9, 2, 2], [3, "Bal et soirée dansante", 23, 11, 5], [4, "Musique classique et lyrique", 14, 4, 2], [40, "Chorale", 0, 0, 0]]],
    ["spectacles", "Spectacles", [[5, "Théâtre", 31, 3, 1], [6, "Humour", 7, 3, 2], [7, "Danse", 12, 2, 1], [8, "Cirque et arts de la rue", 5, 2, 1], [9, "Jeune public", 18, 3, 2]]],
    ["culture-et-patrimoine", "Culture et patrimoine", [[10, "Exposition", 41, 13, 4], [11, "Patrimoine et visites", 26, 8, 3], [12, "Conférence et rencontre", 19, 5, 3], [13, "Cinéma", 8, 4, 1], [14, "Lecture et littérature", 11, 6, 4]]],
    ["sport", "Sport", [[15, "Course et randonnée", 22, 5, 4], [16, "Match et compétition", 17, 6, 6], [17, "Bien-être et détente", 9, 3, 3], [18, "Initiation et portes ouvertes", 6, 2, 2]]],
    ["marches-et-vide-greniers", "Marchés et vide-greniers", [[19, "Vide-grenier et brocante", 34, 6, 3], [20, "Marché", 15, 3, 3], [21, "Foire et salon", 4, 2, 1]]],
    ["loisirs-et-fetes", "Loisirs et fêtes", [[22, "Fête locale et traditions", 20, 4, 2], [23, "Atelier et stage", 29, 9, 4], [24, "Jeux et animations", 13, 7, 6], [25, "Gastronomie et dégustation", 10, 3, 1]]],
    ["emploi-et-formation", "Emploi et formation", [[27, "Emploi et formation", 37, 35, 5]]],
    ["autres", "Autres", [[26, "Autres", 52, 0, 0]]],
];

const slugOf = (label) =>
    label
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

/** GET /api/admin/categories, as AdminTaxonomyViews answers it. */
const CATEGORIES = {
    categories: TREE.map(([slug, label, lines], index) => ({
        id: 100 + index,
        label,
        slug,
        active: true,
        fallback: slug === "autres",
        deletable: false,
        subcategories: lines.map(([id, name, eventCount, keywordCount]) => ({
            id,
            label: name,
            slug: slugOf(name),
            active: true,
            usable: true,
            fallback: name === "Autres",
            eventCount,
            keywordCount,
            deletable: eventCount === 0 && name !== "Autres",
        })),
    })),
};

const normalized = (keyword) =>
    keyword
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();

/**
 * Ada and the administration routes, on the whole context (two tabs share one list). The keywords of « Bal et soirée
 * dansante » (3) are held in memory and checked as the API does (If-Match, normalised); « Autres » (26) has none.
 */
async function logInAsAda(page, context) {
    const held = { 3: { keywords: [...BAL], version: 1 }, 26: { keywords: [], version: 1 } };
    const viewOf = (id) => {
        const line = TREE.flatMap(([, category, lines]) => lines.map((each) => [category, each])).find(([, each]) => each[0] === id);

        return {
            id,
            label: line[1][1],
            slug: slugOf(line[1][1]),
            categoryLabel: line[0],
            active: true,
            categoryActive: true,
            usable: true,
            fallback: id === 26,
            keywords: [...held[id].keywords].sort((one, other) => one.keyword.localeCompare(other.keyword)),
            version: `v${id}-${held[id].version}`,
        };
    };

    await page.route("**/api/me", (route) => route.fulfill(json(ada)));
    await context.route(/\/api\/admin\/categories$/, (route) => route.fulfill(json(CATEGORIES)));
    await context.route(/\/api\/admin\/subcategories\/\d+\/keywords$/, (route) => {
        const request = route.request();
        const id = Number(new URL(request.url()).pathname.split("/")[4]);
        if (request.method() === "GET") {
            return route.fulfill(json(viewOf(id)));
        }
        if (request.headers()["if-match"] !== `"v${id}-${held[id].version}"`) {
            return route.fulfill(problem(409, { type: "/problems/keywords-version-conflict", detail: "La liste a changé depuis que vous l'avez ouverte : elle a été relue. Recommencez votre modification." }));
        }
        const sent = JSON.parse(request.postData() ?? "{}").keywords;
        held[id].keywords = sent.map((line) => kw(normalized(line.keyword), line.matchInTitle));
        held[id].version += 1;

        return route.fulfill(json(viewOf(id)));
    });
}

/** No caret, no hover, no focus ring left by the script in the shot. */
async function rest(page) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
}

async function openCategories(page, context) {
    await logInAsAda(page, context);
    await page.goto("/admin/categories");
    await page.getByRole("button", { name: "Tout déplier" }).waitFor();
    await page.getByRole("button", { name: "Musique", exact: true }).click();
    await page.getByRole("list", { name: "Sous-catégories de Musique" }).waitFor();
}

async function openKeywords(page, context, id = 3) {
    await logInAsAda(page, context);
    await page.goto(`/admin/categories/sous-categories/${id}`);
    await page.getByRole("heading", { level: 1, name: /^Mots-clés d'import : / }).waitFor();
}

const field = (page) => page.getByRole("textbox", { name: /Nouveau mot-clé/ });

export const scenes = [
    {
        name: "les-categories",
        caption: "L'écran des catégories : un bloc par catégorie, replié à l'ouverture, avec l'icône et la couleur de la page d'accueil. « Musique » est déplié : chaque sous-catégorie dit son état, ses événements et ses mots-clés d'import. « Chorale », créée depuis l'écran, n'en a aucun encore : elle ne recevra aucun événement importé, et la ligne le dit.",
        alt: {
            desktop: "La page « Catégories » de l'administration. À gauche, la barre bleu nuit de l'administration, « Catégories » sélectionné. À droite, « 8 catégories » et « Tout déplier », puis le bloc Musique, déplié (Active, 5 sous-catégories) : Concert (Active, 48 événements, lien « 8 mots-clés d'import »), Festival de musique (Active, 9 événements, 2 mots-clés d'import), Bal et soirée dansante (Active, 23 événements, 11 mots-clés d'import), Musique classique et lyrique (14 événements, 4 mots-clés), puis Chorale (Active, aucun événement), avec un triangle d'alerte et le lien « Aucun mot-clé d'import » suivi de « : ne reçoit aucun événement importé ». Chaque ligne a ses boutons ronds Monter, Descendre et « … » ; la flèche Monter de Concert et la flèche Descendre de Chorale sont pâles, en bout de liste. En dessous, « Ajouter une sous-catégorie à Musique » et le haut du bloc Spectacles, replié.",
            mobile: "La même page sur téléphone : le titre « Catégories », le bouton « Ajouter une catégorie », le repli « Comment fonctionnent les catégories ? », « 8 catégories », « Tout déplier », puis le bloc Musique déplié (Active, 5 sous-catégories, ses boutons Monter, Descendre et « … »), et sa première ligne : Concert, Active, 48 événements, le lien « 8 mots-clés d'import ».",
        },
        async play(page, context, format) {
            await openCategories(page, context);
            if (format === "desktop") {
                await page.getByRole("region", { name: "Musique" }).scrollIntoViewIfNeeded();
                await page.evaluate(() => window.scrollBy(0, 120));
            }
            await rest(page);
        },
    },
    {
        name: "plus-d-actions",
        caption: "Derrière « Plus d'actions » (« … ») : renommer, changer de catégorie, désactiver, et supprimer seulement ce qui n'a jamais servi. « Chorale » ne classe aucun événement : elle peut être supprimée. Les flèches « Monter » et « Descendre » changent l'ordre au clavier comme à la souris, sans glisser-déposer.",
        alt: {
            desktop: "Le bloc Musique déplié, la ligne Chorale en bas : son bouton « … » est ouvert et montre, dans la ligne elle-même, les boutons Renommer, Changer de catégorie, Désactiver et Supprimer (en rouge). Au-dessus, les lignes Festival de musique, Bal et soirée dansante et Musique classique et lyrique ; en dessous, les blocs Spectacles et Culture et patrimoine, repliés.",
            mobile: "La ligne Chorale sur téléphone (Active, Aucun événement, « Aucun mot-clé d'import : ne reçoit aucun événement importé »), son bouton « … » ouvert : Renommer, Changer de catégorie, puis Désactiver et Supprimer.",
        },
        async play(page, context) {
            await openCategories(page, context);
            const toggle = page.getByRole("button", { name: "Plus d'actions : Chorale" });
            await toggle.click();
            const list = page.getByRole("list", { name: "Plus d'actions : Chorale" });
            await list.waitFor();
            await list.evaluate((element) => element.scrollIntoView({ block: "center" }));
            await rest(page);
        },
    },
    {
        name: "desactiver",
        caption: "Désactiver une sous-catégorie : la fenêtre dit d'abord ce qui va se passer, avec les nombres. Elle disparaît des filtres, du formulaire des organisateurs et de l'import ; les événements déjà classés restent visibles et la gardent. Rien n'est perdu : « Réactiver » la remet comme avant.",
        alt: "La fenêtre « Désactiver « Bal et soirée dansante » ? », ouverte au-dessus de l'écran des catégories assombri. Elle dit : « « Bal et soirée dansante » disparaît des filtres de la recherche, du formulaire des structures et de l'import OpenAgenda. 23 événements restent classés ici et restent visibles. Une structure garde cette sous-catégorie jusqu'à ce qu'elle en choisisse une autre ; un événement importé la quitte à sa prochaine modification chez OpenAgenda. Vous pourrez la réactiver à tout moment. » Puis les boutons « Annuler » et « Désactiver » (sur téléphone, « Désactiver » au-dessus d'« Annuler »).",
        async play(page, context) {
            await openCategories(page, context);
            await page.getByRole("button", { name: "Plus d'actions : Bal et soirée dansante" }).click();
            await page.getByRole("button", { name: "Désactiver : Bal et soirée dansante" }).click();
            await page.getByRole("dialog").waitFor();
            await page.mouse.move(0, 0);
        },
    },
    {
        name: "les-mots-cles",
        caption: "La page des mots-clés d'import d'une sous-catégorie, ouverte par le lien de sa ligne. Les règles sont repliées sous « Comment l'import utilise les mots-clés ? », dépliées ici : un mot-clé se compare entier, et « Cherché aussi dans le titre » sert quand aucun mot-clé de l'organisateur n'est connu. Le risque n'est pas un mot court, mais un mot courant.",
        alt: {
            desktop: "La page « Mots-clés d'import : Bal et soirée dansante », catégorie Musique, état Active : « L'import l'utilise : un changement compte à son prochain passage. » Le lien « Retour aux catégories » au-dessus. Le repli « Comment l'import utilise les mots-clés ? » est ouvert : l'import compare chaque mot-clé en entier (« bal » classe un événement dont un mot-clé est « bal », pas « balade » ni « bal folk ») ; un mot-clé est enregistré sans majuscules, accents ni ponctuation ; « Cherché aussi dans le titre » sert quand aucun mot-clé de l'événement n'est reconnu, et un mot courant (« fête », « atelier ») classerait beaucoup d'événements ; un mot-clé n'appartient qu'à une sous-catégorie ; un changement compte au prochain passage de l'import. Puis la section « Ajouter un mot-clé » : le champ « Nouveau mot-clé », la case « Cherché aussi dans le titre », avec un conseil sur les mots courants, et le bouton « Ajouter ».",
            mobile: "La même page sur téléphone : le lien « Retour aux catégories », le titre « Mots-clés d'import : Bal et soirée dansante », la catégorie Musique, l'état Active et sa phrase, puis le repli « Comment l'import utilise les mots-clés ? » ouvert : ses trois premières règles, dont l'exemple de « bal ».",
        },
        async play(page, context) {
            await openKeywords(page, context);
            await page.getByText("Comment l'import utilise les mots-clés ?").click();
            await rest(page);
        },
    },
    {
        name: "ajoute",
        caption: "Ajouter « Bal musette », cherché aussi dans le titre : il est enregistré aussitôt, sous la forme que l'import compare (« bal musette » : sans majuscule ni accent). La ligne de statut le dit, le nombre suit, et le champ vidé garde le focus pour le mot suivant. Chaque ligne a sa case et son bouton « Retirer », nommés avec le mot-clé.",
        alt: {
            desktop: "La page « Mots-clés d'import : Bal et soirée dansante » après l'ajout. En haut, la ligne de statut « Ajouté : « bal musette ». », puis le formulaire « Ajouter un mot-clé », son champ vide et sa case décochée. La section « Mots-clés » de la liste annonce « 12 mots-clés · 6 cherchés dans le titre », puis une ligne par mot-clé, dans l'ordre : bal, bal musette, balfolk, baltrad, electro. Chacune a une case « Cherché aussi dans le titre », cochée pour les quatre premiers, et un bouton « Retirer ».",
            mobile: "La même page sur téléphone, après l'ajout : la ligne de statut « Ajouté : « bal musette ». », le formulaire vidé, puis la section « Mots-clés », « 12 mots-clés · 6 cherchés dans le titre », et la première ligne : bal, sa case cochée.",
        },
        async play(page, context) {
            await openKeywords(page, context);
            await field(page).fill("Bal musette");
            await page.getByRole("checkbox", { name: "Cherché aussi dans le titre", exact: true }).check();
            await page.getByRole("button", { name: "Ajouter" }).click();
            await page.getByText("Ajouté : « bal musette ».").waitFor();
            await page.getByText("Ajouté : « bal musette ».").evaluate((element) => element.scrollIntoView({ block: "start" }));
            await page.evaluate(() => window.scrollBy(0, -16));
            await rest(page);
        },
    },
    {
        name: "la-liste-a-change",
        caption: "Deux onglets ouverts sur la même liste : l'un ajoute « fanfare », puis l'autre veut retirer « techno ». Sa version n'est plus celle de la liste : la demande est refusée, rien n'est écrasé. La liste est relue, avec « fanfare », et une alerte le dit en prenant le focus. Il suffit de recommencer.",
        alt: {
            desktop: "La page « Mots-clés d'import : Bal et soirée dansante » avec, au-dessus du formulaire d'ajout, une alerte rouge : « La liste a changé depuis que vous l'avez ouverte : elle a été relue. Recommencez votre modification. » La liste relue annonce « 12 mots-clés · 5 cherchés dans le titre » : bal, balfolk, baltrad, electro, puis « fanfare », ajouté depuis l'autre onglet.",
            mobile: "La même alerte sur téléphone : « La liste a changé depuis que vous l'avez ouverte : elle a été relue. Recommencez votre modification. », puis le formulaire d'ajout et le début de la liste relue : « 12 mots-clés · 5 cherchés dans le titre ».",
        },
        async play(page, context) {
            await openKeywords(page, context);
            const other = await context.newPage();
            await other.route("**/api/me", (route) => route.fulfill(json(ada)));
            await other.goto("/admin/categories/sous-categories/3");
            await field(other).fill("fanfare");
            await other.getByRole("button", { name: "Ajouter" }).click();
            await other.getByText("Ajouté : « fanfare ».").waitFor();
            await other.close();

            await page.getByRole("button", { name: "Retirer : techno" }).click();
            const alert = page.getByRole("main").getByRole("alert");
            await alert.waitFor();
            await page.getByText("fanfare", { exact: true }).waitFor();
            await alert.evaluate((element) => element.scrollIntoView({ block: "start" }));
            await page.evaluate(() => window.scrollBy(0, -16));
            await rest(page);
        },
    },
    {
        name: "autres",
        caption: "« Autres » n'a pas de mots-clés : elle reçoit les événements importés que rien d'autre ne classe. Sa page le dit, sans formulaire, et l'API refuse de lui en donner.",
        alt: "La page « Mots-clés d'import : Autres », catégorie Autres : le lien « Retour aux catégories », le repli « Comment l'import utilise les mots-clés ? », et la phrase « « Autres » reçoit les événements importés que rien d'autre ne classe : elle n'a pas de mots-clés. », sans champ ni liste.",
        async play(page, context) {
            await openKeywords(page, context, 26);
            await page.getByText("reçoit les événements importés que rien d'autre ne classe").first().waitFor();
            await rest(page);
        },
    },
];
