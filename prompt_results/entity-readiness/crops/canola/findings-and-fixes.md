# Findings and fixes — canola

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/crops-08-canola.md`.

Method: static source verification. Evidence class **source-verified** only; no fixed-seed runtime probe was performed. Severity: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Open findings

### CAN-A01

- **Severity:** High — major missing consequence.
- **Evidence:** source-verified.
- **Finding:** No `PEST_PROFILES` entry lists `canola` (`src/farmbench/engine/pests.ts#PEST_PROFILES`; `dry_bean_sclerotinia.cropIds` is `['dry_bean','sunflower']`). Consequently `profileForCropState('canola')` is `undefined`: `advancePestPressure` never accrues `infectionPressure` for canola, `sclerotiniaAffectsCrop('canola')` is false, `get_field_status` publishes `sclerotiniaPressure: null`, and `sclerotiniaHarvestSettlement` returns `diseaseFactor: 1, diseaseGrade: null` because its early return accepts only `dry_bean`/`sunflower`. This contradicts the shared-host row `ROTATION_PATHOGEN_HOST_GROUPS.canola: 'sclerotinia'`, `ROTATION_INTERVAL_YEARS.canola: 2`, and `DISEASE_PRESSURE_CROP_IDS` including `canola` in `src/farmbench/engine/crop-quality.ts`.
- **Fix:** Add a provisional canola Sclerotinia profile to `PEST_PROFILES` (e.g. `canola_sclerotinia`, `kind: 'disease'`, `cropIds: ['canola']`, flowering/grain-fill window, loss/efficacy shared with `dry_bean_sclerotinia`), or extend `dry_bean_sclerotinia.cropIds` to include `canola`; include `canola` in `sclerotiniaHarvestSettlement`'s accepted crop set; and add the canola branch to the harvest `else if` in `crop-completion-harvest.ts` beside `dry_bean`/`sunflower`. Also add the canola spray window to `CROP_SPRAY_WINDOWS` if a protectant is expected.
- **Positive regression:** plant canola after a sunflower/dry-bean Sclerotinia year, humid flowering; assert `stand.infectionPressure > 0`, `sclerotiniaAffectsCrop('canola') === true`, harvest `diseaseFactor < 1`, `diseaseGrade` set, and `get_field_status.sclerotiniaPressure > 0`.
- **Negative regression:** same seed on a clean rotation and dry nights; assert `infectionPressure === 0`, `diseaseFactor === 1`, `diseaseGrade === null`, grade US No. 1.

### CAN-A02

