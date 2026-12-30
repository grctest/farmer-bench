# Verification

Re-verified from source on 2026-12-29. No tests, lint, typecheck, `lat check`,
full check chain, live provider or fixed-seed dispatcher probe were run. The
report therefore contains **source-verified** and **committed-artifact**
evidence only; no claim is labelled **runtime-probed**.

Run identity for every check below: seed `1`, ruleset `standard`, observability
`full`, livestock detail `herd`, perturbation `baseline`, difficulty
`standard`, stance `pragmatist`, 365-day default horizon, **730 days for every
year-boundary and harvest claim**, realism repeats at seeds `2`/`3` and
`realism_v1` for winter survival.

## 1. Source anchor resolution

Every anchor named in the prompt was resolved in the current tree; each file
exists, the symbol is exported where required, and each has a caller or live
engine use.

| Anchor | File | Symbol | Caller / live use |
|---|---|---|---|
| `src/farmbench/catalog/data/crops/winter_wheat.json` | yes | n/a | catalog data (GDD 0/25/1650, vernalization_included, 80 bu/ac, 600 c/bu, 90 lb N, flags) |
| `src/farmbench/catalog/crops.ts#loadCropCatalog` | yes | yes | catalog load path |
| `#findCropDefinition` | yes | yes | crop lookup |
| `#STORAGE_SENSITIVE_CROP_IDS` | yes | yes | mirrors wheat `storage_sensitive` flag |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | catalog id guard |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | planting rate (1.35M seeds/ac) |
| `src/farmbench/engine/scenario.ts#buildStartingState` | yes | yes | opening scenario (F-001, 40 ac) |
| `src/farmbench/engine/phenology.ts#createCropStand` | yes | yes | plant completion / zoned plant |
| `#gddForDay` | yes | yes | daily thermal time |
| `#stageForGdd` | yes | yes | stage ladder |
| `#stageForStandGdd` | yes | yes | vernalization gate |
| `#vernalizationProgress` | yes | yes | chill fraction |
| `#vernalizationSatisfied` | yes | yes | 600 h gate |
| `#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | 600 |
| `#advanceStandDayWithClimate` | yes | yes | climate integration |
| `#effectiveGddForDay` | yes | yes | vernalization/photoperiod/solar GDD |
| `#predictedFloweringDayFor` | yes | yes | flowering projection (F2) |
| `#photoperiodFactor` | yes | yes | winter wheat long-day class |
| `#solarGddModifier` | yes | yes | solar GDD |
| `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` | yes | yes | planting window warning |
| `#plantingWindowDeadlines` | yes | yes | deadline wall |
| `#outsideCatalogWindowWarning` | yes | yes | late-plant warning |
| `#plantingFrostStandFails` | yes | yes | frost stand at booking |
| `src/farmbench/tools/registry-work-order-planting.ts` | yes | n/a | plant handler |
| `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | optimum Sep 10 (DOY 253), late slope |
| `#plantingDateYieldFactor` | yes | yes | planting-date yield factor |
| `#CALIBRATED_PLANTING_WINDOWS` | yes | yes | calibrated tiers |
| `#calibratedPlantingCropForCrop` | yes | yes | wheat mapping |
| `#soilTemperatureGate` | yes | yes | 4 °C wheat seedbed gate |
| `#FINAL_PLANTING_DAYS` | yes | yes | final plant day |
| `#finalPlantingCoverage` | yes | yes | coverage |
| `#FINAL_PLANTING_VOID_FACTOR` | yes | yes | void factor |
| `#crustingEmergenceLossFraction` | yes | yes | crusting loss |
| `#replantTriggered` | yes | yes | replant trigger |
| `#replantEconomics` | yes | yes | replant economics |
| `#frostKillFactor` | yes | yes | hardened slope 12 °C (F7) |
| `#floweringHeatYieldFactor` | yes | yes | anthesis heat |
| `#MULCH_BONUS_CROPS` | yes | yes | mulch bonus |
| `#contractSettlementMode` | yes | yes | contract vs 0.8 spot fallback |
| `#CONTRACT_FALLBACK_FACTOR` | yes | yes | 0.8 |
| `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` | yes | yes | scheduler tick |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | phase tick choke point |
| `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | yes | yes | small_grain boot_anthesis 1.3 |
| `#waterStressFactor` | yes | yes | legacy advisory (no live caller) |
| `#nitrogenStressFactor` | yes | yes | N stress |
| `#diseaseSeverityYieldFactor` | yes | yes | disease loss |
| `#hailDamageFactor` | yes | yes | hail loss |
| `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | field status readout |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | agronomy night tick |
| `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | uptake curve |
| `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | rotation factor (`sorghum_small_grain`) |
| `#specialtyCropEconomicsBand` | yes | yes | advisory band |
| `#donAdjustedMycotoxinRisk` | yes | yes | DON risk |
| `#germinationDecayPctPer30Days` | yes | yes | storage decay |
| `src/farmbench/engine/pests.ts#advancePestPressure` | yes | yes | agronomy pressure |
| `#diseaseInfectionPressure` | yes | yes | infection pressure |
| `#sclerotiniaDiseasePressure` | yes | yes | dry bean / sunflower |
| `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` | yes | yes | soil flux |
| `#advanceWeedSeedbank` | yes | yes | seedbank |
| `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank` | yes | yes | field status / spray advice |
| `src/farmbench/engine/agronomy.ts#weededRecently` | yes | yes | weed control gate |
| `src/farmbench/engine/soil-grading.ts#compactionUplift` | yes | yes | wet tillage compaction |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | work-order settlement |
| `src/farmbench/engine/crop-completion-harvest.ts` | yes | n/a | harvest settlement (F3) |
| `src/farmbench/engine/harvest.ts#harvestToInventory` | yes | yes | lot mint choke point |
| `#combineLossFromSettings` | yes | yes | combine loss |
| `#rockIngestionOutcome` | yes | yes | rock damage |
| `#drydownMoisture` | yes | yes | moisture drydown |
| `#moistureDiscountCents` | yes | yes | moisture discount |
| `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | harvest moisture |
| `#moistureCoupledHarvestLossPct` | yes | yes | moisture-coupled loss |
| `src/farmbench/engine/timing-curves.ts#shatterLossFactor` | yes | yes | harvest delay shatter |
| `#lodgingLossFactor` | yes | yes | advisory (no live caller) |
| `src/farmbench/engine/drying.ts#estimateDrying` | yes | yes | drying/aeration |
| `#safeStorageMoisture` | yes | yes | safe moisture |
| `#mycotoxinRiskIndex` | yes | yes | toxin risk |
| `#grainNightShrinkLoss` | yes | yes | nightly shrink |
| `#binEntryAllowed` | yes | yes | entry safety |
| `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | mixing spoilage |
| `#siloHeatingRisk` | yes | yes | heating risk |
| `#advanceWetHoldingClocks` | yes | yes | wet-holding clock |
| `#binSpoilageLossBu` | yes | yes | spoilage |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` | yes | yes | drying regrade |
| `#grainGradeAfterStorageDays` | yes | yes | storage regrade |
| `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` | yes | yes | grade pricing (`sample` 0.15, `sprout_damaged` 0.25) |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | every sale outlet |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | elevator settlement |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation tick |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | double-entry posting |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | NAV |
| `#scoreFarmRun` | yes | yes | run score |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | tick invariants |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | tool registration |
| `#exportToolSchemas` | yes | yes | provider schemas |

