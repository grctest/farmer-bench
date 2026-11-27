# Stage 6 — Wear, service and breakdown

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

Condition-driven wear, grounding at condition < 40, the 100-hour service interval, 2% + 12,000¢ service cost, breakdown hazard `min(0.25, 0.01 + 0.15×((100−condition)/100)×min(1,hours/10))` with neglect uplift and 0.6 cap, 2-day (5 if condition < 20) downtime, and bound-order pausing are all live. The advertised **500 km** service interval is unwired in `standard` (`machineServiceOverdue` and `MACHINE_SERVICE_DISTANCE_KM` have no callers), and the breakdown roll is skipped on a completing order (F-01).

## Evidence matrix

| Gate | Evidence | Exact source symbols / lines | Class | Result |
|---|---|---|---|---|
| Exposed | `get_machinery_status` exposes `hoursUntilService`, `grounded`, `outOfService`, `readyTick`, `partsStatus`; `schedule_maintenance` (E), `repair_machine` (M/A/E) | `tools/registry/machinery.ts:239-300, 639-678`; `tools/registry/machinery-repair.ts:29-296` | source-verified | Pass |
| Reachable | `machineGrounded` < 40 blocks activation and auto-dispatch; out-of-service blocks binding; service schedulable with cash guard | `tools/registry-work-order-activation.ts:113-128`; `engine/scheduler/machine-capability.ts:74-92`; `tools/registry/machinery.ts:645-675` | source-verified | Pass |
| Executed | Night machinery system rolls breakdown and applies wear; `runScheduledMaintenance` at Night; `completeReadyRepairs` at every tick | `engine/machinery-system.ts:200-260, 301-303, 492-533, 1139-1235` | source-verified | Partial (roll skipped at completion) |
| Effective | `wearPoints` formula, `condition` fall, `outOfService` true, `readyTick = ticks + days*4`, bound orders paused with `machine breakdown` | `engine/machinery.ts#applyMachineWear:175-198`, `#breakdownHazard:201-211`; `engine/machinery-system.ts:229-247, 262-275`; `engine/machinery.ts#readyTickAfterDays:645-653` | source-verified | Partial |
| Observable/recoverable | `MACHINE_BREAKDOWN` notice maps to `repair_machine`; `paused_operator` order surfaces both `repair_machine` and `activate_work_order`; `DUE_SERVICE` → `schedule_maintenance` | `engine/observe-alerts.ts:1499, 1515-1517`; `lat.md/tools.md` observation design; `engine/observe-views.ts:2212-2227` | source-verified | Pass |
| Settled/durable | Maintenance posts `repairs` debit / `cash` credit and sets `lastServiceEngineHours`; breakdown stores `outOfService`, `readyTick`, `partsStatus`, `workshopJobId` | `engine/machinery-system.ts:1196-1232, 231-247` | source-verified | Pass |
| Repeatable/economical | Hazard additive with neglect/cold capped at 0.6; deterministic seed/stream; service cost integer cents | `engine/machinery-system.ts:204-217`; `engine/machinery.ts#machineryNeglectUpliftPct:416-426` | source-verified | Pass |

## Complete trace

