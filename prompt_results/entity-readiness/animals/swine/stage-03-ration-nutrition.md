# Stage 3 — Ration and nutrition (the missing soy trap)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding SW-05 (wean-weight figure drift).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Four required components incl. soy-meal; silage substitute only | `engine/livestock-ration.ts:84-87` | source-verified |
| Missing component cuts completeness/multiplier | `evaluateRation` `livestock-ration.ts:194`, `:271-282` | source-verified |
| `heatIntakeFactor` depresses intake | `livestock-ration.ts:800`, caller `livestock-tick.ts:236` | source-verified |
| 2.5 kg feed / 0.85 kg gain / FCR 3.0 arithmetic | `catalog/data/animals/animals.json`, `engine/livestock-growth.ts:75-86` | source-verified |
| `COLOSTRUM_WINDOW_DAYS` gates piglet survival | `engine/livestock-nutrition.ts` | source-verified |

## Full trace

- **Public tool/schema:** `manage_livestock action=feed` with component lots; `get_livestock_guide`.
- **Registration/availability:** feed tools require owned herd + inventory lots.
- **Handler:** `evaluateRation` (`:194`) flags missing protein/mineral; `assessFeedHazard` handles stale mineral/mycotoxin (`livestock-ration.ts:313`).
- **Engine mutation:** intake multiplier → gain and health at tick; colostrum stamp → piglet survival.
- **Scheduler/Night:** nightly intake via `advanceHerdForTick` (`runTick`, `engine/tick.ts:80`).
- **Persisted state/invariants:** feed reserves, ration stamps, piglet health; `state/invariants.ts:104`.
- **Observation/alert:** feed-gap and heat alerts in `engine/observe-alerts.ts`.
- **Ledger/NAV:** purchased soy-meal debits cash; gain raises herd value in `scoring.ts`.
- **Exact symbols:** `SPECIES_RATIONS` `livestock-ration.ts:57/:84`; `evaluateRation` `:194`; `COLOSTRUM_WINDOW_DAYS` `livestock-nutrition.ts`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

"Corn without soy" penalty live (pass). Heat intake consumed (pass). Water matters (pass). 7 kg is a curve weight while the enforced wean gate is 2.45 kg (SW-05); silage-only protein flagged (pass).