Additional anchors verified directly for this crop:
`src/farmbench/engine/phenology.ts#stageHoldForStand`,
`src/farmbench/engine/agronomy.ts#chillingHoursSincePlanting`,
`src/farmbench/engine/chill-photoperiod.ts#nightChillHoursForSoilTemp`,
`src/farmbench/tools/harvest-gates.ts#harvestWindowBlock`,
`#harvestHorizonDaysForCrop`,
`src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays`,
`#HARVEST_HORIZON_REQUIREMENTS`,
`src/farmbench/engine/crop-completion.ts#fungicideSprayedAtHead`,
`src/farmbench/engine/crop-quality.ts#cropQualityRefusal`,
`#settlementGradeCapForLot`, `#fusariumTimingAdjustment`,
`src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`,
`src/farmbench/engine/observe-alerts.ts` (flowering heat, standing shatter,
infection, spray windows), `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`,
`src/farmbench/engine/crop-kill-gates.ts#frostKillGate`.

## 2. Prompt arithmetic discrepancy (source-verified)

`CROP_YEAR_MONTHS = [3,4,5,6,7,8,9,10,11,12,1,2]` (`core/calendar.ts`).
`runDayFromCalendarDate(7, 5) = 127` and `runDayFromCalendarDate(7, 20) = 142`.
`cropCalendarWindow(winter_wheat.harvest.window, year_offset=1)` yields
`startDay = 127`, `endDay = 142 + 365 = 507`.
`harvestWindowBlock` computes `startOrdinal = 365 + 127 = 492` and
`endOrdinal = 507`, so the first-year harvest window is absolute days
**492–507**, not 551–566 (that range is the January-based DOY of Jul 5–20).
The central invariant holds: harvest is in absolute year 1 (>365) and
`requiredHarvestHorizonDays('winter_wheat', 1)` is published as 730.

