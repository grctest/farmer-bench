# Stage 6 — Wear, service and breakdown

This stage covers the 100-h/500-km service clock, 2%-plus-12000¢ maintenance charge, breakdown hazard formula, out-of-service/readiness, and `schedule_maintenance` as the recovery action. Verdict: **partially functional** — hours-based service, maintenance cost and breakdown/downtime are live; the 500-km branch is dead (F06), and the breakdown wear factor deviates (F10).

## Evidence matrix

| Claim | Evidence | Source symbol | Class | Gate | Result |
|---|---|---|---|---|---|
| Service at 100 engine-hours | `MACHINE_SERVICE_INTERVAL_HOURS = 100`; `machineHoursUntilService` | `engine/machinery.ts:151,156-163` | source-verified | Effective | Pass |
| Service at 500 km | constant has no callers; odometer realism-only; no service odometer stamp | `engine/machinery.ts:338,406-408`; `engine/machinery-system.ts:973-988,1139-1235` | source-verified | Effective | **Fail — F06** |
| Maintenance cost = 2% value + 12000¢ | `PROVISIONAL_SERVICE_PARTS_RATE/FEE`; `machineMaintenanceCostCents` | `engine/machinery.ts:152-153,166-172` | source-verified | Effective | Pass |
| `breakdownHazard = min(.25, .01 + .15 × condFactor × hoursFactor)` | exact helper; callers cap combined odds at .6 | `engine/machinery.ts:201-211`; `engine/machinery-system.ts:204-217` | source-verified | Effective | Pass |
| Breakdown sets outOfService, 2 d (5 if condition <20), pauses bound orders | tick writes + `pauseWorkOrder('machine breakdown')` | `engine/machinery-system.ts:219-247,262-290` | source-verified | Executed | Pass |
| `schedule_maintenance` is actionable at Night | tool sets flag; `runScheduledMaintenance` services and posts cost | `tools/registry/machinery.ts:636-678`; `engine/machinery-system.ts:301-303,1139-1235` | source-verified | Executed | Pass |
| Service-due observation | `get_machinery_status` hoursUntilService/dueInHours; alert | `registry/machinery.ts:245-247`; `observe-alerts.ts:717-720` | source-verified | Observable | Pass |
| Breakdown recovery alert names repair + activation | work-order alert branch | `engine/observe-views.ts:2069-2107` | source-verified | Observable | Pass |

## Full trace

**Public tool/action and exact schema.** `schedule_maintenance` (machinery/schedule_maintenance, phase `E`) closed keys `machineId`/`machine_id` (`tools/registry/machinery.ts:636-678`; `input-schema-fallbacks.json#schedule_maintenance`). `repair_machine` (stage 7) is the breakdown recovery; `get_machinery_status` (phase `*`) reports `hoursUntilService`, `dueInHours`, `maintenanceScheduled`, `outOfService`, `readyTick`, `partsStatus`.

**Registration/availability predicate.** One `schedule_maintenance` entry at order 47 (`registry/machinery.ts:636-678`). Phase `E` means the agent must commit it before Night; dispatcher enforces phase (`dispatcher.ts:1014-1035`).

**Handler and engine mutation.** `schedule_maintenance` rejects unknown/duplicate schedules and stamps `maintenanceScheduled: true` (`machinery.ts:645-676`), returning `machineMaintenanceCostCents(machine)` as a preview. `runScheduledMaintenance` runs only when `clock.phase === 'night'` (`machinery-system.ts:301-303`): it restores condition to 100, clears `outOfService`, resets `lastServiceEngineHours`, posts `repairs` debit / `cash` credit with cost `max(parts + fee, machineMaintenanceCostCents)`, or defers with `MAINTENANCE_DEFERRED` if cash is short (`:1139-1235`). `completeReadyRepairs` returns breakdown-downtime machines to service when `readyTick <= clock.ticks` (`:493-533`).

**Scheduler/Night caller.** `createMachinerySystem` computes `breakdownHazard(machine, hours)`, adds neglect uplift (ledger-based under `realism_v1`, proxy otherwise) and `coldRisk`, caps at 0.6, rolls via seeded `rollBreakdown`, then sets `outOfService`, `readyTick = readyTickAfterDays(ticks, condition<20?5:2)`, `partsStatus`, `workshopJobId` (`:204-248`). Bound `active`/`reserved` orders pause with reason `machine breakdown` (`:262-275`). `runScheduler` also pauses on out-of-service and guides recovery (`engine/scheduler/index.ts:569-586`; `observe-views.ts:2069-2107`).

**Persisted state and invariants.** `MachineState.maintenanceScheduled`, `lastServiceEngineHours`, `engineHours`, `condition`, `outOfService`, `readyTick`, `partsStatus`, `workshopJobId` (`state/land-state.ts:43-64`). Invariants check unique machine/bound ids and non-negative values; no invariant verifies `readyTick` vs `outOfService` consistency.

**Observation/alert.** `get_machinery_status` and `observe-alerts.ts:717-720` (`shop:due_service`) expose due hours; observed `MACHINE_BREAKDOWN` is absent from notices but the paused-order alert names `repair_machine` then `activate_work_order` (`observe-views.ts:2069-2107`); the `NOTICE_TOOL_BY_CODE` entry is dead (F07).

**Ledger/NAV settlement.** Scheduled maintenance posts a balanced `repairs`/`cash` pair; condition restoration updates resale through `repairMachine`→`withRecomputedResale` (`engine/machinery.ts:244-253,286-298`). Breakdown itself posts no cost; repair does (stage 7).

**Exact source symbols.** `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS#machineHoursUntilService#machineMaintenanceCostCents#breakdownHazard#rollBreakdown#MACHINE_SERVICE_DISTANCE_KM#readyTickAfterDays`; `engine/machinery-system.ts#createMachinerySystem#runScheduledMaintenance#completeReadyRepairs`; `tools/registry/machinery.ts#schedule_maintenance`.

**Evidence class.** All source-verified; no runtime probe.

## Stage verdict

**Partially functional.** Hours-based service, maintenance pricing, breakdown hazard and downtime recovery are wired end to end. The advertised 500-km trigger is a dead constant (F06) and breakdown wear uses a hardcoded warm-season factor (F10).
