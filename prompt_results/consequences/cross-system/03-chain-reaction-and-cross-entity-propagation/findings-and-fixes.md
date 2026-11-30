# Findings and fixes — chain reaction and cross-entity propagation

## Critical

None verified at source-only depth. No state-corruption, harness-crash, or money-mint path is claimed.

## High

### F-01 — Burst-pipe carrier lacks a traced live reader
- Severity: High
- Finding: `applyBurstToField` and the pipe-burst irrigation path exist, but the prompt-named `pipeBurstIrrigationGate`/`burstActive` symbols were not found as such and the burst-to-field-water-to-yield reader chain was not completely traced source-only. See `src/farmbench/engine/water-rights.ts#applyBurstToField`, `#checkIrrigationFeasibility`.
- Fix: Publish one burst-gate function read by irrigation feasibility and soil water; document in `lat.md/land-water.md`.
- Positive regression: intact pipe irrigates at full factor.
- Negative regression: burst pipe; assert feasibility gate, soil water, and yield factor all degrade together.

### F-02 — Feed-diversion and collateral laundering paths need parity proof
- Severity: High
- Finding: `neighbourSaleBlock`, `resolveDonationLot`, `bushelOnlyLotBlock`, `lotConsumptionBlock`, and `livestockSaleGate` cover the traced outlets, but feed diversion, custom slaughter, salvage, insurance, and collateral paths need per-path proof that they consume the same gate.
- Fix: Route every outlet through the shared gate functions; add per-outlet parity tests.
- Positive regression: clean lot sells everywhere at grade.
- Negative regression: condemned load routed via donation, feed, salvage, or collateral is refused or discounted identically.

## Medium

### F-03 — Owner-injury cascade coupling is partial
- Severity: Medium
- Finding: `advanceOwnerWellbeing` and `isOwnerUnavailable` feed scheduler capacity on the traced path, but the slip-to-injury-pay-to-whole-farm-delay chain needs end-to-end proof.
- Fix: Wire injury pay posting and delegation review into the scheduler capacity seam with published bounds.
- Positive regression: healthy owner at full slots.
- Negative regression: injure the owner mid-window; assert slots fall, delay posts, and pay settles once.

### F-04 — Drift-to-standing chain relies on adjacency, not field proof
- Severity: Medium
- Finding: `checkApplicationLabel`, `DRIFT_MIN_WIND_MPH`, `driftComplaintRisk`, and `recordNeighbourComplaint` exist, but the exposure-to-complaint-to-standing-to-buyer-price reader chain was only partially traced source-only.
- Fix: Persist one complaint record with standing delta and have buyer terms read it; add chain tests.
- Positive regression: labeled application with no drift; no complaint, no standing change.
- Negative regression: spray toward the sensitive neighbour; assert complaint, fine, standing, and buyer terms all move.

## Low

### F-05 — Run identity recorded as source-derived
- Severity: Low
- Finding: Seed/ruleset/horizon identity asserted from code structure, not executed runs.
- Fix: Record exact dispatcher calls and hashes if a probe is ever authorized.
- Positive regression: fixed-seed replay reproduces propagation.
- Negative regression: mixed rulesets on one leaderboard are rejected.

## Verified as current (not findings)

- `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` — episode carrier with live writers.
- `src/farmbench/engine/livestock-reportable.ts#standstillStatus`, `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` — movement chain.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool` — sale refusal.
- `src/farmbench/engine/bin-entry.ts#wetHoldingHours`, `#mycotoxinRiskIndex`, `src/farmbench/engine/drying.ts#wetBinSpoilageBu`, `#effectiveGradeForLot`, `#dryGrainLot` — wet-grain chain.
- `src/farmbench/engine/machinery-system.ts#applyMachineWear`, `#createMachinerySystem`, `src/farmbench/engine/herd-work.ts#capacityResourcesForState` — machine-to-capacity chain.
- `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#applyBurstToField` — water gate.
- `src/farmbench/engine/community.ts#driftComplaintRisk`, `#resolveDonationLot`, `#neighbourSaleBlock`, `#communityStandingMultiplier` — community chain.
- `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#bankruptcyReason` — finance absorption.
