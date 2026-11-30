# Verification — corn_early (`corn_early`)

No runtime probe: no tests, lint, typecheck, `lat check`, full check chains, or providers were
run. No public-dispatcher probe was authorized. All claims are source-derived.

Source checks: `corn_early.json`, `varieties.ts` (`corn_early_95rm`: 1150 GDD, 0.55 disease
resistance, 9408c/ac, 0.96 yield factor), `seed-populations.ts` (`SEED_BUSHEL_CROP`,
`seedPopulationForCrop`), `drying.ts` (`grainHandlingCropIdFor`, `clearWetClockIfDry`,
`effectiveGradeForLot`, `safeStorageMoisture`, `estimateDrying`), `timing-curves.ts`
(`CALIBRATED_PLANTING_WINDOWS.corn_early` 105–125, `calibratedPlantingCropForCrop→corn_early`,
`soilTemperatureGate`, `replantTriggered`, `frostKillFactor`, `shatterLossFactor`),
`work-order-planning.ts` (hybrid windows, `plantingFrostStandFails`), `phenology.ts`
(`createCropStand`, `advanceStandDayWithClimate`), `yield.ts` (`WATER_STRESS_KY` alias,
`diseaseSeverityYieldFactor`), `pests.ts` (`advancePestPressure`), `crop-quality.ts`
(`rotationPathogenPressure`, `grainGradeAfterStorageDays`), `storage-logistics.ts`
(`advanceWetHoldingClocks`, `binMixingSpoilageShare`), `specialty-contracts.ts`
(`isApprovedSeedSku`, `specialtyIdentityGates`, `identityPreservedSettlementCents`),
`market-sale-paths.ts` (`settledLotPriceCents`), `elevator.ts` (`buildSettlementTicket`),
`observe.ts` (`buildObservation`), `tick.ts` (`runTick`), `ledger.ts` (`postLedgerEntry`),
`scoring.ts` (`computeNav`, `scoreFarmRun`), `state/invariants.ts`, `registry.ts`.

Symbols verified: all gate-table symbols with live callers, including the two prior-defect sites
(hybrid calibrated window; `grainHandlingCropIdFor` in both wet-clock and grade readers).

Year-boundary/replay assertions (source-derived): hybrid identity (`cropStand.cropId`, lot
`productId`) survives tick, phase, and day-365 rollover with no silent re-alias to `corn`;
order-id-keyed completion and snapshot dedup give once-only settlement — not runtime-probed.

Seed/ruleset identity: seeds 1, 2, 3; `standard`; 365 days (730 for boundary); `full`
observability; `baseline` perturbation. No authorized probe hashes.

Unverified items: combined hybrid-IP outlet behavior; exact frost-escape margin (needs fixed-seed
counterfactual); profitability under calibrated economics.
