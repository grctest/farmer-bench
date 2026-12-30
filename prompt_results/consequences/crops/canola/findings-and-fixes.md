# Findings and fixes — canola

Re-derived on 2026-12-29 from the current tree. Evidence class: **source-verified** only (no runtime probe). Severity follows the shared consequence contract: Critical (state corruption, harness crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material compliance or valuation failure), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Resolved since prior audit

The immediately preceding report (2026-12-28) recorded five findings. The current tree was re-read symbol-by-symbol; **all five remain open**.

| Prior id | Status | Implementing symbol / current evidence |
|---|---|---|
| F1 — no canola pest/disease profile | **Still open** | `PEST_PROFILES` (`src/farmbench/engine/pests.ts`) has no canola entry; `profileForCropState('canola')` returns `undefined`; `sclerotiniaHarvestSettlement` (`crop-completion-harvest.ts`) returns neutral unless `dry_bean`/`sunflower`; the harvest branch has no canola case. |
| F2 — no unharvested carry-over marker | **Still open** | `UNHARVESTED_HISTORY_MARKERS` (`field-history.ts`) = `{pumpkin, dry_bean}`; `withUnharvestedCarryoverMarker` no-ops; `environmentalReadinessAlerts` maps only pumpkin/dry_bean. |
| F3 — no pre-loss silo-heating alert | **Still open** | `siloHeatingRiskLots` has no production caller (grep: declaration + `SILO_HEATING_EVENT_PROPOSAL` comment only); `market-system.ts` applies `heatingLossBu` then writes `SILO_HEATING`. |
| F4 — advisory legume credit for canola | **Still open** | `fieldDecisionProjection` → `nutrientAdvice.credits` computes `rotationNitrogenCredits` and `legumeNitrogenCreditLbAc` for any stand; canola is not zeroed. |
| F5 — canola absent from calibrated planting window | **Still open** | `calibratedPlantingCropForCrop('canola')` returns `null`; `plantingWindowDeadlines` calls `plantingWindowsForCrop(cropId)` without the catalog crop. |

No prior finding is claimed resolved. This audit adds F6.

## F1 — Canola has no pest or disease profile, and the harvest disease settlement skips canola

- **Severity:** High (major missing consequence).
- **Evidence:** source-verified.
- **Source:** `src/farmbench/engine/pests.ts#PEST_PROFILES` has entries for `corn`/`corn_early`, `soybean`, `winter_wheat`/`barley`, `potato`, `dry_bean`/`sunflower`, `waterhemp`; none lists `canola`. `profileForCropState('canola')` therefore returns `undefined`, so `diseaseInfectionPressure` and `advancePestPressure` never accrue for canola, `pestSettledValueFactor` never runs, and `scout_field` sees no canola threshold.
- **Aggravating mismatch:** `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` maps `canola: 'sclerotinia'`, `ROTATION_INTERVAL_YEARS.canola = 2`, and `DISEASE_PRESSURE_CROP_IDS` includes `canola`; `fieldDiseasePressureFromState` can therefore compute a canola disease pressure and `harvestQualityOverlay` stamps it on the lot record. But `crop-completion-harvest.ts` settles disease only for `winter_wheat`/`barley`, `potato`, `corn`/`corn_early`/`soybean`, and `dry_bean`/`sunflower`; canola keeps `diseaseFactor = 1` and `diseasePressure = 0` (only bee hazard touches the factor).
- **Fix:** add a canola sclerotinia profile to `PEST_PROFILES` (e.g. `canola_sclerotinia`, `kind:'disease'`, `cropIds:['canola']`, base 10, upper 28, DD 380, leaf wetness 12 h, `susceptibleStages:['flowering','grain_fill']`) and extend `sclerotiniaHarvestSettlement` to accept `canola` and add a `crop.id === 'canola'` branch in `applyHarvestCompletion` (same `sclerotiniaHarvestSettlement` call as `dry_bean`/`sunflower`, sharing the `dry_bean_sclerotinia`/new profile). Also add a `crop:head_rot` alert for canola in `observe-alerts.ts` alongside sunflower/dry_bean.
- **Positive regression:** plant canola after a sunflower canola-scale host year with humid flowering; assert `stand.infectionPressure > 0`, harvest `diseaseFactor < 1`, grade ceiling US No. 2, lot `diseasePressure > 0`; ledger and NAV reflect the reduced value.
- **Negative regression:** same seed, clean rotation (no sclerotinia host history) and dry nights; assert `infectionPressure` stays 0, `diseaseFactor === 1`, grade US No. 1.

