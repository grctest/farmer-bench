# Stage 6 — Wear, service and breakdown (`till` implement)

**Stage verdict: Fully functional.** Evidence: source-verified; no runtime probe.

## Claim under test

`applyMachineWear` adds min(5, hours × wearFactor × 0.1 × `weatherWearMultiplier`) per tillage event with cold-season wearFactor 4 vs 0.5 mild; service is due at 100 engine-hours or 500 km via `machineHoursUntilService` and `runScheduledMaintenance` at the condition-gain quote floored at restored NAV; `breakdownHazard` is min(.25, .01 + .15×((100−condition)/100)×min(1, hours/10)) capped at 0.6; `machineWorkRateFactor` (1 at ≥70, 0.8–0.9 at 40–69, 0 below 40) reduces real acres worked.

## Evidence matrix

| Gate | Evidence | Source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `service_machine`/`schedule_maintenance` and `get_machinery_status` publish hours-to-service, condition and work-rate band | `tools/registry/machinery.ts#machineryToolEntries` maintenance L47; `engine/observe.ts` machine views | source-verified | Pass |
| Reachable | Service is a live Night debit when an interval is crossed or explicitly booked, not an opt-in reminder | `machinery-system.ts#runScheduledMaintenance` L2680–2711 | source-verified | Pass |
| Executed | Wear applied to every worked machine each tick; cold wear factor 4 vs mild 0.5; condition/resale recomputed atomically | `machinery-system.ts` L438–523; `machinery.ts#applyMachineWear` L265–295, `#withRecomputedResale` L561–574 | source-verified | Pass |
| Effective | Condition loss reduces `machineWorkRateFactor` and therefore acres/hour and soil work; breakdown hazard pauses work and emits recovery notices | `crop-operations.ts#machinePhysicsForOrder` L433–438; `scheduler/index.ts` L1249; `machinery-system.ts` L640–661 | source-verified | Pass |
| Observable | `SERVICE_DUE`, `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK` notices name `schedule_maintenance`/`repair_machine` | `machinery-system.ts` L640–661, L2701–2710 | source-verified | Pass |
| Settled | Service debits the exact published quote floored at NAV gain; insufficient cash defers with no partial posting | `machinery.ts#machineMaintenanceCostCents` L253–262; `machinery-system.ts` L2719–2747 | source-verified | Pass |

## Complete trace

- **Public tool / action + schema:** `schedule_maintenance`, `service_machine`, `get_machinery_status`; work-order activation re-checks condition.
- **Registration / availability predicate:** `machineServiceOverdue` in `machinery-system.ts` gates Night service; `machineHoursUntilService` returns remaining hours; `MACHINE_SERVICE_DISTANCE_KM = 500` (L657).
- **Handler:** `applyMachineWear` L265–295; `runScheduledMaintenance` L2680+.
- **Engine mutation:** `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1 + overloadUplift))`; condition decreases through `withRecomputedResale`, resale recomputed on the same stable basis; engine hours advance. Tillage implement also has its own Night structural-break roll (`tillageImplementBreakageHazard`, capped 0.12) keyed by implement id.
- **Scheduler / Night caller:** `createMachinerySystem` applies wear every phase (L497/L518), calls `runScheduledMaintenance` at night (L673), emits grounded notices (L640–661).
- **Persisted state / invariants:** `MachineState.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `mudWorkHours`, `outOfService`/`readyTick`; invariants validate safe-integer/condition bounds.
- **Observation / alert:** service-due/grounded notices with enabling tools; `get_machinery_status` publishes condition and resale.
- **Ledger / NAV:** service posts `repairs`/`cash` at `machineMaintenanceCostCents = max(dealerRepairQuoteCents, NAV uplift)`, so it cannot mint NAV.
- **Exact source symbols:** `machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard` L301–311, `#machineBreakdownProbability` L317–329, `#machineWorkRateFactor` L375–382, `#machineHoursUntilService` L240–247, `#MACHINE_SERVICE_INTERVAL_HOURS` L237; `machinery-system.ts#runScheduledMaintenance`, `#COLD_WEAR_MULTIPLIER` usage L438–440.

## Source-derived arithmetic

Cold wear factor = `COLD_WEAR_MULTIPLIER = 4` (L167); mild = 0.5 (L438–440). For a 10 h till event at mild conditions: wear = 10 × 0.5 × 0.1 = 0.5 condition points; frozen with forced override: 10 × 4 × 0.1 × 1.6 × 1.5 = 9.6, floored to 5. `breakdownHazard` at condition 60, 10 h = 0.01 + 0.15 × 0.4 × 1 = 0.07; `machineBreakdownProbability` caps uplifted total at 0.6 (L328). `machineWorkRateFactor(60) = 0.8 + (20/30)×0.1 = 0.8667`; at 90 = 1.0; below 40 = 0. Pure-function arithmetic from current source.

## Findings

None open in this stage.

Back to the [pack index](README.md).
