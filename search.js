/**
 * Filters the issue cards on the home page by their visible text. The form stays hidden until this script is ready, so
 * the static journal remains fully usable when JavaScript is unavailable.
 */
const form = document.querySelector("#issue-search");
const input = document.querySelector("#issue-search-input");
const status = document.querySelector("#issue-search-status");
const empty = document.querySelector("#issue-search-empty");
const entries = [...document.querySelectorAll(".entry")];
const lots = [...document.querySelectorAll(".lot")];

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
        status.textContent =
            terms.length === 0
                ? `${entries.length} bilans disponibles.`
                : `${visibleCount} ${visibleCount === 1 ? "résultat" : "résultats"} sur ${entries.length}.`;
    }

    input.addEventListener("input", filterEntries);
    form.hidden = false;
    filterEntries();
}
