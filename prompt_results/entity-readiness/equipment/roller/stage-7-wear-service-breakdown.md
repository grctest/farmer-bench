# Stage 7 — Wear, service and breakdown

Stage verdict: **Partially functional**. Evidence class: **source-verified**.

Wear (`min(5, hours × wearFactor × 0.1 × weatherMultiplier)`), breakdown hazard, cold wear factor, service countdown and the 2% + 12000¢ maintenance debit are all live on ticks. Two gaps: the 500 km service half of the advertised interval is entirely unwired (R-09), and service is only executed when the agent explicitly schedules it rather than automatically or as a dispatch gate.

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| Wear formula persists condition/hours | source-verified | `src/farmbench/engine/machinery.ts:175-198`; `src/farmbench/engine/machinery-system.ts:159-260` | Executed, Effective |
| `breakdownHazard` formula and live roll on tick, cap 0.6 with added risks | source-verified | `machinery.ts:201-211`; `machinery-system.ts:204-248` | Executed |
| Service due at 100 h; countdown truthful | source-verified | `machinery.ts:151-163`; `src/farmbench/engine/observe-alerts.ts:717-728` | Observable |
| Maintenance debits 2% + 12000¢ and resets hours | source-verified | `machinery.ts:152-153,166-172`; `src/farmbench/engine/machinery-system.ts:1139-1234` | Executed, Settled |
| 500 km interval has zero callers; odometer realism-only | source-verified | `machinery.ts:338,405-408,1375-1390`; `machinery-system.ts:973-988` | Effective (R-09) |
| Breakdown pause names repair + activate recovery | source-verified | `machinery-system.ts:262-290`; `src/farmbench/engine/observe-alerts.ts` (recovery alerts) | Recoverable |

## Full trace

- **Public tool / action + exact schema:** `schedule_maintenance` (domain `machinery`, action `schedule_maintenance`, phase `E`, generated schema with `machineId` and `dry_run`), `repair_machine`, `get_machinery_status`, `get_upkeep`.
- **Registration / availability predicate:** `machinery.ts:639`; no availability predicate; night-only execution at `machinery-system.ts:301-303`.
- **Handler:** `schedule_maintenance.invoke` `machinery.ts:645-676` (sets `maintenanceScheduled`); `runScheduledMaintenance` `machinery-system.ts:1139`.
- **Engine mutation:** `applyMachineWear` `machinery.ts:175`; `rollBreakdown` `machinery.ts:224`; `repairMachine` `machinery.ts:244`; `withRecomputedResale` `machinery.ts:286`; paused work orders `machinery-system.ts:262-290`.
- **Scheduler / Night caller:** `createMachinerySystem.run` `machinery-system.ts:149-374`; Night-only `runScheduledMaintenance`, `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure` at `:301-309`.
- **Persisted state + invariants:** `condition`, `engineHours`, `lastServiceEngineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `outOfService`, `readyTick`, `partsStatus`, `workshopJobId`; safe-integer sweep `invariants.ts:89`.
- **Observation / alert:** `hoursUntilService`/`dueInHours` `machinery.ts:245-246`; `due_service` deadline with `enablingTool: 'schedule_maintenance'` `observe-alerts.ts:717-728`; breakdown/recovery notices `machinery-system.ts:262-290`.
- **Ledger / NAV settlement:** wear posted as `repairs` debit in `postWorkOrderCosts` `scheduler/index.ts:1237-1248`; maintenance posts `repairs` debit / `cash` credit `machinery-system.ts:1196-1213`.
- **Exact source symbols:** `MACHINE_SERVICE_INTERVAL_HOURS` `machinery.ts:151`; `machineHoursUntilService` `machinery.ts:156`; `applyMachineWear` `machinery.ts:175`; `breakdownHazard` `machinery.ts:201`; `COLD_WEAR_MULTIPLIER` `machinery.ts:83`; `MACHINE_SERVICE_DISTANCE_KM` `machinery.ts:338`; `runScheduledMaintenance` `machinery-system.ts:1139`.

## Result

The hour-based wear/breakdown loop is live and settles. The advertised 500 km service interval is a dead constant (R-09 Medium) and overdue service is not a dispatch gate.
