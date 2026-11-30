# Verification — chain reaction and cross-entity propagation

No runtime was re-probed. No tests, lint, typecheck, `lat check`, full checks, or live providers were executed. All claims are source-derived or committed-artifact; none are runtime-probed.

## Source checks performed

- Read the current prompt file and `prompts/consequences/README.md`.
- Read non-test `lat.md/*.md` docs plus root `README.md` and `CHANGELOG.md` for the implementation map.
- Traced disease, movement, storage, grading, machinery, scheduling, water, soil, drift, community, owner-capacity, finance, observation, and settlement seams.
- Verified every cited `src/...#symbol` with source search; only existing symbols are cited. Missing items are labeled MISSING.

## Symbols verified (selection)

`state/foundation-seams.ts#HealthEpisodeState`, `state/herd-state.ts#HerdState`, `calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE`, `livestock-tick.ts#advanceHerdForTick`, `livestock-tick-helpers.ts#settleMortality`, `livestock-husbandry.ts#arrivalStandstill`, `livestock-movements.ts#movementEvasionFromHerd`, `livestock-reportable.ts#standstillStatus`, `livestock-cohorts.ts#saleGateForHerd`, `livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool`, `#livestockResidueTest`, `#livestockLotWithdrawalBlock`, `#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`, `food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`, `drying.ts#wetBinSpoilageBu`, `#grainNightShrinkLoss`, `#mycotoxinRiskIndex`, `#effectiveGradeForLot`, `#dryGrainLot`, `#preSaleStorageRiskView`, `storage-logistics.ts#storageAirForDay`, `#storageCapacityAvailable`, `machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineServiceOverdue`, `scheduler/capacity.ts#capacityResourcesForState`, `#fatigueCapacityMultiplier`, `#capacitySlipRisk`, `#capacityInjuryRisk`, `scheduler/carry-over.ts#autoResumeDecision`, `water-rights.ts#checkIrrigationFeasibility`, `#pipeBurstIrrigationGate`, `#burstActive`, `#applyBurstFromField`, `water-operations.ts#frostHarvestGateForField`, `weather.ts#assertFrostHarvestGateParity`, `soil.ts#isTrafficable`, `#advanceWeedSeedbank`, `application-constraints.ts#checkApplicationLabel`, `#DRIFT_MIN_WIND_MPH`, `community.ts#recordDriftComplaint`, `#driftComplaintRisk`, `#nearestSensitiveNeighbour`, `#neighbourSaleBlock`, `#resolveDonationLot`, `#communityTermsMultiplier`, `direct-channels.ts#directStandingDelta`, `wellbeing-system.ts#advanceOwnerWellbeing`, `#isOwnerUnavailable`, `#postOwnerDisabilitySickPayOnce`, `livestock-processing.ts#processorSlotLedgerKey`, `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav`, `#scoreFarmRun`, `observe.ts#buildObservation`, `observe-alerts.ts#herdDecisionProjection`, `#fieldDecisionProjection`, `#environmentalReadinessAlerts`, `#noticeEnablingTool`.

## Year-boundary and replay assertions (source-derived, not executed)

- Quarantine, withdrawal, hold, residue, standing, payable, and soil-water stamps persist across tick, phase, and day-365 rollover by snapshot construction.
- Canonical tick order plus hash-on-commit supports deterministic replay; no executed replay hash is claimed.
- Idempotency keys and capped accruals block double-post on retry by construction.

## Run identity

Seeds 1, 2, 3; standard ruleset; full observability; herd detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon (730 for next-season cascades). Realism_v1 for pen/zone/grid spread. No probe authorized; no hashes to record.

## Explicitly unverified

- Executed dispatcher behavior at any seed; feed-diversion, custom-slaughter, salvage, insurance, and collateral outlet parity; per-hop alert lead times; 730-day cascade terminal states. Recorded as gaps, not passes.
