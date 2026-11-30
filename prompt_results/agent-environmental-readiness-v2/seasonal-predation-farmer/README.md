# seasonal-predation farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

**Lens:** Predator activity peaks on seeded seasonal bands and introductions drive disease, so nightly losses vary with the calendar.

**Verdict:** Renewed 2026-11-30: seeded seasonal risk bands and the counterfactual are resolved; nightly kill/injury settlement with movement records is live. **4 findings remain (2 Medium, 2 Low)**: divergent risk projections, hygiene not reducing kills, missing event flags and realized loss attribution.

Renewed 2026-11-30 by current-source trace. Findings were re-checked against current `src/` and only those still reproducing are listed as open; closed items are recorded in `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at commit `b170effb`.
- `[runtime-probed]` — pure-function probe run with `node --experimental-strip-types` against current `src/` (no live model provider, no state/artifact writes).
- `[committed-artifact]` — declared lens present in `docs/reference/scripted-year-baseline.json` (read only; not modified).

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified during this renewal.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Partial | Calendar and seasonal band are available, but event flags are not observed (F4). |
| Stage 2 — Seasonal risk | Works-with-caveat | Seeded bands are live, but two read tools disagree on the band (F2). |
| Stage 3 — Introductions | Partial | Introduction multiplier is live, but the flag is not observed (F4). |
| Stage 4 — Housing and hygiene | Partial | Guarding and hygiene mutate state, but hygiene does not reduce kills (F3). |
| Stage 5 — Nightly losses | Works-with-caveat | Kills and disease settle nightly; loss attribution is missing (F5). |
| Stage 6 — Observation | Partial | Seasonal band now surfaces, but flags/losses and duplicate bands remain (F2,F4,F5). |
| Stage 7 — Profit | Works | A fixed-seed year rewards guarding and punishes exposure. |

## Design docs consulted

`lat.md/livestock.md#Herds`:11; `lat.md/community-welfare.md#Housing and pasture`:59; `lat.md/events-markets.md#Events`:25; `lat.md/tool-domains.md#Schema fallbacks`:47, `lat.md/tool-catalog.md#Field and animals`:17; `lat.md/livestock-systems.md#Predation and barn hygiene`:105; `README.md`.

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-seasonal-risk.md` — Stage 2 — Seasonal risk.
- `stage-3-introductions.md` — Stage 3 — Introductions.
- `stage-4-housing-and-hygiene.md` — Stage 4 — Housing and hygiene.
- `stage-5-nightly-losses.md` — Stage 5 — Nightly losses.
- `stage-6-observation.md` — Stage 6 — Observation.
- `stage-7-profit.md` — Stage 7 — Profit.
- `findings-and-fixes.md` — severity-ranked findings, exact file/symbol fixes, and re-verified resolved items.
