# Stage 8 — Wear, service and breakdown

**Stage verdict: Fully functional** (wear, service countdown, Night debit, hazard and alerts are live callers).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `applyMachineWear` computes published per-period wear and persists hours/condition | source-verified | `machinery.ts#applyMachineWear` (265): `hours × wearFactor × 0.1 × weather × overload`, capped 5, `withRecomputedResale` + engineHours + mud stamps |
| Service due at published engine-hour/km interval | source-verified | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS = 100`, `#MACHINE_SERVICE_DISTANCE_KM = 500`, `#machineHoursUntilService` (240), `#machineServiceOverdue` |
| `machineHoursUntilService` counts down truthfully | source-verified | `machineHoursUntilService` = max(0, 100 − (engineHours − lastServiceEngineHours)) |
| `runScheduledMaintenance` debits published service cost | source-verified | `machinery-system.ts#runScheduledMaintenance` (2680): `machineMaintenanceCostCents` (dealer repair quote floored at NAV gain), balanced `applyEffects` posting; insufficient cash defers with `MAINTENANCE_DEFERRED` |
| `breakdownHazard` evaluates on a live tick with a disclosed alert | source-verified | `machinery.ts#breakdownHazard` (301) and `#machineBreakdownProbability` (317); machinery night pass emits actionable work-order recovery notices for breakdown |
| Odometer runs in every ruleset/phase | source-verified (resolved) | `machinery-system.ts#applyMachineOdometer` called unconditionally at line 671 |

## Complete trace

- **Public tool/action and exact schema.** `schedule_maintenance` (books an explicit service), `get_machinery_status` (condition, engineHours, hoursUntilService, odometer, dueInKm), `repair_machine`, `get_upkeep`.
- **Registration and availability predicate.** `schedule_maintenance` and status tools are provider-admitted machinery tools; no hidden prerequisite.
- **Handler → engine mutation.** `applyMachineWear` recomputes resale from `fullConditionValueCents` via `withRecomputedResale` so a wear write cannot leave a stale NAV; `runScheduledMaintenance` restores condition to 100 through `repairMachine`, resets `lastServiceEngineHours`, posts the exact quoted cost, and preserves any pending repair `readyTick`.
- **Scheduler/Night caller.** `runScheduler` defers wear/fuel/breakdown/calibration to the night machinery pass (index.ts:2579–2582) to avoid double counting; `createMachinerySystem` runs wear, breakdown rolls, calibration consequences, odometer, scheduled maintenance, lay-up and cold exposure in a fixed order (machinery-system.ts:663–688).
- **Persisted state and invariants.** `machine.condition/engineHours/lastServiceEngineHours/odometerKm/resaleValueCents/mudWorkHours`, ledger postings, notices; `assertStateInvariants` post-invoke and at tick boundaries.
- **Observation/alert.** `SERVICE_DUE` notice the moment the interval is crossed, `MACHINE_GROUNDED` notice when condition < 40, breakdown recovery notice naming `repair_machine`/`schedule_maintenance`; `get_action_capacity` and `get_machinery_status` publish remaining hours.
- **Ledger/NAV settlement.** Service debits `repairs` and credits `cash`; the quote is floored at the NAV uplift so service cannot mint book value; wear recomputes resale downward once.
- **Exact source symbols.** `machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineHoursUntilService`, `#machineMaintenanceCostCents`, `#withRecomputedResale`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#GROUNDED_CONDITION`; `machinery-system.ts#runScheduledMaintenance`, `#applyMachineOdometer`, `#createMachinerySystem`; `tools/registry/machinery.ts#schedule_maintenance`.

## Resolved since prior audit

- **F-EQ-02** (odometer live only in the realism ruleset) is **resolved**: `applyMachineOdometer` runs unconditionally on every phase in every ruleset (machinery-system.ts:669–671).

Back to the [pack index](README.md).
