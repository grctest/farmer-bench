# Stage 6 — Wear, service and breakdown

**Stage verdict: Partially functional (helpers live, parlor unreachable).** Every published formula exists and is correct in source: `applyMachineWear` adds `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`, service interval is 100 h, cold wear factor is 2 vs 0.5 mild, `breakdownHazard` is `min(.25, .01 + .15 × ((100-condition)/100) × min(1,h/10))`, and condition bands/grounding are implemented. None of it is driven by milking: a parlor's hours never advance, so it never wears, breaks down, grounds or slows.

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Wear formula | `baseWear = hours × wearFactor × 0.1`; `wearPoints = min(5, baseWear × weatherMultiplier)` | `src/farmbench/engine/machinery.ts:175-198` | source-verified |
| Cold vs mild factor | `wearFactor = freezing ? COLD_WEAR_MULTIPLIER(2) : 0.5` | `src/farmbench/engine/machinery-system.ts:218,249` | source-verified |
| Service at 100 h | `MACHINE_SERVICE_INTERVAL_HOURS = 100`; `machineHoursUntilService` | `machinery.ts:151-163` | source-verified |
| 500 km distance service | `MACHINE_SERVICE_DISTANCE_KM = 500`; odometer only in `realism_v1` Night pass on active orders | `machinery.ts:338`; `machinery-system.ts:973-988` | source-verified (defect MP-11) |
| Breakdown hazard & 0.6 cap | Helper caps .25; machinery system adds neglect+cold and caps .6 | `machinery.ts:201-211`; `machinery-system.ts:204-217` | source-verified |
| Work-rate / grounding | Condition bands 1 / 0.8–0.9; `GROUNDED_CONDITION=40`; both used only by scheduler work orders | `machinery.ts:214-221,331-332,401-403`; `src/farmbench/engine/scheduler/index.ts:600`; `src/farmbench/engine/scheduler/capacity.ts:65,91` | source-verified (defect MP-01) |
| Parlor hours from milking | No caller; `collectLivestock` never calls `applyMachineWear` or increments `engineHours` | `registry-livestock.ts:664-1002`; `machinery-system.ts:159-166` | source-verified (defect MP-02) |
| Service trigger live? | `schedule_maintenance` is an ungated Evening tool; `runScheduledMaintenance` restores to 100 at Night | `src/farmbench/tools/registry/machinery.ts:636-678`; `machinery-system.ts:1139-1234` | source-verified (defect MP-11) |

## Full trace

- **Public tool / action + exact schema.** `schedule_maintenance` (`machinery`, `schedule_maintenance`, `E`) accepts `machineId`; `get_machinery_status` (`*`) reports hours-until-service, grounded and out-of-service. No tool binds the parlor to a milking work order.
- **Registration / availability predicate.** `schedule_maintenance` once at `registry/machinery.ts:636-678`; no `available`/`prerequisite`, so any phase-E session may schedule service regardless of hours or condition.
- **Handler.** `schedule_maintenance.invoke` only stamps `maintenanceScheduled: true` and reports `machineMaintenanceCostCents` (`registry/machinery.ts:645-675`).
- **Engine mutation.** `createMachinerySystem.run` applies wear only to machines with an active order whose `lastProgressTick === clock.ticks` and `lastProgressHours > 0` (`machinery-system.ts:159-166,249`); rolls breakdown and pauses the bound order (`204-248,262-290`). At Night, `runScheduledMaintenance` restores condition to 100, clears `outOfService`, stamps `lastServiceEngineHours`, and posts cost (`1139-1234`).
- **Scheduler / Night caller.** Wear and breakdown run every tick in the machinery system (slot 9 of `CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/tick.ts:26-43`). Maintenance and lay-up/cold exposure run only at Night (`machinery-system.ts:301-309`).
- **Persisted state + invariants.** `engineHours`, `lastServiceEngineHours`, `condition`, `outOfService`, `readyTick`, `partsStatus`, `maintenanceScheduled` are `MachineState` seams; safe-integer money and unique machine ids are checked by `assertStateInvariants` (`invariants.ts:795,896-904`).
- **Observation / alert.** `observe-alerts.ts:717-720` emits a `shop:due_service` alert when service hours run out; `MACHINE_BREAKDOWN` maps to `repair_machine` (`observe-alerts.ts:1499`); `get_machinery_status` exposes `grounded` (`registry/machinery.ts:248`).
- **Ledger / NAV settlement.** Service cost is `2% of full-condition value + 12,000¢` plus a parts component (`machinery.ts:151-172`; `machinery-system.ts:1152-1164`), posted repairs/cash once; wear lowers `resaleValueCents` through `withRecomputedResale` (`machinery.ts:286-315`), so NAV would respond — if wear ever occurred.
- **Exact symbols / evidence class.** All **source-verified**; no runtime wear or breakdown draw was probed.