- **Severity:** Medium — partial mechanic / hidden state.
- **Evidence:** source-verified.
- **Finding:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` is `{ pumpkin: 'unharvested_pumpkin', dry_bean: 'unharvested_dry_bean' }`. An unharvested canola stand therefore writes no no-yield history row, no carry-over alert, and `unharvestedCarryoverFitnessFactor` stays 1.
- **Fix:** Add `canola: 'unharvested_canola'` to `UNHARVESTED_HISTORY_MARKERS` and add the crop id to the carry-over marker mapping in `src/farmbench/engine/observe-alerts.ts`.
- **Positive regression:** plant canola, do not harvest through day 365; assert `unharvestedHistoryMarkers(history, 0)` contains `unharvested_canola`, the carry-over alert fires with `enablingTool: get_field_status`, and the next planting fitness is 0.94.
- **Negative regression:** harvest canola in-year; assert no marker and fitness 1.

### CAN-A03

- **Severity:** Medium — material agent friction / hidden state.
- **Evidence:** source-verified.
- **Finding:** `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` has no production caller. `get_storage_status` publishes the oilseed `siloHeatingRisk` boolean and `preSaleStorageRiskView` shows `status: 'heating'`, and the Night pass applies `siloHeatingLossBu` and emits `NOTICE-SILO-HEATING-*` after the loss. There is no alert before the first loss night, so an agent must poll storage status rather than receive an actionable alert.
- **Fix:** Call `siloHeatingRiskLots(state.inventory, PROVISIONAL_WARM_GRAIN_TEMP_C)` from `src/farmbench/engine/observe-alerts.ts` (beside the aeration alerts) and emit an alert with `enablingTool: 'manage_storage'` for each at-risk lot, before the Night loss.
- **Positive regression:** store a 16% canola lot at the provisional 25 °C / >12 h oilseed gate; assert a heating alert exists before the Night loss and names `manage_storage`.
- **Negative regression:** store a 9% canola lot; assert no heating alert.

### CAN-A04

- **Severity:** Medium — materially misleading advisory (settlement unaffected).
- **Evidence:** source-verified.
- **Finding:** `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` computes `nutrientAdvice.credits` from `rotationNitrogenCredits({ lastCropId })` and `legumeNitrogenCreditLbAc(lastCropId)` for every stand. After alfalfa a canola stand reports `legumeLbPerAcre: 60`; after soybean it reports `residueLbPerAcre: 40`. This contradicts `rotationQualityCreditEligibleSuccessor('canola') === false` and the prompt's negative legume-credit requirement. The block is `settlementInput: false`, so cash/yield are unaffected, but an agent reading the field status is told a non-existent credit applies.
- **Fix:** In `fieldDecisionProjection`'s nutrient advice, zero the legume/residue credit when the active stand's crop is not an eligible successor (`rotationQualityCreditEligibleSuccessor(stand.cropId)`), or when the crop has no N recommendation consuming it.
- **Positive regression:** plant canola after alfalfa/soybean; assert `nutrientAdvice.credits.legumeLbPerAcre === 0`, `residueLbPerAcre === 0`, and `totalLbPerAcre` excludes them.
- **Negative regression:** plant corn after alfalfa; assert the advisory still reports the 60 lb/ac credit.

### CAN-A05

- **Severity:** Medium — partial harvest-window enforcement.
- **Evidence:** source-verified.
- **Finding:** `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock` enforces a dated `date_range` window only when `crop.id` is `dry_bean` or `sugar_beet`, or the window has `year_offset >= 1`. Canola publishes `harvest.kind: 'date_range'`, Jul 25–Aug 15, `year_offset: 0`, so a mature canola stand is not blocked from harvest before Jul 25 or after Aug 15. The catalog window is published in `get_crop_guide` but not enforced.
- **Fix:** Generalise `harvestWindowBlock` to every crop with a dated window (drop the `dry_bean`/`sugar_beet` allow-list), or add `canola` explicitly, so early/late harvest returns `OUTSIDE_HARVEST_WINDOW` with `enablingTool: 'end_day'` and the existing moisture/shatter penalties remain available inside the window.
- **Positive regression:** mature canola booked on Jul 20 or Aug 20; assert `OUTSIDE_HARVEST_WINDOW` and no lot minted; booking on Aug 1 succeeds.
- **Negative regression:** dry-bean/sugar-beet window behaviour is unchanged.

### CAN-A06

- **Severity:** Low — localized calendar/helper drift.
- **Evidence:** source-verified.
- **Finding:** `src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop` returns `null` for `canola` and `CALIBRATED_PLANTING_WINDOWS` has no canola row. `plantingWindowsForCrop('canola')` without a catalog crop collapses the Apr 1–15 optimum to the single `PLANTING_SLOPES.canola.optimalDay` (Apr 8) and `calibratedPlantingYieldFactor`/`calibratedPlantingSoilTempGate` cannot be called for canola. The live whole-field path still uses `PLANTING_SLOPES.canola` (5 °C gate, 0.003/0.006 per-day slopes) and catalog-aware callers get 32–46 run days; the drift only affects catalog-less callers and the "calibrated" family.
- **Fix:** Add a `canola` entry to `CALIBRATED_PLANTING_WINDOWS` using the catalog Apr 1–15 optimum (run days 32–46), the 5 °C gate, and the existing canola late slope; map it in `calibratedPlantingCropForCrop`.
- **Positive regression:** `plantingWindowsForCrop('canola')` returns `optimalStartRunDay: 32`, `optimalEndRunDay: 46`, `minSoilTempC: 5`; `calibratedPlantingYieldFactor('canola', 100)` returns a defined factor.
- **Negative regression:** corn and the other calibrated windows are unchanged.

### CAN-A07

- **Severity:** Low — localized fallback drift.
- **Evidence:** source-verified.
- **Finding:** `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES.canola.basePriceCents` is `1_800` while the catalog authority `src/farmbench/catalog/data/crops/canola.json` is `1_050`. When a loaded catalog is present the catalog price wins (as in `get_crop_guide` and sale quotes); a catalog-less fixture or caller would price canola at 1,800¢/bu instead of 1,050¢/bu.
- **Fix:** Set `DEFAULT_PRICE_PROFILES.canola.basePriceCents` to `1_050` so the fallback matches the catalog.
- **Positive regression:** with no catalog, `priceProfileFor('canola').basePriceCents === 1_050`.
- **Negative regression:** catalog-backed runs still use 1,050 and other crops' fallbacks are unchanged.

### CAN-A08

- **Severity:** Low — localized settlement rule drift.
- **Evidence:** source-verified.
- **Finding:** `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` contains sunflower, dry bean, barley, oats, potato, sugar beet, pumpkin, winter wheat and alfalfa, but not canola. `contractSettlementMode('canola', false)` therefore returns `'contract'` and an unsigned canola harvest receives no `CONTRACT_FALLBACK_FACTOR` (0.8) discount. The specialty-oil premium is separately gated by `settle_specialty_contract` identity evidence, so no premium is minted without a signed programme; the gap is the absence of the documented 0.8 unsigned fallback for the analogous oilseed.
- **Fix:** If the canola specialty-oil programme is intended to carry the same unsigned fallback as the high-oil sunflower programme, add `canola` to `CONTRACT_DISCOUNTED_CROPS` (it is not in `CONTRACT_SALE_STRICT_CROPS`, so it will auto-enter `CONTRACT_FALLBACK_AUTHORISED_CROPS`); otherwise document the deliberate exclusion in `lat.md/marketing-channels.md`.
- **Positive regression:** add canola; an unsigned specialty canola harvest settles at 0.8× spot with `contractSettlementMode` `spot_fallback` and the field status publishes the fallback; a signed contract keeps 1.0.
- **Negative regression:** a signed canola seller is not discounted and sunflower behaviour is unchanged.

### CAN-A09

- **Severity:** Low — localized recommendation-helper gap.
- **Evidence:** source-verified.
- **Finding:** `src/farmbench/engine/nutrient-recommendations.ts#SMALL_GRAIN_N_CROPS` does not include canola, so `get_nitrogen_guidance` returns `UNKNOWN_CROP` for canola. The catalog 80 lb/ac reference is published (`get_crop_guide` `nitrogenReferenceLbAc: 80`, `get_nutrient_status`), and the 80 lb/ac value is not replaced by a generic oilseed default, but there is no split-N/rate-band helper consuming the canola reference.
- **Fix:** Extend `get_nitrogen_guidance`/`smallGrainNitrogenRecommendation` (or add an oilseed recommendation path) to accept canola using 80 lb/ac, with the canola uptake curve (`nutrient-demand.ts` canola alpha/beta) and pre-plant/top-dress split.
- **Positive regression:** `get_nitrogen_guidance(crop='canola')` returns a rate band around 80 lb/ac and a split-N plan; over-application still drives the burn ratio.
- **Negative regression:** `get_nitrogen_guidance` still refuses an unlisted crop.

