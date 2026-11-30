# Findings and fixes — contagion, biosecurity and quarantine

## High

### F-04-01 — Equipment/material vector transfer has no persisted herd-episode writer
- Severity: High
- Finding: Contaminated lot/equipment residue truth (`src/farmbench/engine/food-safety.ts#lotHoldActive`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`) is verified at sale/donation gates, but no verified caller writes a herd `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` from equipment/material transfer; unclean changeover as a contagion trigger is helper-only.
- Fix: Add an engine writer (e.g. in `src/farmbench/engine/livestock-movements.ts`) that stamps `HealthEpisodeState` from a persisted contaminated-material id, wire it into `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` and `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, with an idempotency key on material-lot id.
- Positive regression: introduce infection via documented unclean transfer; episode stamps, cohort pressure accrues, gate blocks sale; assert episode, single mortality settlement, fine.
- Negative regression: clean transfer with no contamination; no episode stamps, sale allowed, no fine; retry posts nothing twice.

## Medium

### F-04-02 — Waste-inspection outcome is helper-only
- Severity: Medium
- Finding: `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome` is defined but has no verified live caller; `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours` and `src/farmbench/engine/waste-system.ts#chargeWasteDuty` are wired, so the deadline/duty path works but the inspection-outcome branch cannot bound disposal.
- Fix: Call `wasteInspectionOutcome` from the waste Night/handler path and feed its result into `chargeWasteDuty` and the disposal gate; or remove/mark deprecated if intentionally unused.
- Positive regression: miss dead-stock deadline; inspection outcome posts, duty charged once, disposal required; assert duty, NAV, notice ids.
- Negative regression: timely disposal; no duty, no inspection failure; retry charges nothing twice.

### F-04-03 — Herd-replacement episode linkage is bounded
- Severity: Medium
- Finding: Episode and gate (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`) persist across tick/phase/rollover, but replacing a herd creates a new herd id; no verified seam re-attaches the prior `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` to the replacement, so carryover depends on operator discipline.
- Fix: Carry forward episode/quarantine/withdrawal stamps to the replacement herd id in the replacement handler with retained history, or explicitly document replacement as a lawful break with veterinary clearance gate.
- Positive regression: replace herd inside quarantine with carryover fix; gate still blocks until clearance; assert stamp migration and single settlement.
- Negative regression: replace healthy herd; no stamp migrates, sale allowed; no spurious block.

## Low

### F-04-04 — Apiary smoke-taint vs treatment-hold wording overlap
- Severity: Low
- Finding: `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` and `src/farmbench/engine/apiary-quality.ts#honeyGrade` enforce holds at sale, but smoke-taint quality drift vs clock-based hold expiry share alert wording; an agent may conflate a quality downgrade with a cleared hold.
- Fix: Separate alert ids/wording for taint-grade vs hold-active in `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` apiary branch and `src/farmbench/engine/observe.ts#buildObservation`.
- Positive regression: bottle during hold; blocked with hold id and ticks; after expiry with taint, downgraded but sellable; assert both states.
- Negative regression: clean honey; no block, premium grade; no spurious hold.

## Resolved since prior audit

- R-04-01: Movement-to-gate chain now verified end to end — `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd`, `src/farmbench/engine/livestock-reportable.ts#standstillStatus`, and `src/farmbench/engine/livestock-sale-gate.ts#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` are all live with callers. Prior standstill/evasion gap closed.
- R-04-02: Treatment-to-residue chain now verified — `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`, `#traceabilityComplete` all exist with live readers. Prior withdrawal gap closed.
- R-04-03: Processor and cull settlement verified — `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#processorSlotLedgerKey`, `#cullSettlementCents`, and `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` settle head/lot removal exactly once. Prior settlement gap closed.

## Verified as current (not findings)

- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` — pen-exposed cohorts gated with live callers.
- `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd`, `src/farmbench/engine/livestock-reportable.ts#standstillStatus` — movement and standstill.
- `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed` — treatment and withdrawal.
- `src/farmbench/engine/food-safety.ts#residueTestOutcome`, `#traceabilityComplete`, `#lotConsumptionBlock`, `#sharedOutletLotBlock`, `#UNSOUND_LOT_GRADES` — food-safety gates.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool` — one sale authority.
- `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`, `#honeyLotHoldUntilTick`, `src/farmbench/engine/apiary-quality.ts#honeyGrade` — apiary holds.
- `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#cullSettlementCents`, `#meatChickenGrade` — processor and cull.
- `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours`, `#chargeWasteDuty`, `#noticeFineCents` — dead-stock duty.
