# bee-foraging-weather farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

**Lens:** Rain, wind and temperature gate bee flight and nectar collection, directly cutting honey gain.

**Verdict:** Renewed 2026-11-30: the foraging counterfactual and live `canonicalPollinationFactor` path are resolved. **5 findings remain (1 Medium, 4 Low)**: dead `pollinationForageWeather`, stale 38 C comment, bounded floors vs zero framing, non-weather honey grade, stale `agronomy.ts.new`.

Renewed 2026-11-30 by current-source trace. Findings were re-checked against current `src/` and only those still reproducing are listed as open; closed items are recorded in `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at commit `b170effb`.
- `[runtime-probed]` — pure-function probe run with `node --experimental-strip-types` against current `src/` (no live model provider, no state/artifact writes).
- `[committed-artifact]` — declared lens present in `docs/reference/scripted-year-baseline.json` (read only; not modified).

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified during this renewal.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Works | Apiary quality, treatment guard and observation surfaces expose hive state and weather constraints. |
| Stage 2 — Placement | Works | Siting and nearby bloom set the weather-exposed nectar baseline. |
| Stage 3 — Flight gating | Works-with-caveat | Flyable and non-flyable days are distinguished, with bounded floors (F3). |
| Stage 4 — Nectar collection | Works | Daily honey gain rises on optimal days and falls on cold/wet/windy days. |
| Stage 5 — Pollination overlap | Works-with-caveat | Live pollination weather flows through `canonicalPollinationFactor`; the cited helper is dead (F1,F5). |
| Stage 6 — Harvest and grade | Works-with-caveat | Weather-depressed nectar reduces extractable honey and cash; grade is not weather-driven (F4). |
| Stage 7 — Profit | Works | A fixed-seed year rewards weather-aware placement and harvest through honey cash. |

## Design docs consulted

`lat.md/weather.md#Daily weather`:7 / `#Climate regimes`:37 / `#Work windows`:49 (flight gates); `lat.md/livestock.md#Apiary`:31; `lat.md/catalog-domains.md#Operations catalogs`:33 / `#Registers and realism data`:15; `lat.md/precision-agronomy.md#Pest pressure`:41; `README.md`.

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-placement.md` — Stage 2 — Placement.
- `stage-3-flight-gating.md` — Stage 3 — Flight gating.
- `stage-4-nectar-collection.md` — Stage 4 — Nectar collection.
- `stage-5-pollination-overlap.md` — Stage 5 — Pollination overlap.
- `stage-6-harvest-and-grade.md` — Stage 6 — Harvest and grade.
- `stage-7-profit.md` — Stage 7 — Profit.
- `findings-and-fixes.md` — severity-ranked findings, exact file/symbol fixes, and re-verified resolved items.
