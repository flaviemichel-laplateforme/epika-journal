/**
 * The fictitious events of the videos: invented organizers, real towns of the Var, and drawings instead of photos (this
 * site is public). The three drawings of the scenes of #84, and four more made here.
 */
import { PICTURES as DRAWINGS } from "../scenes/84.mjs";

const HOUR = 3600 * 1000;
export const MEDIA = "https://media.epika.test/events";

const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">${body}</svg>`;

function market() {
    const stall = (x, colour) =>
        `<rect x="${x}" y="560" width="340" height="230" fill="#8d6e63"/>` +
        Array.from({ length: 6 }, (_, index) => `<path d="M${x - 20 + index * 63.5} 400 h63.5 v120 q-31.7 40 -63.5 0 z" fill="${index % 2 ? "#fffaf0" : colour}"/>`).join("") +
        Array.from({ length: 6 }, (_, index) => `<circle cx="${x + 40 + index * 52}" cy="545" r="26" fill="${["#e63946", "#f4a261", "#8ab17d"][index % 3]}"/>`).join("");
    return svg(`<rect width="1600" height="1000" fill="#bde0fe"/><circle cx="1340" cy="170" r="80" fill="#ffd166"/><path d="M0 520 Q400 300 800 480 T1600 420 V1000 H0z" fill="#a3b18a"/>
<rect y="780" width="1600" height="220" fill="#e6ccb2"/>${stall(120, "#e76f51")}${stall(630, "#2a9d8f")}${stall(1140, "#e9c46a")}`);
}

function trail() {
    const runner = (x, y, colour) => `<circle cx="${x}" cy="${y - 120}" r="26" fill="#3d2b1f"/><path d="M${x} ${y - 94} l-12 70 l-40 60 M${x - 12} ${y - 24} l50 30 l-8 50 M${x - 2} ${y - 80} l44 30 M${x - 4} ${y - 78} l-44 26" stroke="#3d2b1f" stroke-width="16" fill="none" stroke-linecap="round"/><rect x="${x - 26}" y="${y - 96}" width="40" height="66" rx="16" fill="${colour}"/>`;
    return svg(`<rect width="1600" height="1000" fill="#cdeafe"/><polygon points="0,620 380,240 700,560 1040,180 1600,640 1600,1000 0,1000" fill="#6b9080"/><polygon points="1040,180 940,292 1040,340 1130,262" fill="#fff"/>
<path d="M0 760 Q500 620 900 760 T1600 700 V1000 H0z" fill="#a4c3b2"/><path d="M0 900 Q600 760 1600 880" stroke="#e6ccb2" stroke-width="70" fill="none"/>${runner(520, 840, "#e76f51")}${runner(760, 830, "#14213d")}${runner(1000, 838, "#e9c46a")}`);
}

function gallery() {
    const frame = (x, art) => `<rect x="${x}" y="230" width="330" height="400" fill="#5b3a29"/><rect x="${x + 24}" y="254" width="282" height="352" fill="#fdf6ec"/>${art}`;
    return svg(`<rect width="1600" height="1000" fill="#ede0d4"/><rect y="800" width="1600" height="200" fill="#b08968"/>
${frame(150, '<circle cx="315" cy="400" r="84" fill="#e76f51"/><path d="M174 540 q140 -110 282 0 v66 h-282z" fill="#2a9d8f"/>')}
${frame(635, '<path d="M659 606 l120 -210 l90 130 l50 -70 l22 150z" fill="#264653"/><circle cx="860" cy="330" r="38" fill="#e9c46a"/>')}
${frame(1120, '<rect x="1180" y="320" width="120" height="120" fill="#e9c46a"/><rect x="1260" y="400" width="130" height="150" fill="#9b2c3a" opacity=".8"/>')}
<circle cx="720" cy="650" r="34" fill="#3d2b1f"/><rect x="676" y="690" width="88" height="200" rx="34" fill="#14213d"/><circle cx="850" cy="690" r="28" fill="#3d2b1f"/><rect x="814" y="722" width="72" height="168" rx="28" fill="#e76f51"/>`);
}

