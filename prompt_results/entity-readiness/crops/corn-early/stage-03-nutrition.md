# Stage 3: Nutrition — good and bad

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Fertilizer/lime/manure tools, `get_field_status`. |
| Exported schema | Nutrient amounts from rules; no caller-set yield. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `fertilizer.ts#fertilizerNutrientApplication`; `crop-nutrients.ts#applyCropNutrientUptake`; `nutrient-demand.ts#cumulativeBetaUptake#betaUptakePeak`; alias routes `corn_early` into the `corn` uptake curve. |
| Engine mutation | N/P/K pools move; grain export debits at harvest; 150 lb/ac recommendation independent of the 195 bu/ac ceiling. |
| Scheduler / Night caller | `dailyDenitrificationLossKgHa`/`nutrientMassBalance` at Night. |
| Persisted state / invariants | Soil pools persist; invariant hub validates. |
| Observation / alert | `get_field_status` publishes N stress. |
| Ledger / NAV settlement | Fertilizer/lime/manure costs post via `postLedgerEntry`. |
| Exact source symbols | `fertilizer.ts#fertilizerNutrientApplication`; `crop-nutrients.ts#applyCropNutrientUptake`; `nutrient-demand.ts#cumulativeBetaUptake`. |

## Stage-specific reality

Reference N is 150 lb/ac with no automatic credit; removal per bushel and grain export debit the soil pool at harvest. The alias routes `corn_early` into the correct `corn` uptake curve so the lower ceiling does not silently reduce the recommendation. Over-application, stale lime and fall N on wet ground lose N; the crop does not fix its own nitrogen. An `ip_corn` plan respects setbacks and stewardship records.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| N/P/K pools move via alias | `applyCropNutrientUptake`, `cumulativeBetaUptake`, alias lookup | source-verified | full |
| 150 lb/ac not reduced by ceiling | `corn_early.json:63` (`nitrogen_credit_lb_ac:null`) | source-verified | full |
| Denitrification/leaching live | `dailyDenitrificationLossKgHa`, `nutrientMassBalance` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Nutrition is live through the aliased corn uptake curve with the hybrid's own 150 lb/ac recommendation.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
