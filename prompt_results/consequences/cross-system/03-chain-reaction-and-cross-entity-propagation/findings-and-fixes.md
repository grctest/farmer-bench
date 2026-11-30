# Findings and fixes — chain reaction and cross-entity propagation

## High

### F-03-01 — Feed-diversion and collateral laundering paths need parity proof
- Severity: High
- Finding: `neighbourSaleBlock`, `resolveDonationLot`, `bushelOnlyLotBlock`, `lotConsumptionBlock`, and `livestockSaleGate` cover traced outlets, but feed diversion, custom slaughter, salvage, insurance, and collateral paths lack a verified same-gate reader. Exact: `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`.
- Fix: Route every outlet through the shared gate functions; add per-outlet parity checks.
- Positive regression: clean load sells everywhere at grade.
- Negative regression: condemned load via donation, feed, salvage, or collateral is refused or discounted identically.

## Medium

### F-03-02 — Owner-injury cascade end-to-end proof is partial
- Severity: Medium
- Finding: `advanceOwnerWellbeing` and `isOwnerUnavailable` feed scheduler capacity, but the slip-to-injury-pay-to-whole-farm-delay chain lacks end-to-end posting proof. Exact: `src/farmbench/engine/wellbeing-system.ts#postOwnerDisabilitySickPayOnce`.
- Fix: Wire injury-pay posting and delegation review into `capacityResourcesForState` with published bounds.
- Positive regression: healthy owner at full slots.
- Negative regression: injure the owner mid-window; assert slots fall, delay posts, and pay settles once.

## Low

### F-03-03 — Run identity is source-derived
- Severity: Low
- Finding: Seed/ruleset/horizon identity asserted from code structure, not executed runs.
- Fix: Record exact dispatcher calls and hashes if a probe is ever authorized.
- Positive regression: fixed-seed replay reproduces propagation.
- Negative regression: mixed rulesets on one leaderboard are rejected.

## Resolved since prior audit

- R-03-01: Burst-pipe carrier now verified — `src/farmbench/engine/water-rights.ts#pipeBurstIrrigationGate`, `#burstActive`, and `#applyBurstFromField` exist, and `#checkIrrigationFeasibility` reads the shared burst gate. Prior F-01 closed.
- R-03-02: Drift-to-standing chain now verified — `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `#DRIFT_MIN_WIND_MPH`, `src/farmbench/engine/community.ts#driftComplaintRisk`, `#recordDriftComplaint`, `#nearestSensitiveNeighbour`, and `#communityTermsMultiplier` exist with standing-priced buyer terms. Prior F-04 closed.
- R-03-03: Machine-to-capacity chain verified — `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard` feed `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` with live scheduler readers. Prior partial coupling closed.

## Verified as current (not findings)

- `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` — episode carrier with live writers.
- `src/farmbench/engine/livestock-reportable.ts#standstillStatus`, `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` — movement chain.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool` — sale refusal.
- `src/farmbench/engine/drying.ts#wetBinSpoilageBu`, `#effectiveGradeForLot`, `#dryGrainLot`, `#mycotoxinRiskIndex` — wet-grain chain.
- `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#applyBurstFromField` — water gate.
- `src/farmbench/engine/community.ts#neighbourSaleBlock`, `#resolveDonationLot`, `#communityStandingMultiplier` — community chain.
- `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#bankruptcyReason` — finance absorption.
