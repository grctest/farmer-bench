# Stage 09 - Harvest execution and quality grading

**Verdict: Partially functional.** The whole-field harvest grades dry beans with splits, foreign matter, shatter and nutrient export. One Medium finding: the zoned settlement - the default path - omits the Sclerotinia disease branch that the whole-field path applies (DRY-04).

## Claim under test

A real harvest needs a matched grain header on a calibrated combine with settings inside their windows. `checkMachineConfigure`, `headerCoversCrop`, `COMBINE_SETTING_WINDOWS`, `combineRotorLossPct`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome` and `rockIngestionOutcome` must be wired. Integer pound quantities, 60 lb/bu, the severe gate near 22%, grade/dockage on the lot (splits/FM), reconciled nutrient export and rollback must hold.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Header scope | Live | `grain_header_20ft` includes `dry_bean`; `headerCoversCrop` / `headerMismatchOutcome` | source-verified |
| Machine configuration | Live | `checkMachineConfigure` at configure/activation | source-verified |
| Combine settings | Live | `combineLossFromSettings` against `COMBINE_SETTING_WINDOWS`; `applyCombineLoss` Night single writer | source-verified |
| Cracked grain | Live | `crackedGrainDockPct`; > 8% cracked downgrades to `sample` | source-verified |
| Rock ingestion | Live | `rockIngestionOutcome` (25,000 c + downtime without a trap) | source-verified |
| Integer pound quantities | Live | `harvestToInventory` rounds and rejects unsafe integers; unit `lb` | source-verified |
| 60 lb/bu | Live | `grainTestWeightBand('dry_bean')` = 60, stored and graded | source-verified |
| Severe gate near 22% | Live | `cropQualityRefusal` dry_bean branch: moisture > `DRY_BEAN_SEVERE_MOISTURE_PCT` (22) -> zero payable; also a `sample` cap in `settledLotPriceCents` | source-verified |
| Splits / foreign matter | Live | `dryBeanDockCentsPerLb` (moisture/splits/FM) applied in `settledLotPriceCents`; refusal shares in `cropQualityRefusal` | source-verified |
| Grade/dockage persisted | Live | Lot grade, `harvestReport` (cracked, rotor loss, dockage) | source-verified |
| Nutrient export | Live | `settleCropNutrientsAtHarvest` net export capped by the pool | source-verified |
| Rejected work rolls back | Live | Dispatcher transaction; settlement fault recorded, no lot | source-verified |
| Sclerotinia branch (whole field) | Live | `crop-completion-harvest.ts:1029` uses `dry_bean_sclerotinia`, the dry-bean window, protectant efficacy and `sclerotiniaTimingGrade` | source-verified |
| Sclerotinia branch (zoned) | **Missing** | `settleZonedHarvest` branches only for `winter_wheat`/`barley`; dry bean gets no disease loss or timing grade (DRY-04) | source-verified |

## Finding

**DRY-04 (Medium) - zoned harvest settlement omits the Sclerotinia disease branch.** On the default zoned opening, dry bean's shared-pathogen disease loss and protectant timing grade are not priced, while the whole-field path applies them. A missed fungicide window is therefore free on the default path.

## Trace

- Whole field: `harvest_field` -> `applyCropWorkOrderCompletion` -> `applyHarvestCompletion`.
- Zoned: `applyZoneDECommit` -> `settleZonedHarvest` -> `harvestZone`.
- Persisted: inventory lot, soil, field history, harvest summary.
- Invariants: inventory id uniqueness, non-negative quantities, cash = ledger.