- **Public tool/action + exact schema.** `schedule_maintenance` (machinery, action `schedule_maintenance`, phase `E`); provider keys `machineId`/`machine_id`. `repair_machine` (stage 7) is the recovery action. `get_machinery_status` (`*`) discloses service due, grounded, out-of-service.
- **Registration / availability predicate.** `tools/registry/machinery.ts:636-679` (`schedule_maintenance`), `:635` (`...repairToolEntries`); single registrations, no placeholder, phase as above.
- **Handler.** `schedule_maintenance.invoke` (`tools/registry/machinery.ts:645-677`) sets `maintenanceScheduled: true`, returns `machineMaintenanceCostCents(machine)`; duplicate schedule rejected with `MAINTENANCE_ALREADY_SCHEDULED`.
- **Engine mutation.** `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151` (100), `#machineHoursUntilService:156-163`, `#machineMaintenanceCostCents:166-172` (`round(value*0.02) + 12000`), `#applyMachineWear:175-198`, `#breakdownHazard:201-211`, `#machineGrounded:401-403`, `#GROUNDED_CONDITION:332` (40), `#readyTickAfterDays:645-653`, `#machineryNeglectUpliftPct:416-426`, `#machineryNeglectUpliftWithLedger:1332-1356`.
- **Scheduler/Night caller.** `createMachinerySystem.run` (`engine/machinery-system.ts:144-376`): only active orders with `lastProgressTick === clock.ticks` accrue hours; `rollBreakdown` seeded draw (`:220-228`); breakdown sets `outOfService`, `readyTick` 2 days (5 if condition < 20), `partsStatus` from spare-parts lot, and pauses active/reserved orders (`:262-275`). `runScheduledMaintenance` runs when `clock.phase === 'night'` (`:301-303`, body `:1139-1235`); `completeReadyRepairs` returns machines to service at every tick (`:155`, `:492-533`). `recordMachineDistanceKm` runs at Night only under `realism_v1` (`:305-308`, `:973-988`).
- **Persisted state + invariants.** `lastServiceEngineHours`, `maintenanceScheduled`, `outOfService`, `readyTick`, `partsStatus`, `workshopJobId`, `expressRequested` on `MachineState`; `assertStateInvariants` enforces bound-machine uniqueness and non-negative money.
- **Observation/alert.** `schedule_maintenance` result names `scheduledFor: 'night'`; `DUE_SERVICE` and `shop:due_service` notices map to `schedule_maintenance` (`engine/observe-alerts.ts:717-721, 1515-1517`); `MACHINE_BREAKDOWN` → `repair_machine` (`:1499`).
- **Ledger/NAV settlement.** Scheduled maintenance posts `repairs` debit / `cash` credit once (`:1196-1212`), with insufficient-cash deferral (`:1165-1188`). Resale recomputed from the stable `fullConditionValueCents` basis via `withRecomputedResale`; NAV bucket sums `resaleValueCents` (`engine/scoring.ts:461-462`).
- **Exact source symbols.** `engine/machinery.ts#machineHoursUntilService:156`, `#machineMaintenanceCostCents:166`, `#applyMachineWear:175`, `#breakdownHazard:201`, `#machineGrounded:401`, `#MACHINE_SERVICE_DISTANCE_KM:338`, `#machineServiceOverdue:405-408`, `#recordMachineDistanceKm:1375-1390`; `engine/machinery-system.ts#createMachinerySystem:144`, `#completeReadyRepairs:493`, `#runScheduledMaintenance:1139`; `engine/scheduler/index.ts:1596-1601`; `tools/registry/machinery.ts#schedule_maintenance:639`.
- **Evidence class.** **source-verified**; 100 h / 500 km / 2% / 12,000¢ / 40 are pinned in source (**committed-artifact** only as source constants). No **runtime-probed** claim.

## Notes / caveats

- **F-06:** `machineServiceOverdue` (`:405-408`) checks hours only; `MACHINE_SERVICE_DISTANCE_KM` (`:338`) and `recordMachineDistanceKm` are `realism_v1`-only, so the sprayer's "service every 100 engine-hours or 500 km" is half-wired in `standard`. Positive regression: a sprayer at 99 h but 510 km should be service-due; today it is not.
- Breakdown hazard is `min(0.25, ...)` inside `breakdownHazard`; the machinery system then adds neglect/cold and caps the **total** at 0.6 (`engine/machinery-system.ts:216`) — both caps are present and source-verified.
- Because `completeWorkOrder` nulls `machineId`, the completion tick never rolls a breakdown and applies wear with a fixed 0.5 factor (`engine/scheduler/index.ts:1596-1601`) — F-01.
