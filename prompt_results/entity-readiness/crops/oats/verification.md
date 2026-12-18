# Verification — oats entity-readiness audit

## Method and constraints

- **Source-first.** Current design docs (`lat.md/crops.md`, `crop-operations.md`,
  `catalog.md`, `catalog-domains.md`, `land-water.md`, `weather.md`,
  `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
  `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`,
  `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`, `state-model.md`,
  `season-workflows.md`), root `README.md` and `CHANGELOG.md` were read first. `plans/`
  and `deferred/` were not used to establish current status. No `lat.md/tests/**` was
  used for status.
- **No tests**, no test harness, no CI check, and no live model-provider call were run.
- **No fixed-seed dispatcher probe.** Runtime behaviour was **not re-probed** as
  instructed; all loop claims are static file/symbol evidence only. No claim of runtime
  success is made.
- **Prior report** in the target folder was read as a historical lead only and is
  reconciled in `findings-and-fixes.md` under "Resolved since prior audit".
- **Persona:** seed `1`, ruleset `realism_v1`, opening `standard`, 365-day horizon.
  Seed `1` / generic reference profitability is not used as evidence of oats profitability.

## Evidence classes used

| Class | Meaning | Applied to |
|---|---|---|
| source-verified | Derived directly from current `src/` or current design docs | all stage matrices, all findings |
| historical | Prior report only, not proof of current state | "Resolved since prior audit" |
| committed-artifact | Dated committed evidence, not proof of current behaviour | none relied on |
| runtime-probed | A live dispatcher run | none — prohibited |
| not re-probed | Runtime behaviour explicitly not re-tested | every dispatcher/phase path |

## Trace checks performed (source-verified)

| Check | Result |
|---|---|
| `CROP_IDS` contains `oats`; catalog file `crops/oats.json` valid and loaded | passed |
| `loadCropCatalog`/`findCropDefinition` resolve `oats` | passed (catalog loader + `crops.ts`) |
| 2.5 bu/ac seed converts at 32 lb/bu, not 56/60 default | passed (`SEED_BUSHEL_CROP.oats`, `BUSHEL_WEIGHT_POUNDS.oats = 32`, `seedRateSeedsPerAcre`) |
| `typical_final_stand_fraction = 0.85` reaches yield (whole-field + zone) | passed (`crop-completion.ts` ~1025, `crop-zone-commit.ts`, `crop-zones.ts#plantZone`) |
| `MULCH_BONUS_CROPS` includes oats and is consumed at harvest | passed (`timing-curves.ts` 1141, `crop-completion.ts` 999) |
| `straw_yielding` mints a `straw-bedding` byproduct lot with own quantity | passed (`crop-completion-harvest.ts` 574–584, 1629) |
| Nurse-crop option is a persisted companion, not a label | passed (`intercropping.ts#INTERCROP_PROFILES.oats_nurse`, `plant_intercrop`) |
| GDD 4.4/29/1100, no vernalization, day-neutral | passed (`crops/oats.json`, `crop-completion.ts#baseTempC`, `phenology.ts#stageForStandGdd`, `agronomy.ts#photoperiodResponseClassForStand`) |
| Fahrenheit degree-days scale ×1.8, no ±32 | passed (`core/units.ts#fahrenheitDaysToCelsiusDays`, `GDD_FAHRENHEIT_PER_CELSIUS_DAY = 1.8`) |
| GDD phase authority and live per-day stand tick | passed (`advanceCropStandTick` called in `crop-completion.ts` 1896 and `crop-zones.ts` 821; `advanceStandDayWithClimate` has no production caller, per prompt note) |
| `PLANTING_SLOPES.oats`, `spring_grain` calibrated window, day-120 final planting, 0.7 void, 0.8 contract fallback | passed (`timing-curves.ts` 68, 341, 962, 1033, 1111) |
| Soil-temperature gate allows early but not frozen seedbed | passed (`calibratedPlantingSoilTempGate` 4 °C for spring_grain; planting frost gates in `water-rights.ts`) |
| Small-grain Ky (overall 1.0, boot–anthesis 1.3) consumed live | passed (`yield.ts#WATER_STRESS_KY`, `etDeficitYieldFactor` in `agronomy.ts`, `waterStressKyDiagnostics` in observe/view/tool) |
| `nitrogenStressFactor` live in uptake | passed (`crop-nutrients.ts` 260) |
| 60 lb/ac N guidance is catalog-sourced, not generic MRTN | passed (`nutrient-recommendations.ts#smallGrainNitrogenRecommendation`, callers in observability + work-order tools) |
| Nutrient export scaled per bushel, capped by soil pool | passed (`crop-nutrients.ts#settleCropNutrientsAtHarvest`, `nutrient-demand.ts#cropNutrientRemovalKgHa.oats`) |
| Grain-handling profile: 14–18% / 12.5–13% / 16% / 12–13% / 32 lb/bu / mould note | passed (`grain-handling.json` oats profile) |
| Harvest moisture forecast available pre-combine in `get_field_status` | passed (`predictedHarvestMoistureFor` in `w3-read-tools.ts`, called unconditionally at `observability.ts` ~1190) |
| Combine settings, header scope, rock/crack/loss settlement wired | passed (`machinery.ts#checkMachineConfigure`, `headerCoversCrop`, `harvest.ts#combineLossFromSettings`, `crop-completion-harvest.ts` callers; `grain_header_20ft.crop_scope` includes oats) |
| Grade ladder covers emitted oat grades | passed (`grade-discounts.ts#GRADE_DISCOUNTS`: US No.1/2, high moisture, light test weight, feed, sample, sprout_damaged, heat_damaged) |
| 16% severe-moisture gate enforced at sale | passed (`markets-tool-sell-spot.ts` ~505 → `ELEVATOR_REJECTED` + `dry_batch`) |
| One price authority at every outlet; no caller price | passed (`market-sale-paths.ts#settledLotPriceCents` callers in spot, specialty, direct, logistics, contract, livestock paths) |
| Night storage rot: wet clocks, bin prep, heating, mixing, shrink, regrade, co-stored risk | passed (`market-system.ts` 528, 622–683, 755; `drying.ts#grainNightShrinkLoss`, `mycotoxinRiskIndex`, `effectiveGradeForLot`; `crop-quality.ts#grainGradeAfterStorageDays`) |
| 32 lb/bu drives mould/spoilage math | passed (`drying.ts#mycotoxinCoefficientForProfile` test-weight factor 1.6 cap; `grainHandlingCropIdFor`) |
| Bin-entry safety gate distinct from intake capacity | passed (`drying.ts#binEntryAllowed`, `storage-logistics.ts#storageCapacityAvailable`, `storageIntakeRuleReadout`) |
| Refused lot pays zero / disposal path / fallback 0.8 | passed (`settledLotPriceCents` refusal branch, `refusedSaleDisposal`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR = 0.8`) |
| Ledger, tick, scoring, invariants live | passed (`ledger.ts#postLedgerEntry`, `tick.ts#runTick`, `scoring.ts#scoreFarmRun`, `assertStateInvariants` callers in facade/tick/dispatcher/persistence) |
| Tool registry single registration, provider schemas, phase gating | passed (`TOOL_BY_NAME` duplicate throw, `get_crop_guide`/`get_field_status` registered once, phase `'*'`) |
| `get_field_status` discloses stand/soil/stress/next tools | passed (`observability.ts` 588–940, `establishmentBlockFor`) |

## Open items (source-verified)

- **OA-01 High** — food-grade oats paperwork gates inert at specialty settlement.
- **OA-02 Medium** — no co-op / CSA oats channel in `markets.json`.
- **OA-03 Medium** — Jul 5–25 harvest window advisory only.
- **OA-04..OA-07 Low** — uptake baseline 100 vs 90 ceiling; named moisture helper drift;
  dead straw-income once-key guards; provenance confidence not in crop guide.

## Severity counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | OA-01 |
| Medium | 2 | OA-02, OA-03 |
| Low | 4 | OA-04, OA-05, OA-06, OA-07 |
| **Total** | **7** | |

## Verdict rationale

**Partially functional.** No source-verified core-loop blocker, state corruption,
harness crash or money mint was found for oats; the technical loop is broadly live.
However one High compliance gap and two Medium advertised-capability/window gaps
prevent "fully functional", and the absence of a fixed-seed oats economics lane plus
the no-probe constraint make economic viability **not verifiable**. A second-season
rotation/repeatability path is not demonstrated by source alone and was not probed.
