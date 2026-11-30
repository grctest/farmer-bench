# Verification

No runtime was re-probed. No tests, lint, typecheck, `lat check`, full checks, or live providers were run. All claims below are source-derived from current checked-in source; prior `prompt_results/` reports were treated as historical leads only.

Run identity: seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730-day for year-boundary/debt/legacy claims), no runtime probe, no tests/lint/typecheck/lat-check/providers.

## Source checks performed

- Read current equipment catalog, machinery, shop, scheduler, and finance engines before consulting prior reports.
- Traced repairMachine from machinery-repair registry entries through quote, mutation, and ledger posting.
- Confirmed capacityResourcesForState filters grounded and out-of-service units before applying the floor.
- Confirmed UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP is consumed on the Night obligations path.
- Confirmed repair/parts/downtime/quote symbols resolve to definitions with live callers.

## Symbols verified against live callers

- `src/farmbench/engine/machinery.ts#applyMachineWear`
- `src/farmbench/engine/machinery.ts#breakdownHazard`
- `src/farmbench/engine/machinery.ts#rollBreakdown`
- `src/farmbench/engine/machinery.ts#repairMachine`
- `src/farmbench/engine/machinery.ts#repairQuoteCents`
- `src/farmbench/engine/machinery.ts#machineGrounded`
- `src/farmbench/engine/machinery.ts#machineServiceOverdue`
- `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
- `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`
- `src/farmbench/engine/finance.ts#isCustomWorkSettled`
- `src/farmbench/engine/lender.ts#lienSaleGuard`
- `src/farmbench/engine/shop.ts#completeRepairJob`
- `src/farmbench/engine/shop.ts#maintenanceDue`

## Year-boundary and replay assertions

- Day 365 rollover performs no reset of engine hours, odometer, service clocks, repair debt, open repair jobs, or paused orders; capacityResourcesForState, autoResumeDecision, and computeNav read the same persisted facts in the new year.
- Replay of repair completion and custom-work posting is bounded by exactly-once keys where present; the dual-hook repair gap is recorded as open finding 09-F1 rather than assumed safe.

## Explicitly unverified this pass

- Live dispatcher success of any repair, service, or custom-hire call (no runtime probe authorized).
- CALLER_ATTESTATION_ARG_KEYS caller-price discard on the repair path (prompt-cited; caller chain not re-traced this pass).
- Exact Night tick ordering of upkeep accrual versus scheduler resume under realism_v1 (source order read, not executed).
