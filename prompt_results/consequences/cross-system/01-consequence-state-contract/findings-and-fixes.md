# Findings and fixes — consequence state contract

## High

### F-01-01 — Advisory projections readable as production truth
- Severity: High
- Finding: `herdDecisionProjection` and zone/commit advisory views resolve persisted ids but have no production mutation; an agent may act as if a projection already changed health, inventory, or grade. Exact: `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`.
- Fix: Label projection-only fields in observation payloads and keep them out of settlement inputs; document in `lat.md/state-model.md`.
- Positive regression: timely chores keep production fields green while projection shows risk; no premature sale block.
- Negative regression: skip all chores; projection warns but production degrades only via `advanceHerdForTick`; assert the two never alias.

## Medium

### F-01-02 — Per-outlet buyer parity incomplete for salvage and collateral
- Severity: Medium
- Finding: `lotConsumptionBlock` and `livestockSaleGate` are the shared authorities on traced outlets, but salvage, insurance, and collateral paths lack a verified same-gate reader. Exact: `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`.
- Fix: Route every outlet through the shared gate functions; add per-outlet parity checks.
- Positive regression: clean lot sells everywhere at grade.
- Negative regression: condemned lot routed via salvage or collateral is refused or discounted identically.

## Low

### F-01-03 — Run identity is source-derived, not run-proven
- Severity: Low
- Finding: Seed/ruleset/horizon identity asserted from code structure, not executed runs.
- Fix: Record exact dispatcher calls and hashes if a probe is ever authorized.
- Positive regression: fixed-seed replay reproduces stamps.
- Negative regression: mixed rulesets on one leaderboard are rejected.

## Resolved since prior audit

- R-01-01: Caller-attestation discard now verified — `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` and `#callerAttestationIgnoredArgs` exist with a live echo-and-discard caller in `#validateToolArgs`. Prior F-02 closed.
- R-01-02: Cancel parity verified — `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder` exists and is read by `#autoResumeDecision`. Prior auto-cancel parity gap closed.
- R-01-03: Burst-pipe gate verified — `src/farmbench/engine/water-rights.ts#pipeBurstIrrigationGate`, `#burstActive`, and `#applyBurstFromField` exist with `#checkIrrigationFeasibility` reading the shared gate. Prior missing-carrier gap closed.

## Verified as current (not findings)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState` — registration and gating live.
- `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#recordCareTask` — care truth with live writers.
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` — Night folding and integer mortality.
- `src/farmbench/engine/drying.ts#dryGrainLot`, `#effectiveGradeForLot`, `#wetBinSpoilageBu` — drying economy and grading.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` — shared buyer authorities.
- `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` — dual-basis settlement.
- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow` — hash-on-commit, digest-on-read.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — boundary validation on read.
