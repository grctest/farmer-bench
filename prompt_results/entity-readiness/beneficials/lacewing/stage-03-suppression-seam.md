# Stage 3 - Suppression math and the live seam

Scope: does the lacewing release actually reach settlement, or only an advisory view?

Scenario: `beneficial-02-lacewing`, ruleset `realism_v1`, F-001 40 acres soybean, release day 140, horizon 365. Not run.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `beneficialSuppression` is defined and exported in `src/farmbench/engine/beneficials.ts` | source-verified | Pass |
| Reachable | `cropRelevantBeneficialSuppression` filters to crop-relevant guilds and narrows by the pressure actually present | source-verified | Pass |
| Executed | `src/farmbench/engine/agronomy.ts#fieldPestSuppression` is called from `createAgronomySystem` ~line 1715 and feeds the `beneficialFactor` parameter of `fieldPestQuality` | source-verified | Pass |
| Effective | `fieldPestQuality#withBeneficials` multiplies pest loss by the factor; the result enters the daily quality history and `seasonQualityIndex` -> `cumulativeQuality` -> harvest `biologicalYield` | source-verified | Pass (math), unproven at runtime |
| Observable | `beneficialFieldFactor` is the scout/view read only; it is not the settlement path | source-verified | Pass |
| Settled | Efficacy is the published provisional band; `provenanceId` is returned by the release tool | source-verified | Pass with BEN-W14 |
| Floor | `Math.max(MIN_SUPPRESSION, round((1 - efficacy) * 1000) / 1000)` -> `max(0.4, 0.7) = 0.7` for lacewing | source-verified | Pass |

## Complete trace

| Field | Reading |
|---|---|
| Tool / schema | `release_beneficials`; read-side `scout_field` publishes the view |
| Registration / availability | registry entry once; M/A/E; no state predicate |
| Handler | `release_beneficials.invoke` -> `releaseBeneficials`; `scout_field` reads `beneficialFieldFactor` for its advisory quality |
| Engine mutation | `releaseBeneficials` appends `BeneficialRelease` to `FieldState.beneficials` |
| Scheduler / Night caller | `createAgronomySystem` (`src/farmbench/engine/agronomy.ts`) runs every tick through `runTick`; at the settlement call it computes `fieldPestSuppression(field, cropId, completedClock, pestProfileIdsForPressure(...))` and passes it as `beneficialFactor` to `fieldPestQuality`, then `advanceFieldCrop` persists `pestQuality` into the stand's daily quality record at Night |
| Persisted state / invariants | `CropStand.qualityHistory` / `qualityAccumulator` / `cumulativeQuality`; `FieldState.beneficials`; invariants in stage 2 |
| Observation | `activeBeneficialReleaseView` (advisory-labelled in the field projection); `catalogues.beneficials` |
| Ledger / NAV settlement | release cost is expensed in stage 2; the biological effect settles only through `cumulativeQuality` at harvest (`biologicalYield`, `grainTestWeightBand`, `harvestTestWeightLbPerBu`) |
| Exact source symbols | `beneficialSuppression`, `cropRelevantBeneficialSuppression`, `cropRelevantPestIds`, `fieldPestSuppression`, `fieldPestQuality`, `pestProfileIdsForPressure`, `advanceFieldCrop`, `advanceCropStandTick`, `dailyQualityProduct`, `seasonQualityIndex`, `biologicalYield`, `beneficialFieldFactor` |
| Evidence class | source-verified; no runtime probe |

## The chain, step by step

1. `beneficialSuppression(field, pestId, clock)` keeps only active releases whose profile targets `pestId`, takes the strongest efficacy and returns `max(0.4, 1 - efficacy)`. For one lacewing release against `soybean_aphid` or `corn_rootworm`: `max(0.4, 0.7) = 0.7`. No release or no targeting release: exactly 1.
2. `cropRelevantBeneficialSuppression(field, cropId, clock, activePestIds)` intersects the crop's published pest ids (`cropRelevantPestIds(PEST_PROFILES)`) with the pressure-derived ids and takes the minimum factor across them. A lacewing release on soybean during a vegetative stage with insect pressure present yields `min(0.7, 1, ...) = 0.7` (aphid targeted, other guilds 1).
3. `fieldPestSuppression` is a thin crop/clock normaliser over that call.
4. `fieldPestQuality(...)` applies `withBeneficials(q) = max(0, 1 - (1 - q) * beneficialFactor)` after the pest-quality floor and before disease/wildlife. With the soybean aphid floor 0.8: `1 - 0.2 × 0.7 = 0.86` versus 0.8 without the release.
5. `advanceCropStandTick` folds `pestQuality` into the daily quality product (`CROP_STRESS_WEIGHTS.soybean[3] = 0.22`, corn `0.15`) and `seasonQualityIndex` computes the season geometric mean -> `cumulativeQuality`.
6. Harvest settlement uses `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` and the same cumulative quality for test weight/grade bands. The incremental `biologicalYieldPerAcre` accumulator is not the harvest authority.

`beneficialFieldFactor` is used only by `scout_field`'s advisory quality (with the selected profile id) and by `activeBeneficialReleaseView` (with the release profile's first target). It never enters harvest settlement.

## Findings

- **BEN-W3 (Low)** - the release view and the release tool report a first-target potential factor rather than the settlement factor (which is pressure- and stage-narrowed); the view's doc comment claims it is the settlement factor. Fix: derive the published value from `fieldPestSuppression` with the settlement pressure list, or rename it and publish its advisory basis.
- **BEN-W11 (Low)** - `lat.md/precision-agronomy.md` credits `beneficialFieldFactor` with scaling pest damage in `fieldPestQuality`; the live caller is `fieldPestSuppression` -> `cropRelevantBeneficialSuppression`. Fix the doc, not the code.

## Verdict

Suppression maths and the live seam: **Pass on the settlement path** (source-verified chain from profile to `cumulativeQuality`), **Partial on disclosure** (BEN-W3). The stale `beneficialFieldFactor` documentation is a Low finding, not a reason to pass or fail the loop. No suppression was measured at runtime.
