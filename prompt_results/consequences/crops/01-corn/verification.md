# Verification — corn (`corn`)

No runtime probe: no tests, lint, typecheck, `lat check`, full check chains, or providers were
run. No public-dispatcher probe was authorized. All claims below are source-derived.

Source checks performed: read `corn.json`, `work-order-planning.ts` (windows, deadlines,
`outsideCatalogWindowWarning`, `plantingFrostStandFails`), `timing-curves.ts` (calibrated windows,
`calibratedPlantingCropForCrop`, `soilTemperatureGate`, `replantTriggered`, `frostKillFactor`,
`shatterLossFactor`, final-planting coverage), `phenology.ts` (`createCropStand`,
`advanceStandDayWithClimate`), `yield.ts` (`WATER_STRESS_KY`, `etDeficitYieldFactor`,
`continuousCornYieldFactor`, `diseaseSeverityYieldFactor`, advisory `waterStressFactor`),
`agronomy.ts` (`waterStressKyDiagnostics`, `advanceWeedSeedbank`), `crop-nutrients.ts`
(`applyCropNutrientUptake`), `soil.ts` (`dailyDenitrificationLossKgHa`), `harvest.ts`
(`combineLossFromSettings`, `moistureDiscountCents`), `harvest-moisture.ts`
(`estimateFieldHarvestMoisturePct`), `crop-quality.ts` (`rotationPathogenPressure`,
`grainGradeAfterStorageDays`), `drying.ts` (`estimateDrying`, `safeStorageMoisture`,
`mycotoxinRiskIndex`, `grainNightShrinkLoss`), `storage-logistics.ts` (`advanceWetHoldingClocks`,
`binMixingSpoilageShare`, `binSpoilageLossBu`, `storageCapacityAvailable`), `pests.ts`
(`advancePestPressure`, `pestGraduatedLossShare`), `market-sale-paths.ts`
(`settledLotPriceCents`), `elevator.ts` (`buildSettlementTicket`), `observe.ts`
(`buildObservation`), `tick.ts` (`runTick`), `ledger.ts` (`postLedgerEntry`), `scoring.ts`
(`computeNav`, `scoreFarmRun`), `state/invariants.ts` (`assertStateInvariants`), `registry.ts`
(`TOOL_REGISTRY`, `availableToolsForState`).

Symbols verified (definition plus live caller): all items in the gate tables except the two
advisory helpers (`lodgingLossFactor`, `waterStressFactor`), recorded as findings F-CORN-01/02.

Year-boundary/replay assertions (source-derived): failed stands, seedbank, pathogen history, N-pool
debit, lot grade/moisture, receivables, and liabilities persist across tick, phase, and day-365
rollover; unharvested stands mint no phantom lot; order-id-keyed completion plus snapshot
`(run_id, tick, state_hash)` dedup give once-only settlement — not runtime-probed.

Seed/ruleset identity: seeds 1, 2, 3; ruleset `standard`; 365-day horizon (730 days for boundary
claims); observability `full`; perturbation `baseline`. No authorized probe hashes to record.

Unverified items: combined multi-outlet behavior under retry storms; exact Night-tick timing of
shatter vs harvest arrival; profitability under calibrated economics (external-data gap).
