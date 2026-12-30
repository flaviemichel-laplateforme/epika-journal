/**
 * Filters the issue cards on the home page by their visible text, and orders them: by lot, as written in the page, or
 * the most recent first, in one list. The date is the one written on each card (« 20/12/2026 »).
 * The form stays hidden until this script is ready, so the static journal remains fully usable when JavaScript is
 * unavailable.
 */
const form = document.querySelector("#issue-search");
const input = document.querySelector("#issue-search-input");
const status = document.querySelector("#issue-search-status");
const empty = document.querySelector("#issue-search-empty");
const entries = [...document.querySelectorAll(".entry")];
const lots = [...document.querySelectorAll(".lot")];
const sortButtons = [...document.querySelectorAll("[data-sort]")];
const SORT_KEY = "epika-journal-sort";

if (form && input && status && empty && entries.length > 0) {
    const normalize = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");

    function filterEntries() {
        const terms = normalize(input.value.trim()).split(/\s+/).filter(Boolean);
        let visibleCount = 0;

        entries.forEach((entry) => {
            const text = normalize(entry.textContent ?? "");
            const matches = terms.every((term) => text.includes(term));
            entry.hidden = !matches;
            if (matches) {
                visibleCount += 1;
            }
        });

        lots.forEach((lot) => {
            lot.hidden = lot.querySelector(".entry:not([hidden])") === null;
        });

        empty.hidden = visibleCount !== 0;
        const order = recent.isConnected ? ", du plus récent au plus ancien" : "";
        status.textContent =
            terms.length === 0
                ? `${entries.length} bilans disponibles${order}.`
                : `${visibleCount} ${visibleCount === 1 ? "résultat" : "résultats"} sur ${entries.length}${order}.`;
    }

    // The one list of the « most recent » order. It counts as a lot, so an empty search hides it too.
    const recent = document.createElement("div");
    recent.className = "lot";
    recent.innerHTML = '<h3>Du plus récent au plus ancien</h3><ul class="entries"></ul>';
    const recentList = recent.querySelector("ul");
    const homes = entries.map((entry) => entry.parentElement);
    lots.push(recent);

    /** « 20/12/2026 » as « 20261220 »: compared as text. The same day, the highest issue number first. */
    const dayOf = (entry) => (entry.textContent.match(/(\d{2})\/(\d{2})\/(\d{4})/) ?? []).slice(1).reverse().join("");
    const numberOf = (entry) => Number(entry.querySelector(".num")?.textContent.match(/\d+/)?.[0] ?? 0);
    const newestFirst = [...entries].sort((one, other) => dayOf(other).localeCompare(dayOf(one)) || numberOf(other) - numberOf(one));

    function sortEntries(order) {
        if (order === "recent") {
            recentList.append(...newestFirst);
            empty.after(recent);
        } else {
            // Back to its lot, in the order of the page.
            entries.forEach((entry, index) => homes[index].append(entry));
            recent.remove();
        }
        sortButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.sort === order)));
        filterEntries();
    }

    sortButtons.forEach((button) =>
        button.addEventListener("click", () => {
            sortEntries(button.dataset.sort);
            // Kept while the tab is open: back from a page, the list is in the order it was left in.
            try {
                sessionStorage.setItem(SORT_KEY, button.dataset.sort);
            } catch {}
        }),
    );

    input.addEventListener("input", filterEntries);
    form.hidden = false;
    let kept = null;
    try {
        kept = sessionStorage.getItem(SORT_KEY);
    } catch {}
    sortEntries(kept === "recent" ? "recent" : "lots");
}
