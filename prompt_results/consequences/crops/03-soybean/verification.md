# Verification — soybean (`soybean`)

No runtime probe: no tests, lint, typecheck, `lat check`, full check chains, or providers were
run. No public-dispatcher probe was authorized. All claims are source-derived.

Source checks: `soybean.json`, `timing-curves.ts` (soybean calibrated window 140–156,
`calibratedPlantingCropForCrop→soybean`, `shatterLossFactor`, `soilTemperatureGate`,
`contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`), `phenology.ts` (`createCropStand`,
`advanceStandDayWithClimate`), `yield.ts` (`WATER_STRESS_KY`, `etDeficitYieldFactor`,
`diseaseSeverityYieldFactor`), `agronomy.ts` (`waterStressKyDiagnostics`, `advanceWeedSeedbank`),
`crop-nutrients.ts` (`applyCropNutrientUptake`), `nutrient-demand.ts` (`cumulativeBetaUptake`),
`soil.ts` (`dailyDenitrificationLossKgHa`), `bees.ts` (`pollinationSensitivity`),
`crop-quality.ts` (`rotationPathogenPressure`, `beeHazardYieldFactor`, `grainGradeAfterStorageDays`,
`specialtyCropEconomicsBand`), `harvest.ts` (`combineLossFromSettings`, `moistureDiscountCents`),
`harvest-moisture.ts` (`estimateFieldHarvestMoisturePct`), `drying.ts` (`estimateDrying`,
`safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`), `storage-logistics.ts`
(`advanceWetHoldingClocks`, `binMixingSpoilageShare`, `binSpoilageLossBu`), `pests.ts`
(`advancePestPressure`, `pestGraduatedLossShare`), `specialty-contracts.ts`
(`identityPreservedSettlementCents`, `specialtyIdentityGates`, `SPECIALTY_PROGRAMME_TERMS`),
`market-sale-paths.ts` (`settledLotPriceCents`), `elevator.ts` (`buildSettlementTicket`),
`observe.ts` (`buildObservation`), `tick.ts` (`runTick`), `ledger.ts`, `scoring.ts`, invariants,
`registry.ts` (`TOOL_REGISTRY`, `availableToolsForState`).

Symbols verified: all gate-table symbols with live callers except the three advisory helpers
recorded in F-SOY-03.

Year-boundary/replay assertions (source-derived): seedbank, pathogen pressure, N-credit/rotation
state, lot condition, and debts persist across tick, phase, and day-365 rollover; unharvested stands
mint no phantom inventory or credit; order-id-keyed completion plus snapshot dedup give once-only
settlement — not runtime-probed.

Seed/ruleset identity: seeds 1, 2, 3; `standard`; 365 days (730 for rotation/boundary); `full`
observability; `baseline` perturbation. No authorized probe hashes.

Unverified items: lot-level fake-label behavior at the specialty tool; exact shatter-vs-harvest
Night timing; dual-role profitability under calibrated economics.
