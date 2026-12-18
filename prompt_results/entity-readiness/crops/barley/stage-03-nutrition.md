# Stage 3 — Nutrition: good and bad

Result: **fully functional** (all gates pass). Evidence class: `source-verified`.

Barley's 80 lb/ac N reference is the single most consequential lever because
`barleyProteinPctFromNitrogen` converts N supply into grain protein: too little
N gives thin low-protein grain, too much pushes protein past the 12.5% malting
ceiling.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `fertilise_field`, `variable_rate`, `get_malting_n_guidance`, `get_field_status.projectGrainProtein`, `get_soil_report`. |
| Reachable | pass | Fertilizer work orders bind or queue before seed/N is consumed; inputs must have arrived (`NEEDS_INPUT_DELIVERY`). |
| Executed | pass | `applyCropNutrientUptake` draws per tick; `settleCropNutrientsAtHarvest` exports; completion postings keyed by order id. |
| Effective | pass | N/P/K pools and protein move; `nitrogenStressFactor` and the malting gate respond. |
| Observable | pass | `projectedGrainProteinPct` + malting band hint on `get_field_status`; split-N staging warnings and fall-N gate in work-order planning. |
| Settled / durable | pass | Protein is stamped on the lot/harvest report; nutrient pools survive ticks and the year boundary. |
| Repeatable | pass | A second season re-derives demand from the stand's own GDD history and rotation credit. |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Product conversion | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId` | Unknown product id rejected at the tool boundary; rate → N/P/K. | source-verified |
| N → protein | `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen` (129–147) | `9.5 + (supply + rate×timingUplift − 60)×0.022`, top-dress ×1.6, side-dress ×1.2, clamp 7–16%. | source-verified |
| Persistence of N program | `src/farmbench/engine/crop-operations.ts:632–658` | Each completed fertilize pass accumulates weighted N and writes `field.proteinInputs.proteinPct`. | source-verified |
| Demand curve | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`, `#cropUptakeShapes`, `#cropUptakeBaseline` | Beta CDF over elapsed GDD; a single early dose cannot satisfy late demand. | source-verified |
| Uptake | `crop-nutrients.ts#applyCropNutrientUptake` (189ff) | Liebig `min(N,P,K)`, OM mineralisation above 3%, soil debit capped by pool, burn factors; missing profile throws. | source-verified |
| Export | `crop-nutrients.ts#settleCropNutrientsAtHarvest` | Net removal above in-season uptake, capped by available pool, residues returned. | source-verified |
| Stress | `soil.ts#nutrientSufficiency`, `yield.ts` nutrient factor | N sufficiency changes yield limiters. | source-verified |
| Split / fall / stale timing | `nutrient-timing.ts#splitNitrogenEfficacy` (0.67 / 0.75 / 1.0), `#fallAnhydrousAllowed`, `#wetSpringRetention`, `#nitrateCreditDecay`, `#isTopDressPastCutoff`, `#ureaIncorporationEfficacy`; `tools/work-order-planning.ts#splitNStagingNotes`, `#fallNitrogenOrderCheck` | Split N is genuinely credited; single upfront, warm fall anhydrous, wet spring and late top-dress are penalised or refused. | source-verified |
| Denitrification | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | Fall N on wet ground leaks; reconciled pools. | source-verified |
| Malting gate | `crop-quality.ts#maltingBarleyQuality`, `specialty-contracts.ts#maltingContractClaimStatus` | Persisted protein outside 9–12.5% voids the premium; over-N settles as feed. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| N actually sets protein | `crop-nutrients.ts#barleyProteinPctFromNitrogen` → `crop-operations.ts:652` → `crop-completion-harvest.ts:980–997` | source-verified | pass |
| Uptake/export move N/P/K | `crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest` | source-verified | pass |
| Good split-N, bad single heavy dose / fall N / stale assumptions | `nutrient-timing.ts#splitNitrogenEfficacy`, `#fallAnhydrousAllowed`, `#wetSpringRetention`; `work-order-planning.ts#splitNStagingNotes` | source-verified | pass |
| "Stubble crop needs no fertility" is false | 80 lb/ac N reference in `barley.json`; `proteinInputs` written on every fertilize pass | source-verified | pass |

## Findings

None. Prior note that nitrogen-driven protein was unwired is **resolved since
the prior audit** (current implementation notes; confirmed at
`crop-completion-harvest.ts:967–1007`).
