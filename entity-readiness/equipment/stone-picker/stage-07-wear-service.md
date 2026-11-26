# Stage 7 — Wear, service and breakdown

**Status: Partially functional.** Wear, hours, breakdown hazard and the live-tick
roll are fully wired. The advertised 500 km service trigger has no live caller and
the scheduled-maintenance debit is not the stated "2% + 12000¢".

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `applyMachineWear = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`, hours/condition persisted | source-verified | `engine/machinery.ts#applyMachineWear` 175-198 | pass |
| Service due at 100 engine-hours **or 500 km** | source-verified | `MACHINE_SERVICE_INTERVAL_HOURS=100` (151), `machineHoursUntilService` 156-163; `MACHINE_SERVICE_DISTANCE_KM=500` (338) and `machineServiceOverdue` (406-408) have **no callers outside machinery.ts**; odometer is `realism_v1`-only (`machinery-system.ts:973-987`) | partial — 500 km dead (SP-06) |
| `machineHoursUntilService` counts down truthfully | source-verified | `machinery.ts:156-163`; `get_machinery_status` reports `hoursUntilService`/`dueInHours` (`machinery.ts:245-246`) | pass |
| `runScheduledMaintenance` debits 2% of machine value + 12,000¢ | source-verified | `machineMaintenanceCostCents` 166-172 = 2% + 12,000; but `runScheduledMaintenance` 1149-1164 charges `max(parts + fee, machineMaintenanceCostCents)` where `parts = fullConditionValue × (100−condition)/100` | **fail (SP-05)** |
| `breakdownHazard` formula and 0.6 cap evaluated on a live tick with alert | source-verified | `machinery.ts#breakdownHazard` 201-211 (base cap 0.25); `machinery-system.ts:204-217` adds neglect + cold risk then `Math.min(0.6, ...)`; `rollBreakdown` 220-228; `pausedReason='machine breakdown'` 262-275 | pass |
| Stone-load vibration link | source-verified | wear/hazard use condition/hours/weather only; no stone-load input to `breakdownHazard` or `applyMachineWear` | partial — indirect via condition loss only |

## Full trace

- **Public tool/action + exact schema.** `schedule_maintenance` (action
  `schedule_maintenance`, phase `E`, key `machineId`), `get_machinery_status` (hours
  until service, maintenanceScheduled, grounded). `repair_machine` is stage 8.
- **Registration/availability.** schedule tool in `machineryToolEntries`
  (`machinery.ts:636-678`); phase `E` only; no state predicate.
- **Handler.** `schedule_maintenance.invoke` flips `maintenanceScheduled: true`
  (`machinery.ts:645-675`) and reports `costCents = machineMaintenanceCostCents(machine)`
  (2% + 12,000), which **under-reports** what Night will actually charge (SP-05).
- **Engine mutation.** Night `runScheduledMaintenance` restores condition to 100,
  resets `lastServiceEngineHours`, clears the flag and posts `repairs`/`cash`
  (`machinery-system.ts:1138-1235`); when cash is short it clears the flag and emits
  `MAINTENANCE_DEFERRED` (1165-1188).
- **Scheduler/Night caller.** `createMachinerySystem.run` calls
  `runScheduledMaintenance` on `clock.phase === 'night'` (`machinery-system.ts:301-303`);
  wear and breakdown run every tick for machines with an active order
  (`machinery-system.ts:159-260`). `runTick` validates invariants after all systems
  (`tick.ts:99-105`).
- **Persisted state + invariants.** `engineHours`, `lastServiceEngineHours`,
  `condition`, `resaleValueCents`, `mudWorkHours`, `weatherWearDeltaPct`,
  `outOfService`, `readyTick`. `assertNonNegative` on resale/purchase
  (`invariants.ts:896-904`).
- **Observation/alert.** `get_machinery_status` reports `hoursUntilService`,
  `maintenanceScheduled`, `grounded`, `weatherWearDeltaPct`
  (`machinery.ts:245-257,285-286`); `MAINTENANCE_DEFERRED`/`MAINTENANCE_COMPLETED`
  notices; mud alert `observe-alerts.ts:940-948`. No dedicated breakdown alert beyond
  the paused work-order alert documented in `lat.md/tools.md:24`.
- **Ledger/NAV settlement.** scheduled maintenance posts `repairs` debit / `cash`
  credit at `machinery-system.ts:1196-1212`; wear cost posted per order at
  `scheduler/index.ts:1237-1248`. NAV reads condition-derived resale (`scoring.ts:461`).
- **Exact source symbols.** `engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#rollBreakdown`, `#machineHoursUntilService`, `#machineMaintenanceCostCents`, `#machineServiceOverdue`, `#MACHINE_SERVICE_DISTANCE_KM`; `engine/machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#applyMachineOdometer`, `#completeReadyRepairs`; `tools/registry/machinery.ts#scheduleMaintenance`.
- **Evidence class.** source-verified; arithmetic examples (condition 58 → 0.86 rate
  factor, 0.073 hazard at ≥10 h; 40-acre 3 ac/h pass ≈ 13.3 h per 100 h service
  interval) are source-derived, not probed.