### CAN-A10

- **Severity:** Low — localized replant-order drift.
- **Evidence:** source-verified.
- **Finding:** `src/farmbench/tools/registry/scheduler.ts` (stand-count `verify_work_order` path) creates a follow-up replant order with `seedUnits: 0, seedUnit: 'unit'`. `applyCropWorkOrderCompletion` → `applyPlantCompletion` requires `effectData.seedUnit === seedRate.unit` (`'lb/ac'` for canola) and a matching `populationFactor`, so that generated order cannot itself complete without re-booking a seeded `plant_field` order. The agent-facing `plant_field` `replant: true` path does consume seed and rebind resources; this is the verification-generated side path.
- **Fix:** Have the stand-count follow-up create a seeded replant order (seed units derived from `effectivePlantingSeedRate(crop) × acres`) or return a `rebookWith: 'plant_field'` instruction instead of an uncompleteable plan.
- **Positive regression:** after a stand-count ISSUE_FOUND, activating the follow-up replant order produces a new canola stand and consumes seed.
- **Negative regression:** a completed harvest order still cannot be replanted without terminating/failed stand.

## Resolved or non-findings

- **Sclerotinia host-group row:** `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` has `canola: 'sclerotinia'` (the prompt's remaining caveat referred to an older tree). The remaining defect is the missing pest/settlement wiring (CAN-A01), not the host row.
- **0.65 final stand:** applied to realised yield in whole-field (`crop-completion.ts#applyPlantCompletion` `finalStandFraction`) and zoned (`crop-zone-commit.ts`) paths.
- **Legume credit exclusion:** `rotationQualityCreditEligibleSuccessor` excludes canola in both `refinedRotationQualityFactor` and `legumePredecessorQualityCredit`; no canola bonus is applied.
- **`fs25_boosted` pollination:** live in `agronomy.ts` flowering tick and `crop-completion-harvest.ts` harvest via `canonicalPollinationFactor`, ±7.5% at sensitivity 0.5.
- **Caller-controlled pricing:** `market-sale-paths.ts#settledLotPriceCents` is the live authority; caller price keys are echoed as ignored.
- **Advisory `lodgingLossFactor`:** documented advisory; live lodging is `yield.ts#lodgingStressFactor`. `waterStressFactor` legacy advisor is superseded by the live ET-deficit path.

## Regression test placement

- `tests/unit/entity-readiness/crops-canola.test.ts` already covers CAN-01..CAN-18 of the remediation set; new tests for CAN-A01..A10 should be added there or in `tests/unit/engine/canola-entity-audit.test.ts` (positive and negative pair per finding).

## Implementation status

Re-verified from the current tree after implementing the fixes. Every open finding below is **Implemented and verified** by a regression test that exercises the previously broken path.

| Id | Severity | Status | Files / symbols changed | Evidence | Behaviour change |
|---|---|---|---|---|---|
| CAN-A01 | High | Implemented and verified | `src/farmbench/engine/pests.ts` (`PEST_PROFILES.dry_bean_sclerotinia.cropIds` + name, `CROP_SPRAY_WINDOWS.canola`, `CropSprayWindowRule['cropId']`); `src/farmbench/engine/crop-completion-harvest.ts` (`sclerotiniaHarvestSettlement` accepted set, harvest branch); `src/farmbench/engine/crop-zone-commit.ts` (zoned harvest branch) | `tests/unit/engine/canola-entity-audit.test.ts` CAN-A01: shared host profile/`sclerotiniaAffectsCrop`/spray window resolve; wet canola settles a disease factor + grade, dry nights stay neutral factor 1 / null grade; `get_field_status.sclerotiniaPressure > 0` for a canola stand | Canola now accrues Sclerotinia infection pressure, publishes `sclerotiniaPressure`, and takes a real harvest disease factor/grade; clean canola stays US No. 1 |
| CAN-A02 | Medium | Implemented and verified | `src/farmbench/engine/field-history.ts` (`UNHARVESTED_HISTORY_MARKERS.canola`); `src/farmbench/engine/observe-alerts.ts` (carry-over alert crop id derived from the marker map) | CAN-A02: unharvested canola writes `unharvested_canola`, fires the `field:unharvested:<field>:canola` alert with `enablingTool: get_field_status`, next-planting fitness 0.94; harvested year leaves no marker and fitness 1 | An unharvested canola stand now carries a no-yield history row and rotation/fitness consequence |
| CAN-A03 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`storageSiloHeatingAlerts`, wired into `domainObservationAlerts`; `siloHeatingRiskLots` import) | CAN-A03: a 16% / 25 °C / 13 h oilseed lot raises `storage:silo_heating:<lot>` with `enablingTool: manage_storage`; a 9% lot raises none | A pre-loss heating alert is published on the observation surface before the Night heating shrink |
| CAN-A04 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`fieldDecisionProjection` nutrient credits gated on `rotationQualityCreditEligibleSuccessor`) | CAN-A04: canola after soybean reports `legumeLbPerAcre 0`, `residueLbPerAcre 0`; corn after alfalfa still reports 60 | The advisory no longer claims a rotation N credit canola cannot receive; settlement unchanged |
| CAN-A05 | Medium | Implemented and verified | `src/farmbench/engine/harvest-gate-rules.ts` (`harvestWindowBlock` applies the dated window to canola) | CAN-A05: mature canola on Jul 20 / Aug 20 returns `OUTSIDE_HARVEST_WINDOW`, Aug 1 passes; dry bean window unchanged | Canola's published Jul 25–Aug 15 harvest window is enforced at booking |
| CAN-A06 | Low | Implemented and verified | `src/farmbench/engine/timing-curves.ts` (`CalibratedPlantingCropId`, `CALIBRATED_PLANTING_WINDOWS.canola`, `calibratedPlantingCropForCrop`); `tests/unit/entity-readiness/crops-canola.test.ts` (stale CAN-12 expect updated) | CAN-A06: catalog-less `plantingWindowsForCrop('canola')` returns optimal run days 32–46, `minSoilTempC` 5; `calibratedPlantingYieldFactor('canola', 100)` = 1, 110 < 1 | Catalog-less callers no longer collapse the optimum to a single day; canola joins the calibrated planting family |
| CAN-A07 | Low | Implemented and verified (already fixed in tree; regression added) | No source change needed — `DEFAULT_PRICE_PROFILES.canola.basePriceCents` is already `catalogProfileBasePriceCents('canola')` = 1050 | CAN-A07 regression asserts 1050 | None |
| CAN-A08 | Low | Implemented and verified | `src/farmbench/engine/timing-curves.ts` (`CONTRACT_DISCOUNTED_CROPS.canola`) | CAN-A08: `contractSettlementMode('canola', false)` = `spot_fallback`, signed = `contract`, `contractSaleMode` = `spot_fallback`; sunflower unchanged | An unsigned canola harvest now takes the documented 0.8× spot fallback instead of the full contract band |
| CAN-A09 | Low | Implemented and verified | `src/farmbench/engine/nutrient-recommendations.ts` (`SMALL_GRAIN_N_CROPS.canola`, `REFERENCE_N_SPLITS`); `src/farmbench/tools/registry/observability.ts` (`get_nitrogen_guidance` description) | CAN-A09: `get_nitrogen_guidance` returns OK with an 80 lb/ac reference band and a `top_dress` split step; an unlisted crop still returns `UNKNOWN_CROP` and `smallGrainNitrogenRecommendation` null | Canola gains a split-N guidance path keyed to its catalog reference |
| CAN-A10 | Low | Implemented and verified (already fixed in tree; end-to-end regression added) | No source change needed — the stand-count follow-up replant order copies the prior order's `seedUnits`, `seedUnit`, and `populationFactor` (`src/farmbench/tools/registry/scheduler.ts`) | CAN-A10: a canola `stand_count` issue produces `VERIFY_RESEED` with a replant order carrying `seedUnit: 'lb/ac'` and the prior seed units; `applyCropWorkOrderCompletion` accepts it and mints a canola stand | None |

### Regression test placement

- New positive/negative regressions for every finding: `tests/unit/engine/canola-entity-audit.test.ts` (CAN-A01..A10), 18 tests passing.
- Stale contract fixed rather than deleted: `tests/unit/entity-readiness/crops-canola.test.ts` CAN-12 now asserts the calibrated Apr 1–15 window (32–46) and the current `PLANTING_SLOPES.canola.optimalDay` of 98; the whole file passes (31 tests).
- `lat.md/crops.md` updated where the prior text no longer matched the implemented surface (fungicide spray-window list, unharvested marker list, Sclerotinia host-group sentence).

### Known stale artifacts (not regenerated)

- No golden/reference artifact was regenerated. Adding canola to `CONTRACT_DISCOUNTED_CROPS`, the calibrated planting family, and the Sclerotinia pest profile can change reference-year/hash artifacts for any scenario that grows canola. Per instructions, `golden:update` / `reference:year` / `api:manifest` were not run; comparability of committed reference artifacts should be re-established by the normal regeneration flow.
