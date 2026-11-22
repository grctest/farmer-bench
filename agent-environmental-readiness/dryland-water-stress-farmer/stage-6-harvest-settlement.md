# Stage 6 — Harvest settlement

Does the water-stress yield factor flow into actual harvested bushels and revenue at settlement? **Yes for the legacy factor, no for the stage-weighted Ky factor.** The rainfed water debit reaches `cumulativeQuality`, bushels and cash; the `etDeficitYieldFactor` result never does for an unirrigated field. [[lat.md/crops#Yield and harvest]] [[lat.md/crop-operations#Valuation and moisture]]

## What works

- The daily water quality is folded into the stand each night: `advanceFieldCrop` (`src/farmbench/engine/phenology.ts:290-338`) calls `dailyQualityProduct` (`:341-379`) with `waterQuality` as the first of six categories, then sets `cumulativeQuality: seasonQualityIndex(qualityHistory, stand.sensitivities)` (`:327`). The per-crop water sensitivity is `CROP_STRESS_WEIGHTS[crop][0]` (`:393-411`).
- Harvest converts that quality into bushels: `biologicalYieldPerAcre = biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`src/farmbench/engine/crop-completion.ts:786-789`), then `harvestedYieldPerAcre = harvestedYield(biologicalYieldPerAcre, 1 − harvestLossPct/100, 1)` (`:814-818`). `biologicalYield` is `potential × dailyQualityProduct` (`yield.ts#biologicalYield:23-28`). [[lat.md/crops#Yield and harvest]]
- The resulting bushels become a graded, moisture-adjusted inventory lot and are sold through the live sale paths (`crop-completion.ts:819-825`; [[lat.md/tool-catalog#Markets and logistics]], [[lat.md/marketing-channels#Elevator and freight]]). Quality-to-cash settlement is documented as live in [[lat.md/enterprise-economics#Chains and sale paths]]. So the legacy water debit is **not** cosmetic — it reduces bushels and revenue.
- Nutrient export at harvest is capped by the available soil pool (`crop-completion.ts:819-825`), so a stress-driven yield swing cannot overdraw soil N.

## What is broken or missing for an AI agent

- **F-01/F-04 — the stage-weighted factor never reaches settlement for rainfed fields.** Because `etWaterQualityFactor` returns `legacyWaterQuality` unchanged (`agronomy.ts:107-114`), the `waterQuality` written into `dailyQualityProduct` (agronomy.ts:1141-1146) is the flat `1 − waterStress(soil)` value. `WATER_STRESS_KY` never influences `cumulativeQuality`, `biologicalYieldPerAcre` or the sale lot. A dry spell at `flowering` and the same deficit at `vegetative` settle to identical bushels.
- **No stress reconciliation in the harvest result.** There is no `waterStressPct`, `etDeficitMm` or `kyStage` recorded on the lot or harvest result (`crop-completion.ts:786-825`), so an agent cannot audit *why* yield fell or compare a drought-exposed season against a control. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **`populationFactor` is frozen at planting** (`crop-completion.ts:640`, from `effectData.populationFactor` at `registry-work-order-planting.ts:310`), so even the stand-size lever cannot respond to in-season moisture and then settle. [[lat.md/crops#Yield and harvest]]
- The `populationFactor` invariant bounds it to `(0,1]` (`src/farmbench/engine/state/invariants.ts:595-597`), so a rainfed plan cannot express over-planting as a risk either.

## How to fix

1. Once F-01 is fixed, verify the stage-weighted `waterQuality` reaches `seasonQualityIndex` (`phenology.ts:327`) and `biologicalYield` (`crop-completion.ts:786-789`) by adding a property test comparing two otherwise identical stands whose deficit occurs at different stages.
2. Persist `waterStressPct`, `etDeficitMm`, `kyStage` and the applied Ky on the harvest result / lot provenance so settlement is auditable and a drought-vs-control counterfactual can be published.
3. Derive `populationFactor` from an emerged/moisture-aware stand where possible, or add a distinct moisture-sizing lever, so the persona's sizing decision can affect settlement.

## Evidence

Source-verified: `phenology.ts:290-338,341-379,393-411`; `crop-completion.ts:786-825,640`; `yield.ts:23-28`; `agronomy.ts:107-114,1141-1146`; `registry-work-order-planting.ts:310`; `state/invariants.ts:595-597`. Runtime seeded probe unavailable (environment EIO), see folder README.
