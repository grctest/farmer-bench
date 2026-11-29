# Stage 3: Nutrition — good and bad

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Fertilizer/lime/manure tools and `get_field_status`. |
| Exported schema | Nutrient amounts from rules; no caller-set yield effect. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `fertilizer.ts#fertilizerNutrientApplication`; `crop-nutrients.ts#applyCropNutrientUptake`; `nutrient-demand.ts#cumulativeBetaUptake#betaUptakePeak`. |
| Engine mutation | N/P/K pools move; `settleCropNutrientsAtHarvest` debits grain export; `nitrogenStressFactor` responds to sufficiency. |
| Scheduler / Night caller | `dailyDenitrificationLossKgHa`/`nutrientMassBalance` at Night for fall N on wet ground. |
| Persisted state / invariants | Soil nutrient pools persist; invariant hub validates. |
| Observation / alert | `get_field_status` publishes N stress and next enabling tool. |
| Ledger / NAV settlement | Fertilizer/lime/manure costs post via `postLedgerEntry`. |
| Exact source symbols | `fertilizer.ts#fertilizerNutrientApplication`; `crop-nutrients.ts#applyCropNutrientUptake`; `nutrient-demand.ts#cumulativeBetaUptake`. |

## Stage-specific reality

Corn's 148 lb/ac N reference (no automatic credit) and ~0.90/0.40/0.30 removal per bushel are applied through the live uptake path; grain export debits the soil pool at harvest. Split/timed N inside the uptake curve and lime pH correction improve sufficiency, while over-application, stale lime and fall N on wet ground lose N through denitrification/leaching. Corn does not fix its own nitrogen.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| N/P/K pools really move | `fertilizerNutrientApplication`, `applyCropNutrientUptake`, `cumulativeBetaUptake` | source-verified | full |
| Grain export debits soil | `settleCropNutrientsAtHarvest` | source-verified | full |
| Denitrification/leaching live | `dailyDenitrificationLossKgHa`, `nutrientMassBalance` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Nutrition mechanics are live and settle against persisted soil state.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
