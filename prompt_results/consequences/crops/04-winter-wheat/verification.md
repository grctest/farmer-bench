# Verification — winter_wheat (`winter_wheat`)

No runtime probe: no tests, lint, typecheck, `lat check`, full check chains, or providers were
run. No public-dispatcher probe was authorized. All claims are source-derived.

Source checks: `winter_wheat.json` (`year_offset = 1`), `phenology.ts` (`createCropStand`,
`vernalizationProgress`, `vernalizationSatisfied`, `VERNALIZATION_REQUIRED_CHILLING_HOURS = 600`,
`advanceStandDayWithClimate`, `stageForStandGdd`), `timing-curves.ts` (winter_wheat calibrated
window 244–263, `calibratedPlantingYieldFactor`, `soilTemperatureGate`, `replantTriggered`,
`frostKillFactor`, `floweringHeatYieldFactor`, `shatterLossFactor`, `contractSettlementMode`,
`CONTRACT_FALLBACK_FACTOR`), `work-order-planning.ts` (windows, deadlines, `plantingFrostStandFails`),
`registry-work-order-harvest.ts` (`harvestHorizonDaysForCrop`, year-offset guard),
`run-config.ts` (`requiredHarvestHorizonDays`), `yield.ts` (`WATER_STRESS_KY`, `etDeficitYieldFactor`),
`agronomy.ts` (`waterStressKyDiagnostics`, `advanceWeedSeedbank`), `crop-nutrients.ts`,
`soil.ts` (`dailyDenitrificationLossKgHa`), `crop-quality.ts` (`rotationPathogenPressure`,
`donAdjustedMycotoxinRisk`, `germinationDecayPctPer30Days`, `grainGradeAfterStorageDays`),
`harvest.ts` (`combineLossFromSettings`, `moistureDiscountCents`), `harvest-moisture.ts`,
`drying.ts` (`estimateDrying`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`),
`storage-logistics.ts` (`advanceWetHoldingClocks`, `binMixingSpoilageShare`, `binSpoilageLossBu`),
`pests.ts` (`advancePestPressure`), `market-sale-paths.ts`, `elevator.ts`, `observe.ts`
(`buildObservation`), `tick.ts` (`runTick`), `scheduler/index.ts` (`createSchedulerSystem`),
`ledger.ts`, `scoring.ts`, invariants, `registry.ts`, and the committed
`docs/reference/consequence-wheat-730d-baseline.json`.

Symbols verified: all gate-table symbols with live callers except advisory `waterStressFactor`
(F-WW-02) and the legacy slope side of the dual-curve pair (F-WW-03).

Year-boundary/replay assertions (source-derived): stand stage, `vernalizationHours`, failed stands,
compaction, seedbank, pathogen pressure, lot condition, and autumn ledger survive day 365 with no
silent reset; the year-two harvest settles grain + at-most-one straw once; snapshot reload is
deduped by `(run_id, tick, state_hash)` — per the committed 730-day baseline, not runtime-probed here.

Seed/ruleset identity: seeds 1, 2, 3; `standard`; 730 days for all boundary/harvest claims; `full`
observability; `baseline` perturbation. A source-derived proof that the harvest falls outside any
365-day horizon is recorded as F-WW-01 without a runtime probe, per the prompt. No probe hashes.

Unverified items: Night-timing of shatter vs harvest arrival; exact DON discount magnitudes under
calibrated economics; multi-retry outlet behavior under replay storms.
