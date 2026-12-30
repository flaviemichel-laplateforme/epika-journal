/**
 * What the scenes of #92 to #93 share: fictitious people and organizations, and the account routes played by page.route,
 * as in Epika's end-to-end tests (the fake API has no account routes). The drawings come from the scenes of #84.
 */
import { PICTURES, camille, comite } from "./84.mjs";

export { camille, comite };

export const MEDIA = "https://media.epika.test/events";
export const HOUR = 3600 * 1000;
export const DAY = 24 * HOUR;

export const ada = { ...camille, id: 1, email: "ada.lovelace@example.com", firstName: "Ada", lastName: "Lovelace", roles: ["ROLE_USER", "ROLE_ADMIN"], organization: null };
export const manager = { ...camille, organization: { name: comite.name, slug: comite.slug, status: "approved" } };

/** « days » from now, at this hour (UTC): the dates stay ahead of the clock of the capture. */
export function at(days, hour = 19) {
    const moment = new Date(Date.now() + days * DAY);
    moment.setUTCHours(hour, 30, 0, 0);

    return moment.toISOString();
}

export async function pictures(page) {
    await page.route("https://media.epika.test/**", (route) =>
        route.fulfill({ contentType: "image/svg+xml", body: PICTURES[new URL(route.request().url()).pathname.split("/").pop()] ?? PICTURES["lampions.svg"] }),
    );
}

/** No caret, no hover, no focus ring left by the script in the shot. */
export async function rest(page) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
}

/** Brings an element near the top of the screen. */
export async function bring(page, locator, above = 16) {
    await locator.waitFor();
    await locator.evaluate((element, margin) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - margin), above);
    await page.mouse.move(0, 0);
}

/** The space bar (#310), under the header of a phone. */
export const spaceMenu = (page) => page.locator("[data-account-layout] > div").first().locator("button[aria-expanded]");

/** Playwright's route for the comité: its session and its organization. */
export async function logInAsManager(page, organization = {}) {
    await pictures(page);
    await page.route("**/api/me", (route) => route.fulfill({ json: manager }));
    await page.route("**/api/me/organization", (route) => route.fulfill({ json: { ...comite, ...organization } }));
}

const line = (id, title, changes = {}) => ({ id, title, slug: `evenement-${id}`, status: "published", nextOccurrenceStart: at(5), lastOccurrenceEnd: at(5, 23), occurrenceCount: 1, firstPublishedAt: at(-20), viewCount: 0, imageUrl: null, ...changes });

export const LINES = {
    ball: line(1, "Bal du village", { viewCount: 324, imageUrl: `${MEDIA}/lampions.svg` }),
    concert: line(3, "Concert de l'harmonie", { nextOccurrenceStart: at(26), lastOccurrenceEnd: at(54), occurrenceCount: 3, viewCount: 112, imageUrl: `${MEDIA}/orchestre.svg` }),
    sale: line(2, "Vide-grenier de printemps", {
        status: "draft",
        nextOccurrenceStart: at(120, 7),
        lastOccurrenceEnd: at(120, 16),
        firstPublishedAt: null,
        imageUrl: `${MEDIA}/piste.svg`,
        blockers: [{ code: "short_description", field: "shortDescription", message: "Ajoutez une description courte." }],
        publishable: false,
    }),
    bingo: line(6, "Loto des aînés", { status: "draft", nextOccurrenceStart: at(40, 13), lastOccurrenceEnd: at(40, 17), firstPublishedAt: null, blockers: [], publishable: true }),
    past: line(5, "Fête de la musique", { nextOccurrenceStart: null, lastOccurrenceEnd: "2026-06-22T01:00:00+02:00", viewCount: 451 }),
};