## 3. Year-boundary (Day 365) source assertions

- `advancePhase` rolls `{yearIndex: y, day: 365, phase: night}` to
  `{yearIndex: y+1, day: 1, phase: morning}` with no crop-state mutation.
- `advanceCropStandTick` derives the next yearIndex from the previous history
  record (`previous.yearIndex + (previous.day === 365 ? 1 : 0)`), so a stand
  planted in year 0 survives into year 1 with its `stage`, `gddAccrued`,
  `cumulativeQuality`, `vernalizationHours` and `qualityHistory` intact.
- No `day === 365` branch clears an annual `cropStand`; the only annual-clearing
  paths are harvest completion and `terminate_crop`.
- `assertCropStands` accepts `plantingDay` 1..365 and any non-negative
  `plantingYear`, so a persisted year-0 stand in year 1 is invariant-valid.
- `writeCarryOverFieldMarker` calls `withUnharvestedCarryoverMarker` for
  `cropId`; `UNHARVESTED_HISTORY_MARKERS` excludes `winter_wheat`, so the call
  is a no-op for this crop and cannot create/erase a marker (F6).
- `vernalizationHours` is only ever raised (monotone; `advanceCropStandTick`
  rejects a negative delta). It is never reset at rollover.
- `grainGradeAfterStorageDays` compares `storedYearIndex * 365 + storedDay`
  with `clock.yearIndex * 365 + clock.day`, so lot condition survives the
  boundary.
- `computeNav` values a live annual stand through `growingCropValueCents` (0 for
  a failed stand) and values inventory lots; nothing in the boundary path
  re-posts or drops a ledger entry.
- Committed artifact: `tests/unit/wheat-730d-replay.test.ts` pins the horizon
  guard (730), the year-0 `OUTSIDE_HARVEST_WINDOW` refusal with no lot/cash/
  ledger movement, and a year-1 boundary snapshot identity (stand, chill,
  seedbank, lots, ledger count/hash, cash) that is byte-identical across
  repeated hashes and a JSON reload. It was not re-executed.
- Committed artifact: `docs/reference/consequence-wheat-730d-baseline.json`
  (seed 1, standard, 730 days) records the same boundary and horizon contract.
  It is a declared baseline contract, not a runtime trace, and was not
  re-executed.
- **Non-reset conclusion:** source-verified that the stand, chill hours, failed
  stage, seedbank, compaction, pathogen pressure, lots and ledger persist across
  Day 365.

## 4. 730-day assertions

