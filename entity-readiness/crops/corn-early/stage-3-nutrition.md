# Stage 3 — Nutrition: good and bad (`corn_early`)

**Stage verdict:** Fully functional (technical support) with one Low helper caveat (CE-10). Economic result: not verifiable.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| `corn_early` has explicit uptake shapes (same beta curve as corn) | source-verified | `engine/nutrient-demand.ts#SHARED_CORN_SHAPES:26-30`, `#SHAPES:32-35` | Pass |
| Baseline demand 258 kg N/ha, 112 P, 224 K at 200 bu/ac target; scaled by stand yield potential (195 ceiling) | source-verified | `engine/nutrient-demand.ts#UPTAKE_BASELINES:125-139`; `engine/crop-nutrients.ts#applyCropNutrientUptake:173-210` | Pass |
| `cumulativeBetaUptake` / `betaUptakePeak` distribute demand over thermal time | source-verified | `engine/nutrient-demand.ts#cumulativeBetaUptake:475`, `#betaUptakePeak:541`; `#nutrientDemandForGddInterval` used `crop-nutrients.ts:204-210` | Pass |
| `applyCropNutrientUptake` debits soil pools and returns sufficiency | source-verified | `engine/crop-nutrients.ts:165-260`; live caller `engine/agronomy.ts:752-763` | Pass |
| `settleCropNutrientsAtHarvest` removes N/P/K at harvest, capped by soil pool | source-verified | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest:290`; caller `engine/crop-completion.ts:873` | Pass |
| Low sufficiency lowers crop nutrient quality | source-verified | `engine/crop-nutrients.ts#sufficiency:188-234`; `engine/agronomy.ts:1301-1303` | Pass |
| `nitrogenStressFactor` / `soil.ts#nitrogenStress` have no live callers | source-verified | `engine/yield.ts:97`, `engine/soil.ts:741` (no callers found) | CE-10 (Low) |
| 150 lb/ac N reference is a catalog cost basis; MRTN band is the live recommendation | source-verified | `catalog/data/crops/corn_early.json:103`; `catalog/economics.ts:127-135`; `engine/nutrient-recommendations.ts#cornMRTNNitrogenBand:70`, `#cornNitrogenRecommendation:479`; tool `tools/registry/observe.ts:577, 595` | Pass (no ceiling-driven cut) |
| Fall N / wet ground denitrification and leaching reconciled | source-verified | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `engine/nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#nitrateCreditDecay` | Pass |
| `ip_corn` stewardship records survive audit but approved SKU blocks `corn_early` seed | source-verified | `engine/specialty-contracts.ts#stewardshipAudit:358`, `#postStewardshipFine:550`; CE-02 at `:772-775` | Partial (CE-02) |

## Full trace

**Public tool / action + exact schema.** `fertilise_field` (field_work, M/A/E, generated closed schema) requires `[field_id|fieldId]`, `[product_id|productId]`, `[rate_lb_ac|rateLbPerAc]` (`tools/registry.ts#REQUIRED_TOOL_ARGS:272-276`); optional `nitrogenTiming`, `incorporationPlanned`, zone scope, `spillKg`/`mixingPadContained` (`registry-work-orders.ts:600-640`). `get_corn_mrtn_n_rate_band` (observe, read-only) accepts `previousCropId` and optional `field_id` (`tools/registry/observe.ts:577-595`). `get_nitrogen_balance` (observe, read-only) accepts `fieldId`/`field_id` (`observability.ts:1263-1271`). `lime_field`/soil-amendment tools post N credits.

**Registration / availability predicate.** All registered once; `fertilise_field` is phase-gated M/A/E (`registry-work-orders.ts`), `get_*` read tools are `*`; `hasDomain` prerequisites do not gate crop nutrient tools on a fresh farm.

**Handler.** `createFertilizeWorkOrder` validates product/rate, computes credited N recommendation and warns on corn-on-corn underfeeding using `authoritativeCreditedNRecommendation` for both `corn` and `corn_early` (`registry-work-orders.ts:625-640`); posts chemical application state. `applyCropNutrientUptake` is called from `createAgronomySystem.run` (`agronomy.ts:752-763`).

**Engine mutation.** `fertilizerNutrientApplication` converts product rates to N/P/K; `applyNutrients`/`applyLime` mutate soil pools; `fallAnhydrousAllowed` and `wetSpringRetention`/`nitrateCreditDecay` reduce retained N; `dailyDenitrificationLossKgHa` and `nutrientMassBalance` reconcile losses. Uptake debits N/P/K via `applyNutrientFlux`; harvest export capped by available soil pool (`crop-completion.ts:873`).

**Scheduler / Night caller.** Agronomy slot runs every tick (`engine/tick.ts:26-41`, `agronomy.ts:629`); night closes the daily quality integral with `nutrientQuality` (`agronomy.ts:1301`, `phenology.ts:375-410`).

**Persisted state + invariants.** Soil N/P/K pools, lime status, protein inputs and stand `soilNutrientUptakeKgHa` are hashed state. `assertStateInvariants` checks non-negative nutrient pools and stand quality/sensitivities (`engine/state/invariants.ts:89`).

**Observation / alert.** `get_field_status` publishes soil N/P/K/pH/limeStatus and nutrient uptake (`observability.ts:260-272, 1549-1557`); `get_nitrogen_balance` shows nitrate/mineralization/denitrification; corn-on-corn underfeed warning names the credited rate. `get_corn_mrtn_n_rate_band` publishes 135–160 after soybean / 185–218 after corn — not the 150 catalog reference, so a `corn_early` grower must read the band rather than assume a fixed 150.

**Ledger / NAV settlement.** Fertilizer/lime purchases post expense through the work-order/material path; the N-driven quality change alters `yieldPotentialPerAcre` and lot value at harvest (`crop-completion.ts:577-603, 1152-1184`). Scoring includes soil N/P/K adjustments (`engine/scoring.ts#environmentalQualityBreakdown`).

**Exact source symbols.** `engine/nutrient-demand.ts#SHARED_CORN_SHAPES:26`, `#UPTAKE_BASELINES:125`, `#cumulativeBetaUptake:475`; `engine/crop-nutrients.ts#applyCropNutrientUptake:165`, `#settleCropNutrientsAtHarvest:290`; `engine/agronomy.ts:752, 1301`; `engine/nutrient-recommendations.ts#cornMRTNNitrogenBand:70`; `engine/soil.ts#phQualityFactor:687`, `#dailyDenitrificationLossKgHa`; `engine/specialty-contracts.ts#postStewardshipFine:550`.

**Gate assessment.** Exposed/Reachable/Executed/Effective/Observable/Settled: Pass. Repeatable: not probed. CE-10 does not block the loop; it is helper drift.
