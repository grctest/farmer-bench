# Stage 6 — Wear, service and breakdown

**Stage verdict: Partially functional.** The wear/service/breakdown/grounding mechanics are fully implemented and live for machines bound to progressed work orders. Because no shipped path binds the mixer to mixing work (TM-01), mixing a ration never wears it, burns service hours, triggers a breakdown, or slows output (TM-05).

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| `applyMachineWear` formula | `min(5, hours × wearFactor × 0.1 × weatherMultiplier)`; condition and resale recomputed | `src/farmbench/engine/machinery.ts:175-198,181-183` | source-verified |
| Cold factor 2 / mild 0.5 | `COLD_WEAR_MULTIPLIER = 2`; scheduler/machinery system picks `freezing ? 2 : 0.5` | `src/farmbench/engine/machinery.ts:83`, `src/farmbench/engine/machinery-system.ts:218`, `src/farmbench/engine/scheduler/index.ts:1597-1600` | source-verified |
| Service at 100 h / 500 km | `MACHINE_SERVICE_INTERVAL_HOURS=100`, `MACHINE_SERVICE_DISTANCE_KM=500`; hours tracked from `lastServiceEngineHours` | `src/farmbench/engine/machinery.ts:151-163,338` | source-verified |
| Service cost 2% of value + 12,000¢ | `PROVISIONAL_SERVICE_PARTS_RATE=0.02`, `PROVISIONAL_SERVICE_FEE_CENTS=12_000` | `src/farmbench/engine/machinery.ts:152-172` | source-verified |
| `breakdownHazard` formula/cap | `min(.25, .01 + .15 × ((100-condition)/100) × min(1, hours/10))`; system caps combined probability at 0.6 | `src/farmbench/engine/machinery.ts:200-211`, `src/farmbench/engine/machinery-system.ts:204-217` | source-verified |
| `machineWorkRateFactor` live | 1 at ≥70; 0.8–0.9 at 40–69; used in scheduler progress | `src/farmbench/engine/machinery.ts:214-221`, `src/farmbench/engine/scheduler/index.ts:600` | source-verified |
| Grounding | `GROUNDED_CONDITION=40`; `machineGrounded` blocks capability binding | `src/farmbench/engine/machinery.ts:332,400-403`, `src/farmbench/engine/scheduler/machine-capability.ts:81-92` | source-verified |
| Live caller requires active order | `machinery-system.ts` reads `order.machineId && status==='active' && lastProgressTick===clock.ticks`; hours > 0 | `src/farmbench/engine/machinery-system.ts:159-167` | source-verified (defect TM-05) |

## Full trace

- **Public tool / action + exact schema.** `schedule_maintenance` (`src/farmbench/tools/registry/machinery.ts:639-676`, phase `E`) accepts `machineId`; `get_machinery_status` reports `hoursUntilService`, `grounded`, `condition`, `engineHours`.
- **Registration / availability predicate.** Both are single machinery-domain entries; `runScheduledMaintenance` executes only at night when `maintenanceScheduled === true` (`src/farmbench/engine/machinery-system.ts:301-303,1139-1189`).
- **Handler.** `schedule_maintenance` stamps `maintenanceScheduled`, returns the engine cost estimate; `repair_machine` (stage 7) is the condition-restoring handler. No handler stamps wear from a ration mix.
- **Engine mutation.** `applyMachineWear` reduces condition, increments `engineHours`, and writes `mudWorkHours`/`weatherWearDeltaPct` on bad ground; a breakdown stamps `outOfService`, `readyTick`, `partsStatus`, `workshopJobId` (`src/farmbench/engine/machinery-system.ts:219-259`). A grounded machine's `condition` fails `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:74-92`).
- **Scheduler / Night caller.** `createMachinerySystem` is in `CANONICAL_SYSTEM_ORDER` at index 8 (`src/farmbench/engine/tick.ts:29-47`) and advances every tick via `runTick` (`tick.ts:96-124`). `machineWorkRateFactor` scales progressed field hours (`src/farmbench/engine/scheduler/index.ts:600`).
- **Persisted state + invariants.** `condition`, `engineHours`, `lastServiceEngineHours`, `mudWorkHours`, `outOfService`, `readyTick` are MachineState seams (`src/farmbench/engine/state/land-state.ts:34-79`); each tick ends in `assertStateInvariants` (`src/farmbench/engine/tick.ts:119-122`).
- **Observation / alert.** `get_machinery_status` publishes all of the above (`src/farmbench/tools/registry/machinery.ts:239-300`); `observe-alerts.ts:717-721` raises shop due-service alerts and `machine:cold_start` / `machine:mud` alerts (`observe-alerts.ts:921-945`); breakdown pauses name `repair_machine` + `activate_work_order`.
- **Ledger / NAV settlement.** Wear posts `repairs` expense via `postWorkOrderCosts` (`src/farmbench/engine/scheduler/index.ts:1577-1585`); service posts repairs/cash (`src/farmbench/engine/machinery-system.ts:1189-1235`); condition reduces `resaleValueCents` and therefore NAV (`src/farmbench/engine/scoring.ts:461-462`).
- **Exact symbols / evidence class.** All **source-verified**; a worn or broken mixer at runtime is **not re-probed**.