| Assertion | Result | Evidence |
|---|---|---|
| `requiredHarvestHorizonDays('winter_wheat', 1)` is 730 | pass | source-verified (`run-config.ts`) |
| Harvest window opens at absolute day 492 and closes 507 | pass | source-verified arithmetic |
| A 365-day run refuses the year-1 window, minting no grain/straw | pass | source-verified + committed test |
| A harvested year-1 lot exists once with grade/moisture/quality and a paired straw lot | pass (source path) | `applyHarvestCompletion` → `harvestToInventory`; `postHarvestLedger` |
| A failed stand cannot be harvested (`CROP_FAILED` / stage !== mature) and mints no lot | pass | `createHarvestWorkOrder` + `applyHarvestCompletion` |
| A year-0 stand still exists in year 1 and can be harvested in the 730-day window | pass | source-derived (no reset) |
| A **second** winter-wheat season planted in year 1 is harvestable in year 2 | **fail** | `harvestWindowBlock` pins offset to absolute year 1 — F1 |
| The Feekes head spray can be recognised for a year-1 harvest | **fail** | `headingOrdinal` is not offset to the harvest year — F2 |
| An unharvested wheat leaves a carry-over marker | **fail** | `UNHARVESTED_HISTORY_MARKERS` excludes wheat — F6 |

## 5. Cross-cutting probes (not executed)

Reviewed by source only; no dispatcher probe is claimed:

- Snapshot diff immediately before/after Day 365: source-verified path; no
  runtime probe.
- Warm-autumn control where vernalization never completes: gate is live
  (`stageForStandGdd`, `stageHoldForStand`, `quarterlyCropGdd`); default
  weather reachability was not probed.
- Grain-only vs grain-plus-straw settlement: the straw lot is minted only when
  `recoveredStrawKg > 0` from `crop.flags.includes('straw_yielding')`; it is
  appended as a separate `straw-bedding` lot and carries no grain value
  (`postHarvestLedger`); no double count in `harvestToInventory`.

## 6. Scenario coverage against the prompt's N/P table

| Id | Scenario | Source-verified result |
|---|---|---|
| N1 | Plant late with insufficient chill | Gate live: `stageForStandGdd` holds flowering; no grain/straw can mint. Default-weather reachability of a fully unmet chill was not probed. |
| N2 | Leave a mature stand unharvested across Day 365 | Stand/stage/grade persist (no reset). Caveat: a stand left past the year-1 window is blocked in later years by F1's absolute window, so its state persists but the harvest is unrecoverable. |
| N3 | Miss Feekes spray and bin damp grain | Sprout grade (`sprout_damaged` 0.25) and storage decay reach price. Whole-field `donRiskPct` gap (F3) and unreachable spray protection (F2) leave the DON limb partial. |
| N4 | Winterkill a thin autumn stand | `stage='failed'`/`deathCause='frost'` persists; `terminate_crop` + replant posts once. |
| N5 | Repeated wet tillage and no weed control | `compactionUplift` and `advanceWeedSeedbank` raise persisted compaction/seedbank; both survive Day 365. |
| N6 | Reload a snapshot across the year boundary | No reset path; committed `wheat-730d-replay.test.ts` pins snapshot identity and no double-post. |
| N7 | Relabel/donate a DON-suspect or sprout-damaged lot | `LOT_OUTLET_OVERRIDE_KEYS` blocks relabel; grade/sprout discount reaches every outlet. Wheat-DON refusal is missing on the whole-field path (F3). |
| P1 | Plant in the optimum autumn window with adequate chill | Stand vernalizes and (for a year-0 planting) reaches the 730-day year-1 harvest with real seed/field costs. |
| P2 | Timely Feekes spray and drying/aeration | Drying/aeration bounded and paid; Feekes head-spray protection is unreachable by F2. |
| P3 | Timely cross-year harvest and clean storage | First season: grain + straw lots graded and settled once. Second season: blocked by F1. |

## 7. Explicit non-re-probed statements

- No runtime probe, seed-1 dispatcher run, snapshot reload or replay hash
  comparison was executed in this pass.
- No tests, lint, typecheck, `lat check`, full check chain or provider was run.
- All statements in the gate, matrix and findings files are **source-verified**
  or **committed-artifact** unless explicitly marked otherwise; none are
  **runtime-probed**.
