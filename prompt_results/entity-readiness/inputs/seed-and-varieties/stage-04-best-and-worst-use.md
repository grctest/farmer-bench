# Stage 4 — Best and worst use

## Scope

Verify good and bad use produce different outcomes: correct rate/timing/variety improves the intended variable, while over-application, stale or out-of-window use produces a documented penalty and is observable.

## Verdict

**Partially functional.** The rate, timing, frost, rotation, plow and maturity penalties are live and observable. The seed-lot staleness/quality penalty is not effective in the normal purchase-and-plant loop because of F-S1, and the out-of-band population warning does not resolve for multi-component seed rates (`cover_mix`).

## Evidence matrix

| Use | Intended outcome | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| Correct rate (seedUnits = target) | `populationFactor = 1`; full yield potential | `seedPopulationOutcome` (`registry-work-order-planting.ts:120`); `yieldPotential` (`yield.ts:19`) | source-verified | Pass |
| Under-seeding (< 100%, ≥ 20%) | Linearly reduces `populationFactor`/yield | `seedPopulationOutcome`; `yieldPotential` | source-verified | Pass |
| Under-seeding (< 20%) | Hard refusal `VALIDATION_ERROR`, no state change | `seedPopulationOutcome` refusal; `seedUnits must provide at least 20% of the target seed rate` | source-verified | Pass |
| Over-seeding (> 100%) | `populationFactor` capped at 1 (no yield gain); full seed cost paid; band warning | `Math.min(1, seedUnits/targetUnits)`; `populationWarning` | source-verified | Pass (waste is real; warning misses `cover_mix`) |
| Wrong variety for season/frost | Lower `expectedYieldFactor` in ranking; lower `yieldPotentialPerAcre`; GDD target changes | `rankVarieties`/`rankCatalogVarieties`; `varietyYieldFactor`; `clampVarietyGddTarget` | source-verified | Pass |
| Cold seedbed | `predictedSeedQuality` falls; zero quality refuses with `COLD_SEEDBED_ZERO_YIELD` | `plantingSeedbedAssessment`; `germinationFactor` | source-verified | Pass |
| Out-of-window planting | Warning `outside_catalog_window`; slope-based `plantingFitness`; late planting `void_uninsured` ×0.7 | `outsideCatalogWindowWarning`; `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`; `FINAL_PLANTING_VOID_FACTOR` | source-verified | Pass |
| Frost-risk planting | `FROST_RISK` requires override; override can fail the stand | `plantingFrostAssessment`; `plantingFrostStandFails` | source-verified | Pass |
| Stale / low-germination / untested farm-saved seed | `seedLotEstablishmentFactor` (germination, vigor, purity, storage, age, 0.8× untested saved) | `crop-completion.ts:226`; called at `:873` / `crop-zone-commit.ts:1182` | source-verified | **Fail** in the live path (F-S1) |
| Post-root-crop without till | Hard refusal `PLOW_REQUIRED` | `registry-work-order-planting.ts:1524` | source-verified | Pass |
| Rotation violation (strict policy) | `ROTATION_REJECTED` with alternative crop / wait year | `rotationAcceptance`; `:1560` | source-verified | Pass |
| Continuous corn | `continuousCornYieldFactor` 5–15% ceiling | `yield.ts#continuousCornFactorForHistory` | source-verified | Pass |
| Wrong plate/meter/setup | Establishment penalty (and `PLATE_MISMATCH`/`METER_MISMATCH` for base name mismatch) | `plateMeterEstablishmentFactor`; `registry-work-order-planting.ts:1310-1350` | source-verified | Pass |
| Observable | Warnings returned in `plant_field` data; factors in `get_field_status` | `registry-work-order-planting.ts` result `warnings`; `establishmentBlockFor` (`w3-read-tools.ts:85`) | source-verified | Pass |

## Trace

- The correct-use yield chain is `seedUnits` → `populationFactor` → `yieldPotential` → `cropStand.yieldPotentialPerAcre` → biological yield → harvest settlement. `varietyYieldFactor` multiplies the same potential; `varietyGddTarget` changes thermal time to maturity; `resolveVarietyTraits` reweights water/pest sensitivities.
- The worst-use penalties are explicit and observable:
  - below 20% of the catalog rate → refusal (`VALIDATION_ERROR`, field `seedUnits`), no order created;
  - over-seed → `populationFactor` is capped at 1 and `populationWarning` is emitted when `effectiveSeedsPerAcre` (via `seedRateSeedsPerAcre`) is outside `seedPopulationBandFor(crop.id)`; extra seed is still consumed and expensed;
  - late planting → `plantingFitness` from the calibrated date slope plus `FINAL_PLANTING_VOID_FACTOR` (0.7) after the published final date; the tool rejects a caller `finalPlantingOverride`;
  - cold seedbed → `predictedSeedQuality` degrades; a zero value refuses the booking;
  - frost → `FROST_RISK` gate; a caller `forecastMinC` cannot clear it (ignored and reported).
- **Seed-lot staleness** is the one documented quality penalty that does not land in the live path: `seedLotEstablishmentFactor` is read at completion from `state.inventory`, but the lot has already been reduced/filtered by `consumeSeedInventoryForPlantOrder` (or is never referenced at all if the caller did not name `seedLotId`). See F-S1.
- `populationWarning` is computed even when the caller over-seeds, but `effectiveSeedsPerAcre` uses `seedRateSeedsPerAcre(crop.id, {...seedRate, quantity: seedUnits/acres})` without a component; for `cover_mix` (three component rates) the seed-count metadata lookup is `undefined`, so no warning is produced even at 2× the blend target.

## Findings touching this stage

- F-S1 (High) — seed-lot quality/staleness penalty is dead in the live purchase-and-plant path.
- F-S3 (Medium) — zoned target population is not persisted, so the emerged baseline and thin-stand comparison start null until the first agronomy tick.
- (Observation only) multi-component `cover_mix` out-of-band population warning returns `null`.

