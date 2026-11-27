# Stage 3 — Nutrition: good and bad

Checks that an 80 lb/ac N oilseed's uptake, sufficiency stress, lime pH correction and harvest export are live, and that no legume N credit reaches canola.

## Persona question

Does timed N inside the uptake curve plus lime improve canola, while over-application/stale lime/fall N on wet ground hurt it — and does a soybean predecessor give no free N?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Reference N is 80 lb/ac, not a generic oilseed default | source-verified | `catalog/data/crops/canola.json:103`; `catalog/economics.ts#nitrogenCostCentsPerAcre:123` uses `crop.nitrogen_reference_lb_ac` | Pass |
| N/P/K uptake moves via beta curve | source-verified | `engine/nutrient-demand.ts#cumulativeBetaUptake:475`, canola shapes `:45-49`, baseline `:177-183`; `engine/crop-nutrients.ts#applyCropNutrientUptake:165` | Pass |
| Sufficiency/nitrogen stress reduces daily quality | source-verified | `crop-nutrients.ts:234` `nutrientSufficiency` → `nutrientQuality` → `agronomy.ts:1302`, `phenology.ts#dailyQualityProduct:414` | Pass (via sufficiency, not the named stress helper — CAN-11) |
| Harvest export debits soil using 50 lb/bu test weight | source-verified | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`, `engine/nutrient-demand.ts#convertYieldUnits:444`, `core/units.ts#BUSHEL_WEIGHT_POUNDS:28` (canola 50 :35) | Pass |
| No automatic legume N credit | source-verified | `crop-completion.ts:771` only for cover termination (canola null); `nutrient-demand.ts#cropNitrogenFixationFraction:429` (canola 0); `nutrient-recommendations.ts#rotationNitrogenCredits:405` observation-only | Pass |
| Fall N on wet ground / denitrification / leaching priced | source-verified | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `engine/nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#nitrateCreditDecay` | Pass |
| Stale lime / salt burn / over-application priced | source-verified | `engine/soil.ts#applyLime`, `crop-nutrients.ts:246-249` burn, `soil-grading.ts#limeStalenessYieldFactor` | Pass |
| `nitrogenStressFactor` itself live | source-verified | `engine/yield.ts#nitrogenStressFactor:97`, alias `:177` — no callers | Partial (CAN-11) |

## Full trace

- **Public tool/action + schema:** `fertilise_field` (`field_work`, phase `M/A/E`) with `product_id`, `rate_lb_ac`/`rateLbPerAcre`, `nitrogen_timing`, `machine_id`/`operator`; `apply_lime`; `get_nitrogen_recommendation`/`get_soil_test_status` reads; `get_field_budget`. `dry_batch`, `manage_storage` for wet-ground timing. Schemas from `tools/input-schema-fallbacks.json` include `rateLbPerAcre`, `nitrogenTiming`, `productId`.
- **Registration/availability:** `tools/registry/field-work.ts:349` (`fertilise_field`), `:362` (`apply_lime`); single registrations with duplicate guard.
- **Handler:** work-order creation binds machine/operator or queues (`tools/registry-work-order-planting.ts` patterns); completion handler `engine/crop-operations.ts#applyFieldOperationCompletion` and `crop-completion.ts` settle nutrients.
- **Engine mutation:** `fertilizerNutrientApplication` (`engine/fertilizer.ts`) converts product rate to N/P/K; `soil.ts#applyNutrients`/`#applyLime` mutate pools; each tick `agronomy.ts:752-763` calls `applyCropNutrientUptake(amendedSoil, cropStand, cropGdd)` and writes `soilNutrientUptakeKgHa` and `nutrientQuality`; `crop-completion.ts:873-879` calls `settleCropNutrientsAtHarvest`.
- **Scheduler/Night caller:** agronomy tick `systems.ts:177`; soil N flux/mass balance in `agronomy-field-weather.ts#settleFieldWeatherAndSoil:69`.
- **Persisted state + invariants:** `field.soil.{nitrogenKgHa,nitrateNitrogenKgHa,phosphorusKgHa,potassiumKgHa,ph}`, `stand.soilNutrientUptakeKgHa`; `state/invariants.ts:89` and `invariants-extra` validate pools; fertilizer work orders cannot reserve more than available (`invariants.ts:557-562`).
- **Observation/alert:** `get_field_status` publishes soil N/P/K/pH/lime status (`observability.ts:260-272`); `get_nitrogen_recommendation` reports credits with `appliedToBand:false` (`registry/observe.ts:728-737`).
- **Ledger/NAV settlement:** fertilizer purchases post through `input-market`/ledger; N sufficiency → graded lot value → `settledLotPriceCents` → NAV inventory/receivables.
- **Exact symbols:** `catalog/data/crops/canola.json:103`; `catalog/economics.ts:123`; `engine/nutrient-demand.ts:45,177,280,429,444,475`; `engine/crop-nutrients.ts:165,234,246`; `engine/soil.ts:462,620,630,687`; `engine/crop-completion.ts:771,873`; `engine/yield.ts:97,177`; `engine/nutrient-timing.ts`.
- **Evidence class:** source-verified; no dispatcher probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Fertilizer/lime tools and reads registered; schema admits rates and timing. |
| Reachable | Pass | Cash/inventory prerequisites are ordinary input purchases; phase gates allow early N. |
| Executed | Pass | Work orders bind resources; uptake runs each tick. |
| Effective | Pass | N/P/K pools and daily quality genuinely move; no canola legume N credit. |
| Observable/recoverable | Pass | Soil pools, pH, lime status and recommendations published. |
| Settled/durable | Pass | Soil pools and harvest export persist across the year boundary. |
| Repeatable/economical | Partial | Second season sees depleted/credited soil truthfully; named `nitrogenStressFactor` remains unwired (CAN-11). |

## Stage verdict

- Technical support: **Mostly functional** — the defining no-legume-credit rule holds.
- Economic viability: **Not verifiable** — no fixed-seed canola N-response run.
