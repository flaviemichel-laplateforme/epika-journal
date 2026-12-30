/** Ada, an administrator (Valbourg is an invented town): validates an organization, suspends a reported event, and finds both in the journal. */
import { ada } from "../../scenes/shared.mjs";
import { MEDIA, at } from "../demo-data.mjs";

const ADA = { kind: "administrator", id: 1, name: "Ada Lovelace" };
const GRACE = { kind: "administrator", id: 2, name: "Grace Hopper" };
const line = (kind, action, author, target, performedAt, more = {}) => ({ kind, action, author, target: target && { ...target, exists: true }, ground: null, reason: null, details: null, performedAt, ...more });

export const journey = {
    poster: 1,
    async open(page) {
        const town = {
            id: 9, name: "Ville de Valbourg", slug: "ville-de-valbourg", type: "government", registrationNumber: "21830000000012", postalCode: "83000", city: "Valbourg", status: "pending", declaredAt: at(-3, 10),
            declarant: { firstName: "Jane", lastName: "Doe", email: "jane.doe@example.com", emailVerified: true },
            reasons: [{ code: "local_authority_by_hand", label: "collectivité : toujours validée à la main, en attendant la preuve par le domaine de l'e-mail" }],
            verification: null, sameNumberHolders: [], history: [], trust: null, verified: null, origin: "epika", onlineEvents: 0, decidedAt: null, probationEndsAt: null,
        };
        const report = (id, day, sender, message) => ({ id, subject: "cancelled", subjectLabel: "Événement annulé ou reporté", message, sender, reportedAt: at(day, 9), decision: null });
        const fair = { id: 21, title: "Brocante de la Rade", status: "published", reports: [report(5, -2, "account", "La brocante est annulée : l'affiche est sur la porte."), report(7, -1, "visitor", "Il n'y a pas de brocante ce jour-là, la place est en travaux.")] };
        const journal = [
            line("import", "import_window_changed", GRACE, null, at(-2, 9), { details: { from: 90, to: 60 } }),
            line("organization", "organization_approved_automatically", { kind: "automatic", id: null, name: null }, { id: 11, label: "Théâtre du Port" }, at(-3, 10)),
            line("category", "subcategory_renamed", GRACE, { id: 12, label: "Conférence et rencontre" }, at(-5, 13), { details: { from: "Conférence" } }),
        ];
        const pending = () => fair.reports.filter(({ decision }) => decision === null);
        const reportsOf = () => ({ id: 21, title: fair.title, slug: "brocante-de-la-rade", publicationStatus: fair.status, imported: false, hasManagerToTell: true, organizationId: 13, organizationName: "Les Chineurs de la Rade", imageUrl: `${MEDIA}/marche.svg`, pendingTotal: pending().length, pending: pending(), processed: fair.reports.filter(({ decision }) => decision !== null) });
        const calm = { pausedAt: null, running: null, lastEnded: null, alert: null };

        await page.route("**/api/me", (route) => route.fulfill({ json: ada }));
        await page.route(/\/api\/me\/favorites/, (route) => route.fulfill({ json: { slugs: [], items: [], totalItems: 0, page: 1, itemsPerPage: 20 } }));
        await page.route("**/api/admin/import", (route) => route.fulfill({ json: calm }));
        await page.route("**/api/admin/dashboard", (route) =>
            route.fulfill({
                json: {
                    pendingOrganizations: town.status === "pending" ? 1 : 0, organizationsOnProbation: 3, reportedEvents: pending().length ? 1 : 0,
                    firstPendingOrganizations: town.status === "pending" ? [{ id: 9, name: town.name, waitingSince: town.declaredAt }] : [],
                    firstReportedEvents: pending().length ? [{ id: 21, title: fair.title, accounts: 1, visitors: 1, waitingSince: at(-2, 9) }] : [],
                    import: calm, onlineEventsByOrganizations: 42, onlineImportedEvents: 1280, accounts: 87, approvedOrganizations: 19, latestActions: journal.slice(0, 5),
                },
            }),
        );
        await page.route(/\/api\/admin\/journal\?/, (route) => route.fulfill({ json: { items: journal, totalItems: journal.length, page: 1, itemsPerPage: 20, administrators: [ADA, GRACE] } }));
        await page.route(/\/api\/admin\/organizations\?/, (route) => {
            const items = town.status === "pending" ? [town] : [];

            return route.fulfill({ json: { items, totalItems: items.length, page: 1, itemsPerPage: 20, counts: { pending: items.length, review: 3, suspended: 0, all: 22 } } });
        });
        await page.route(/\/api\/admin\/organizations\/9$/, (route) => route.fulfill({ json: town }));
        await page.route("**/api/admin/organizations/9/approval", (route) => {
            const now = new Date().toISOString();
            Object.assign(town, { status: "approved", reasons: [], trust: { level: "confirmed", probationEndsAt: null }, history: [{ status: "approved", reason: null, processedAt: now, automatic: false, reviewer: ADA.name }] });
            journal.unshift(line("organization", "organization_approved", ADA, { id: 9, label: town.name }, now));

            return route.fulfill({ json: town });
        });
        await page.route(/\/api\/admin\/reports\?/, (route) => {
            const items = pending().length ? [{ eventId: 21, title: fair.title, publicationStatus: fair.status, imported: false, organizationName: "Les Chineurs de la Rade", imageUrl: `${MEDIA}/marche.svg`, accounts: 1, visitors: 1, subjects: [{ subject: "cancelled", label: "Événement annulé ou reporté", reports: 2 }], oldestReportedAt: at(-2, 9) }] : [];

            return route.fulfill({ json: { items, totalItems: items.length, page: 1, itemsPerPage: 20 } });
        });
        await page.route("**/api/admin/events/21/reports", (route) => route.fulfill({ json: reportsOf() }));
        await page.route("**/api/admin/events/21/reports/retention", (route) => {
            const now = new Date().toISOString();
            const { reason } = route.request().postDataJSON();
            fair.status = "suspended";
            fair.reports.forEach((held) => (held.decision = { status: "retained", processedAt: now, moderator: ADA.name, rejectionGround: null, rejectionNote: null }));
            journal.unshift(line("report", "reports_retained", ADA, { id: 21, label: fair.title }, now, { details: { reports: 2 } }), line("event", "event_suspended", ADA, { id: 21, label: fair.title }, now, { ground: "misleading", reason }));

            return route.fulfill({ json: reportsOf() });
        });
        await page.goto("/admin");
        await page.getByRole("heading", { name: "À traiter", exact: true }).waitFor();
    },
    async play({ page, say, click, type, show, pause }) {
        await say("L'administration s'ouvre sur ce qui attend une décision.", 3);
        await say("Une mairie s'est inscrite. Une personne vérifie toujours qu'il s'agit bien d'elle.", 0.8);
        await click(page.getByRole("link", { name: /Ville de Valbourg/ }).first());
        await page.getByRole("heading", { level: 1, name: "Ville de Valbourg" }).waitFor();
        await pause(2.6);
        await click(page.getByRole("button", { name: "Valider", exact: true }));
        await pause(1.4);
        await click(page.getByRole("dialog").getByRole("button", { name: "Valider la structure" }));
        await page.getByRole("status").filter({ hasText: "est validée" }).waitFor();
        await say("Elle peut maintenant publier, et elle est prévenue par e-mail.", 3.4);
        await say("Deux personnes ont signalé un événement : on lit leurs messages.", 0.8);
        await click(page.getByRole("navigation").getByRole("link", { name: /^Signalements/ }).first());
        await page.getByRole("heading", { level: 1, name: /Signalements/ }).waitFor();
        await pause(1);
        await click(page.getByRole("link", { name: /Brocante de la Rade/ }).first());
        await page.getByRole("region", { name: "Signalements en attente" }).waitFor();
        await pause(2.6);
        await say("Suspendre demande un motif et des faits : l'organisateur les reçoit.", 0.8);
        await click(page.getByRole("button", { name: "Retenir et suspendre" }));
        const dialog = page.getByRole("dialog");
        await click(dialog.getByText("Information trompeuse ou frauduleuse", { exact: true }));
        await type(dialog.getByRole("textbox", { name: /Faits/ }), "La brocante est annulée, mais l'événement reste annoncé.", 28);
        await click(dialog.getByRole("button", { name: "Retenir et suspendre" }));
        await page.getByRole("status").filter({ hasText: "2 signalements retenus" }).waitFor();
        await pause(1.6);
        await say("Chaque décision est notée dans le journal : qui, quand et pourquoi.", 0.8);
        await click(page.getByRole("navigation").getByRole("link", { name: "Journal" }).first());
        await page.getByRole("heading", { level: 1, name: /Journal/ }).waitFor();
        await pause(4);
    },
};