function pottery() {
    return svg(`<rect width="1600" height="1000" fill="#f5ebe0"/><rect y="700" width="1600" height="300" fill="#a98467"/><rect x="100" y="180" width="1400" height="24" fill="#8d6e63"/>
${[200, 470, 1050, 1310].map((x, index) => `<path d="M${x} 180 q-46 -70 10 -120 h60 q56 50 10 120z" fill="${["#2a9d8f", "#e9c46a", "#e76f51", "#264653"][index]}"/>`).join("")}
<ellipse cx="800" cy="730" rx="270" ry="46" fill="#5b3a29"/><path d="M650 716 q-90 -180 60 -290 q90 30 180 0 q150 110 60 290z" fill="#c8794f"/><ellipse cx="800" cy="428" rx="92" ry="22" fill="#8a4b2d"/>
<path d="M440 640 q120 -60 214 -20" stroke="#e0ac85" stroke-width="58" stroke-linecap="round" fill="none"/><path d="M1160 640 q-120 -60 -214 -20" stroke="#e0ac85" stroke-width="58" stroke-linecap="round" fill="none"/>`);
}

export const PICTURES = { ...DRAWINGS, "marche.svg": market(), "course.svg": trail(), "exposition.svg": gallery(), "poterie.svg": pottery() };

const CATEGORIES = {
    musique: ["Musique", [["concert", "Concert"], ["bal-et-soiree-dansante", "Bal et soirée dansante"]]],
    sport: ["Sport", [["course-et-randonnee", "Course et randonnée"]]],
    "culture-et-patrimoine": ["Culture et patrimoine", [["exposition", "Exposition"], ["atelier-creatif", "Atelier créatif"]]],
    "marches-et-vide-greniers": ["Marchés et vide-greniers", [["marche", "Marché"], ["vide-grenier", "Vide-grenier"]]],
};
export const categories = Object.entries(CATEGORIES).map(([slug, [label, subcategories]]) => ({ slug, label, subcategories: subcategories.map(([slug, label]) => ({ slug, label })) }));

/** « days » from now at this hour of Paris in winter, as an ISO date. */
export function at(days, hour, minute = 0) {
    const moment = new Date(Date.now() + days * 24 * HOUR);
    moment.setUTCHours(hour - 1, minute, 0, 0);

    return moment.toISOString();
}

const event = (slug, title, organizerName, city, distanceKm, [day, hour, length], price, [categorySlug, subcategorySlug], picture, shortDescription) => {
    const [categoryLabel, subcategories] = CATEGORIES[categorySlug];

    return {
        slug, title, organizerName, city, distanceKm,
        start: at(day, hour),
        end: at(day, hour + length),
        otherDates: 0,
        cancelled: false,
        free: price === 0,
        priceKnown: true,
        price: price.toFixed(2),
        categorySlug, categoryLabel, subcategorySlug,
        subcategoryLabel: subcategories.find(([each]) => each === subcategorySlug)[1],
        photoUrl: `${MEDIA}/${picture}.svg`,
        shortDescription,
    };
};

export const events = [
    event("marche-des-producteurs", "Marché des producteurs", "Les Halles du Port", "Toulon", 0.6, [3, 9, 4], 0, ["marches-et-vide-greniers", "marche"], "marche", "Fruits, légumes, miel et fromages, avec les producteurs du Var."),
    event("concert-de-l-harmonie", "Concert de l'harmonie", "Harmonie du Faron", "Toulon", 1.2, [3, 20, 2], 0, ["musique", "concert"], "orchestre", "Musiques de films et grands airs, par quarante musiciens amateurs."),
    event("initiation-a-la-poterie", "Initiation à la poterie", "Atelier de la Terre", "Toulon", 1.8, [4, 14, 3], 25, ["culture-et-patrimoine", "atelier-creatif"], "poterie", "Trois heures au tour, et vous repartez avec votre bol."),
    event("lumieres-de-la-rade", "Lumières de la rade", "Collectif des Peintres du Port", "La Seyne-sur-Mer", 5.4, [3, 10, 8], 0, ["culture-et-patrimoine", "exposition"], "exposition", "Trente toiles sur la mer et ceux qui y travaillent."),
    event("trail-du-coudon", "Trail du Coudon", "Les Foulées du Coudon", "La Valette-du-Var", 6.1, [4, 9, 4], 12, ["sport", "course-et-randonnee"], "course", "Douze kilomètres entre pins et falaises, ouverts à tous."),
    event("bal-du-village", "Bal du village", "Comité des fêtes du village", "La Farlède", 9.7, [4, 20, 5], 0, ["musique", "bal-et-soiree-dansante"], "lampions", "Grand bal sur la place, avec un orchestre et une buvette."),
    event("soiree-valse-et-rock", "Soirée valse et rock", "Les Pas du Mourillon", "Hyères", 16.8, [9, 19, 4], 8, ["musique", "bal-et-soiree-dansante"], "piste", "Une heure d'initiation, puis la piste est à vous."),
];
events[1].otherDates = 2;
// As the API answers: by date.
events.sort((one, other) => one.start.localeCompare(other.start));

const DETAILS = {
    "concert-de-l-harmonie": {
        description: "L'Harmonie du Faron ouvre sa saison avec un concert tout public : musiques de films, valses et chansons françaises, par quarante musiciens amateurs.\n\nLes enfants sont les bienvenus. Le concert dure deux heures, avec un entracte.",
        venue: { name: "Salle du Port", address: "Quai de la Rade", postalCode: "83000", city: "Toulon", latitude: 43.12, longitude: 5.93 },
        programSteps: [
            { label: "Ouverture des portes", startsAt: at(3, 19, 30) },
            { label: "Première partie : musiques de films", startsAt: at(3, 20) },
            { label: "Seconde partie : valses et chansons", startsAt: at(3, 21, 15) },
        ],
        practicalInfo: { accessibility: "Salle de plain-pied, places réservées aux fauteuils roulants.", parkingAccess: "Parking du port à 200 mètres.", catering: "Buvette à l'entracte." },
    },
};

/** The page of an event, in the shape of GET /api/events/{slug} (docs/public-pages.md of Epika). */
export function pageOf(slug) {
    const card = events.find((each) => each.slug === slug);
    if (card === undefined) {
        return null;
    }
    const nextOccurrences = Array.from({ length: card.otherDates + 1 }, (_, index) => ({
        id: 100 + index,
        start: new Date(Date.parse(card.start) + index * 7 * 24 * HOUR).toISOString(),
        end: new Date(Date.parse(card.end) + index * 7 * 24 * HOUR).toISOString(),
    }));

    return {
        slug, title: card.title, shortDescription: card.shortDescription, description: card.shortDescription, calendarText: card.shortDescription,
        organizer: { name: card.organizerName, slug: "organisateur" },
        firstStart: card.start, lastEnd: nextOccurrences.at(-1).end, nextOccurrences, upcomingOccurrences: nextOccurrences.length, past: false,
        venue: { city: card.city }, programSteps: [], practicalInfo: {},
        free: card.free, priceKnown: true, price: card.price,
        bookingMode: "external_link", bookingUrl: "https://billetterie.example.org/", full: false, cancelled: false,
        subcategories: [{ label: card.subcategoryLabel, slug: card.subcategorySlug, categoryLabel: card.categoryLabel, categorySlug: card.categorySlug, primary: true }],
        photos: [{ url: card.photoUrl, credit: card.organizerName }],
        ...DETAILS[slug],
    };
}
