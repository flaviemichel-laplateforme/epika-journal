/**
 * The fake API of the videos: node tools/videos/demo-api.mjs (port 4010, instead of Epika's e2e/mock-api.mjs). It
 * answers what the Next.js server asks (home, search, page of an event), with the events of demo-data.mjs. The account,
 * organizer and administration routes are called by the browser: each journey plays them itself.
 */
import { createServer } from "node:http";
import { categories, events, pageOf } from "./demo-data.mjs";

const PORT = 4010;

const TOWNS = [
    { city: "Toulon", postcode: "83000", departmentCode: "83", departmentName: "Var" },
    { city: "Toulouse", postcode: "31000", departmentCode: "31", departmentName: "Haute-Garonne" },
];

function search(query) {
    const city = query.get("city");
    const wanted = (name) => query.getAll(`${name}[]`);
    const known = [...categories, ...categories.flatMap(({ subcategories }) => subcategories)];
    const applied = (name) => known.filter(({ slug }) => wanted(name).includes(slug)).map(({ slug, label }) => ({ slug, label }));
    const items = events
        .filter((event) => query.get("free") !== "true" || event.free)
        .filter((event) => wanted("categories").length === 0 || wanted("categories").includes(event.categorySlug))
        .filter((event) => wanted("subcategories").length === 0 || wanted("subcategories").includes(event.subcategorySlug));

    return {
        items, totalItems: items.length, page: 1, itemsPerPage: 20, widened: false, notEnoughWithinMaxRadius: false,
        categories: applied("categories"), subcategories: applied("subcategories"),
        ...(city ? { radiusKm: Number(query.get("radius") ?? 20) } : {}),
    };
}

createServer((request, response) => {
    const url = new URL(request.url, `http://127.0.0.1:${PORT}`);
    const json = (status, body) => {
        response.writeHead(status, { "Content-Type": status >= 400 ? "application/problem+json" : "application/json" });
        response.end(JSON.stringify(body));
    };
    const [, slug, sub] = /^\/api\/events\/([^/]+)(?:\/(\w+))?$/.exec(url.pathname) ?? [];
    if (slug && sub === "views") {
        response.writeHead(204);

        return response.end();
    }
    if (slug) {
        const page = pageOf(slug);
        if (page === null) {
            return json(404, { status: 404 });
        }

        return json(200, sub === "occurrences" ? { items: page.nextOccurrences, totalItems: page.nextOccurrences.length, page: 1, itemsPerPage: 10 } : page);
    }
    switch (url.pathname) {
        case "/api/search/events":
            return json(200, search(url.searchParams));
        case "/api/home":
            return json(200, { items: events.slice(0, 6), scope: "national" });
        case "/api/categories":
            return json(200, categories);
        case "/api/geo/communes":
            return json(200, { items: TOWNS.filter(({ city }) => city.toLowerCase().startsWith((url.searchParams.get("q") ?? "").toLowerCase())) });
        case "/api/me":
        case "/api/token/refresh":
            return json(401, { status: 401 });
        default:
            return json(404, { status: 404 });
    }
}).listen(PORT, "127.0.0.1", () => console.log(`Demo API on http://127.0.0.1:${PORT}`));