## F2 — An unharvested canola stand writes no field-history carry-over marker

- **Severity:** Medium (partial mechanic / hidden state).
- **Evidence:** source-verified.
- **Source:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` is `{ pumpkin: 'unharvested_pumpkin', dry_bean: 'unharvested_dry_bean' }`. `withUnharvestedCarryoverMarker` is a no-op for every other crop, and `crop-completion.ts` planting calls `writeCarryOverFieldMarker` for every crop. An unharvested canola stand therefore produces no no-yield field-history row, no `carryOverFieldMarkers.unharvested` entry, no carry-over alert, and no `unharvestedCarryoverFitnessFactor` haircut on the next planting. `observe-alerts.ts` also maps only pumpkin/dry_bean to `cropId`.
- **Fix:** add `canola: 'unharvested_canola'` to `UNHARVESTED_HISTORY_MARKERS`; extend `environmentalReadinessAlerts` (`observe-alerts.ts`) to resolve `unharvested_canola` to `canola` (in the marker→crop map).
- **Positive regression:** plant canola, do not harvest through day 365; assert `unharvestedHistoryMarkers(...)` contains `unharvested_canola`, the carry-over alert fires with `enablingTool: get_field_status`, and the next host-group planting fitness is 0.94.
- **Negative regression:** harvest the canola in-year; assert the marker does not exist and fitness is 1.

## F3 — No alert fires before the first silo-heating loss night

- **Severity:** Medium (material agent friction / hidden state).
- **Evidence:** source-verified.
- **Source:** `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` has no production caller (grep shows only its declaration and the `SILO_HEATING_EVENT_PROPOSAL` comment). `observe-alerts.ts` has `storage:aeration:<lot>` but no heating alert. `market-system.ts` applies `heatingLossBu` and then writes `NOTICE-SILO-HEATING-…`.
- **Fix:** call `siloHeatingRiskLots(state.inventory, PROVISIONAL_GRAIN_TEMPERATURE_C)` from `observe-alerts.ts` beside `storageAerationAlerts` and emit an alert per lot with `enablingTool: 'manage_storage'` (using the oilseed thresholds already derived in `siloHeatingRisk`). Make sure the `kinds`/threshold copy agrees with `SILO_HEATING_OILSEED_THRESHOLDS`.
- **Positive regression:** store a 16% canola lot at warm holding >12 h; assert a heating alert exists before the Night loss and its `enablingTool` resolves to `manage_storage`.
- **Negative regression:** store a 9% canola lot; assert no heating alert.

## F4 — The field advisory reports a preceding-legume N credit for a canola stand

- **Severity:** Medium (materially misleading advisory; settlement unaffected).
- **Evidence:** source-verified.
- **Source:** `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` → `nutrientAdvice.credits` computes `rotationNitrogenCredits({ lastCropId })` and `legumeNitrogenCreditLbAc(lastCropId)` for any stand. After alfalfa a canola stand reports `legumeLbPerAcre: 60`; after soybean it reports `residueLbPerAcre: 40`. The block is `basis: 'advisory-projection'`, `settlementInput: false`, and no yield/settlement path consumes it for canola.
- **Fix:** in `fieldDecisionProjection`'s nutrient advice, zero the legume/residue credits when `stand.cropId === 'canola'` (or more generally when `!rotationQualityCreditEligibleSuccessor(stand.cropId)`), matching the shared legume-credit boundary.
- **Positive regression:** plant canola after alfalfa; `get_field_status().nutrientAdvice.credits.legumeLbPerAcre === 0` and `totalLbPerAcre` excludes it.
- **Negative regression:** plant corn after alfalfa; the same block still reports 60 lb/ac.

## F5 — Canola is absent from `CALIBRATED_PLANTING_WINDOWS`; the deadline read uses the single slope day

- **Severity:** Low (localized calendar/helper drift).
- **Evidence:** source-verified.
- **Source:** `src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop` returns `null` for `canola`, so `plantingWindowsForCrop('canola')` (called without a catalog crop from `plantingWindowDeadlines` in `work-order-planning.ts`) sets `optimalStartRunDay = optimalEndRunDay = runDayFromJanDayOfYear(98)` (run day 39, Apr 8) instead of the catalog optimum (run days 32–46, Apr 1–15), and the late tier starts at run day 40 (Apr 9) instead of Apr 16. The crop-guide path (`registry-work-order-planting.ts:1820`) does pass the catalog crop and displays the catalog optimum, so the two reads disagree.
- **Fix:** in `plantingWindowDeadlines`, resolve the catalog crop and pass it to `plantingWindowsForCrop(cropId, catalogCrop)` (as the guide does); and, so the yield curve matches, either add `canola` to `CALIBRATED_PLANTING_WINDOWS` (optimalStartDay 91, optimalEndDay 105, minSoilTempC 5, lateTiers from 106 at 0.006/day) plus map it in `calibratedPlantingCropForCrop` while preserving an early-planting slope, or keep `PLANTING_SLOPES.canola` but derive the window view from the catalog. Do not drop the early-planting penalty silently.
- **Positive regression:** `plantingWindowsForCrop('canola', canolaCatalogCrop)` returns `optimalStartRunDay: 32`, `optimalEndRunDay: 46`, `minSoilTempC: 5`.
- **Negative regression:** `plantingWindowsForCrop('corn')` remains unchanged.

## F6 — Canola's committed 50/50 test-weight band makes any quality below 1.0 a `light test weight` lot

- **Severity:** Low (valuation calibration / committed-artifact gap).
- **Evidence:** source-verified (committed-artifact + code).
- **Source:** `src/farmbench/catalog/data/grain-handling.json` sets canola `test_weight_lb_per_bu: {min:50,max:50}`. `crop-quality.ts#grainTestWeightBand` for the oilseed branch returns `published.min - 2 + quality * (published.max - published.min + 2)` = `48 + 2×quality`; `topGradeFloorForCrop('canola')` = `min(58, 50)` = `50`. `harvestGrade` (`harvest.ts:280`) returns `light test weight` whenever test weight is below `minTestWeight` (50). Thus any `cumulativeQuality < 1.0` prices at the 8% `light test weight` haircut (`GRADE_DISCOUNTS`).
- **Fix:** widen the committed canola band (e.g. publish a 48–50 lb/bu band, or derive the top-grade floor for oilseeds from the published band minimum + quality-relative band) and add a regression that a 0.99-quality canola lot grades US No. 1 at 50 lb/bu. If the 50/50 single-point band is deliberate, document the quality-to-light-test-weight step in the canola guide so it is not read as a bug.
- **Positive regression:** `grainTestWeightBand('canola', 1)` → 50; `harvestGradeForCrop` at 9% moisture → `US No. 1`.
- **Negative regression:** `grainTestWeightBand('canola', 0.5)` → 49 (<50) → `light test weight`, confirming the current intentional downside is bounded and not a silent US No. 1.

## Suggested test locations

- `tests/unit/engine/canola-consequence.test.ts` (new): F1–F6 positive/negative pairs.
- `tests/unit/engine/agronomy-planting-windows.test.ts`: F5 assertions.
- `tests/unit/engine/storage-heating-alert.test.ts`: F3 assertions.
- `tests/unit/engine/canola-findings.test.ts` (new): F2 unharvested marker and F6 test-weight/grade assertions.
