# Stage 6 — Wear, service and breakdown

**Verdict:** Mostly functional. Wear, condition-driven hazard, grounding, fuel burn, scheduled service cost/time and breakdown recovery notices are live. Service/condition alerts are hours-based and the breakdown path is per-machine.

## Persona basis
Seed none executed (runtime not re-probed); `standard`; opening `standard`; 365-day horizon. Evidence: source-verified.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + schema | `get_machinery_status` (`tools/registry/machinery.ts:184-300`); `schedule_maintenance` (`:639+`); `refuel` (`registry/machinery-logistics.ts:185`); schema `machineId`, `conditionGain`, `vendor`, `express` for repair | source-verified |
| Registration / availability | machinery domain tools phase `M/A/E`; `TOOL_REGISTRY` unique; `availableToolsForState` phase filter | source-verified |
| Handler | `schedule_maintenance`, `refuel` set maintenance/fuel flags; `calibrate_equipment` | source-verified |
| Engine mutation | `applyMachineWear` (`machinery.ts:175-198`) condition − wearPoints, `engineHours` add, `withRecomputedResale`; `breakdownHazard` (`:201-211`) condition factor; `rollBreakdown` (`:224-241`) seeded; `machineGrounded` (`:401-403`) condition<40; `machineFuelBurnL` (`:971-995`); `runScheduledMaintenance` (`machinery-system.ts:1139+`) | source-verified |
| Scheduler / Night caller | `createMachinerySystem` per-tick (`machinery-system.ts:180-260`): burn, hazard, wear, outOfService/readyTick, pauses work orders (`:262-275`); `applyCalibrationConsequences` (`:297`); `applyCombineLoss` (`:298`); capacity excludes grounded (`scheduler/capacity.ts:65,91`); dispatch excludes grounded (`scheduler/machine-capability.ts:81-92`) | source-verified |
| Persisted state + invariants | `condition`, `engineHours`, `lastServiceEngineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `outOfService`, `readyTick`, `fuelTankL`, `maintenanceScheduled` (`machinery.ts:186-197,231-247`); resale non-negative safe-int (`invariants.ts:896-902`) | source-verified |
| Observation / alert | `machineHoursUntilService` deadline `due_service` enabling `schedule_maintenance` (`observe-alerts.ts:717-727`); breakdown alert `MACHINE_BREAKDOWN → repair_machine` (`observe-alerts.ts:1499`); cold-start/mud/laid-up alerts (`:921-947`); `get_machinery_status` condition/resale (`registry/machinery.ts:291-299`) | source-verified |
| Ledger / NAV settlement | fuel/wear ledger costs posted in scheduler (`scheduler/index.ts`); scheduled service posts repairs/cash (`machinery-system.ts#runScheduledMaintenance`); NAV machinery bucket from resale (`scoring.ts:461-462`) | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Condition degrades from actual work hours/acres | `applyMachineWear` hours×wearFactor×0.1 capped 5 (`machinery.ts:179-183`); live calls `machinery-system.ts:232,249`, `scheduler/index.ts:1597` | source-verified | Executed / Effective | PASS |
| `breakdownHazard` consults condition | conditionFactor `(100-condition)/100` (`machinery.ts:208`); live call `machinery-system.ts:204` with neglect uplift (`:205-217`) | source-verified | Effective | PASS |
| `machineGrounded` removes broken header from capacity | `machinery.ts#machineGrounded:401-403`, consumed `scheduler/capacity.ts:65,91` and `machine-capability.ts:81-92` | source-verified | Effective | PASS |
| `machineFuelBurnL` reflects combine+header load | `machinery.ts:971-995`, live `machinery-system.ts:198-202` and `workOrderFuelBurnL:430-454`; header has null fuel rate so combine rate is the posting basis (`equipment.json:668`; `machinery-system.ts#fuelRateLPerHour:379-398`) | source-verified | Effective | PARTIAL — header is passive (no separate tank/rate), acceptable for mounted implement. |
| Scheduled service is a reachable work order with cost/time | `schedule_maintenance` tool; `runScheduledMaintenance` (`machinery-system.ts:1139+`) posts repairs/cash; deadline enabling tool (`observe-alerts.ts:717-727`) | source-verified | Reachable / Executed | PASS |
| Alert published before failure, not after | `due_service` fires at hours-until-service ≤0 (`observe-alerts.ts:718`); condition-based imminent-service alert absent — no `condition<X` alert, only post-breakdown `MACHINE_BREAKDOWN` | source-verified | Observable | PARTIAL (Low: hours proxy only) |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PASS · Observable PARTIAL · Settled PASS · Repeatable PASS.

## Findings
No new High/Critical here; F-02 affects switch time; condition-only service alert is a Low documentation/observability gap (see `findings-and-fixes.md` F-11).
