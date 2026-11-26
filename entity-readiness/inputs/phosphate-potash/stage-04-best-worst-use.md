# Stage 4 — Best and worst use — `fertilizer-p2o5 / fertilizer-k2o`

Correct P/K rates raise sufficiency; over-application triggers PK burn and runoff priced at the published 12 kg/ha P and 90 kg/ha K thresholds. Removal is ~0.40 P₂O₅ and 0.30 K₂O per corn bushel.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Runoff thresholds P 12 kg/ha, K 90 kg/ha | source-verified | PASS | src/farmbench/engine/soil.ts#PHOSPHORUS_RUNOFF_THRESHOLD_KGHA:1237, #POTASSIUM_RUNOFF_THRESHOLD_KGHA:1239 |
| `phosphorusPotassiumRunoffKgHa` live callers in nightly agronomy and observation | source-verified | PASS | src/farmbench/engine/agronomy-field-weather.ts:278; src/farmbench/engine/observe-views.ts:1734; src/farmbench/tools/registry/observability.ts:2124 |
| PK burn (trigger 25, floor 0.7, slope 0.05, min soil 1500) reaches standard settlement | source-verified | PASS | src/farmbench/engine/spatial-nutrients-spray-health.ts#PK_BURN_RATIO_TRIGGER:88, #PK_BURN_FLOOR:90; src/farmbench/engine/crop-nutrients.ts:292-302 |
| Nutrient sufficiency gates quality | source-verified | PASS | src/farmbench/engine/soil.ts#nutrientSufficiency:748; src/farmbench/engine/crop-nutrients.ts:305-319 |
| Harvest removal capped by available soil pool | source-verified | PASS | src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest:330-380 |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` accepts rate, growth stage, incorporation; P/K have no split-N or fall-N gates (those are `isNitrogen`-gated).
- **Registration/availability.** As prior stages.
- **Handler.** Order creation gates rate/expiry/acres/inventory; P/K burn accrues at settlement from soil state, not at order time.
- **Engine mutation.** `burnFactorsForSoil` returns `phosphorusBurn`/`potassiumBurn`; `applyCropNutrientUptake` multiplies quality; runoff priced in `agronomy-field-weather.ts:278`.
- **Scheduler/Night caller.** Night agronomy (`agronomy.ts`) consumes persisted P/K; harvest settlement `crop-completion.ts:1392`.
- **Persisted state/invariants.** `field.soil.P/K`, `stand.cumulativeQuality`; invariants validate pools.
- **Observation/alert.** Runoff visible in observability/observation; no dedicated P/K alert kind in `observe-alerts.ts`.
- **Ledger/NAV.** Over-application lowers grade/value at sale; runoff is a priced loss where wired.
- **Exact source symbols.** `soil.ts:1237-1247`; `spatial-nutrients-spray-health.ts:88-98`; `crop-nutrients.ts:292-319`; `agronomy-field-weather.ts:278`.
- **Evidence class.** Source-verified; no paired good/bad runtime run.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — differential burn/runoff wired; not runtime-measured.
