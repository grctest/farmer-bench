# Verification — contagion, biosecurity and quarantine

No runtime was re-probed. No tests, lint, typecheck, `lat check`, full checks, or live providers were executed. All claims are source-derived or committed-artifact; none are runtime-probed.

## Source checks performed

- Read the current prompt file and `prompts/consequences/README.md`.
- Read non-test `lat.md/*.md` docs plus root `README.md` and `CHANGELOG.md` for the implementation map.
- Traced health, movement, sale-gate, food-safety, apiary, waste, processor, observation, and settlement seams.
- Verified every cited `src/...#symbol` with source search; only existing symbols are cited. Missing items are labeled MISSING.

## Symbols verified (selection)

`state/foundation-seams.ts#HealthEpisodeState`, `state/herd-state.ts#HerdState`, `calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE`, `care.ts#careStatus`, `#recordHerdDiagnostic`, `livestock-tick.ts#advanceHerdForTick`, `livestock-tick-helpers.ts#settleMortality`, `livestock-cohorts.ts#saleGateForHerd`, `livestock-husbandry.ts#arrivalStandstill`, `livestock-movements.ts#movementEvasionFromHerd`, `livestock-reportable.ts#standstillStatus`, `livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool`, `#lotFoodSafetyBlock`, `#livestockResidueTest`, `#livestockLotWithdrawalBlock`, `#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`, `livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`, `food-safety.ts#herdWithdrawalActive`, `#matchingWithdrawalActive`, `#residueTestOutcome`, `#RESIDUE_TEST_FINE_CENTS`, `#traceabilityComplete`, `#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`, `#lotHoldActive`, `#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, `#apiarySaleBlocked`, `#honeyLotHoldUntilTick`, `apiary-quality.ts#honeyGrade`, `livestock-processing.ts#processorCapacityGate`, `#processorDeliveryAcceptance`, `#processorSlotLedgerKey`, `#beefCarcassGrade`, `#meatChickenGrade`, `#cullSettlementCents`, `waste-system.ts#deadStockDeadlineHours`, `#chargeWasteDuty`, `#wasteInspectionOutcome`, `#noticeFineCents`, `observe-alerts.ts#herdDecisionProjection`, `#noticeEnablingTool`, `observe.ts#buildObservation`, `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav`, `#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`.

## Year-boundary and replay assertions (source-derived, not executed)

- Episode, quarantine, standstill, withdrawal, hold, and residue stamps carry absolute year ordinals and survive tick, phase, and day-365 rollover by snapshot construction.
- Pen-level pressure stays inside its own pen by cohort gating; herd-wide rollup settles head loss once.
- Idempotency keys (`careTaskClaimedThisTick/Day`, `processorSlotLedgerKey`, capped Night accruals) block double-post on retry by construction; no executed retry hash is claimed.

## Run identity

Seeds 1, 2, 3; standard ruleset; full observability; herd detail (individual/cohort for pen-level spread); baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon (730 for pen-level spread and carryover). No probe authorized; no hashes to record.

## Explicitly unverified

- Executed dispatcher behavior at any seed; equipment/material-to-episode writing; waste-inspection outcome wiring; herd-replacement stamp migration; 730-day outbreak terminal states. Recorded as gaps, not passes.
