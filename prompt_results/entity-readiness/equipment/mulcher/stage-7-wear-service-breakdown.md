# Stage 7 — Wear, service and breakdown

The machine must accumulate hours/condition, count down to 100-hour service, and
break down on a live tick with a disclosed alert. The wear and hazard math are
live; the advertised service quote is not the amount charged.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| `min(5, hours × wearFactor × 0.1 × weatherMultiplier)` persists hours/condition | `engine/machinery.ts#applyMachineWear` (175-198) | source-verified | Effective / Settled |
| Service interval 100 h; `machineHoursUntilService` counts down | `MACHINE_SERVICE_INTERVAL_HOURS` (151), `machineHoursUntilService` (156-163) | source-verified | Observable |
| Distance interval 500 km (odometer seam, `realism_v1` only) | `MACHINE_SERVICE_DISTANCE_KM` (338), `recordMachineDistanceKm` (1375-1390), `applyMachineOdometer` (machinery-system.ts:973-988) | source-verified | Effective (ruleset-scoped) |
| `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−c)/100) × min(1,h/10))` | `machinery.ts#breakdownHazard` (201-211) | source-verified | Effective |
| Night probability adds neglect/cold uplift and caps at 0.6 | `machinery-system.ts:204-217` | source-verified | Effective |
| Breakdown fires via seeded `rollBreakdown` and pauses orders with `machine breakdown` | `machinery.ts#rollBreakdown` (224-241); `machinery-system.ts:219-248,262-290` | source-verified | Executed / Recoverable |
| Service cost advertised 2% + 12,000¢, but Night charges full recondition quote | `machinery.ts#machineMaintenanceCostCents` (166-172); `machinery-system.ts#runScheduledMaintenance` (1139-1233), quote at 1151-1164 | source-verified | Effective — **MUL-004** |
| Overdue service is observable but does not gate work | `observe-alerts.ts:717-720`; `shop.ts:209,284,409`; `machineServiceOverdue` (machinery.ts:406-408) has no callers | source-verified | Observable — **MUL-011** |

## Full trace

- **Public tool/action + exact schema.** `schedule_maintenance` (`action:
  schedule_maintenance`, phase `E`, closed schema includes `machineId`);
  `get_machinery_status` and `get_observation` expose `hoursUntilService`,
  `dueInHours`, `maintenanceScheduled`; `repair_machine` is the breakdown
  recovery tool (stage 8).
- **Registration / availability predicate.** `schedule_maintenance` is order 47
  in `machineryToolEntries` (`machinery.ts:636-678`); `phase:'E'` limits it to
  evening, after which the Night tick executes it.
- **Handler.** `schedule_maintenance.invoke` refuses duplicate scheduling and
  stamps `maintenanceScheduled: true`; it advertises
  `machineMaintenanceCostCents(machine)` as `costCents` (`machinery.ts:672`).
- **Engine mutation.** At Night, `runScheduledMaintenance` computes
  `partsCents = repairQuoteCents(fullConditionValueCents, 100−condition, false)`,
  `fixedFeeCents = 12,000`, charges
  `max(partsCents+fixedFee, purchaseCost×0.02+12,000)`, then calls
  `repairMachine(machine, 100−condition, 0)` — restoring condition to 100 and
  resetting `lastServiceEngineHours` (machinery-system.ts:1151-1213).
- **Scheduler / Night caller.** `createMachinerySystem#run` calls
  `runScheduledMaintenance` only at `clock.phase === 'night'` (301-303). Wear is
  applied earlier in the same pass (159-260). `completeReadyRepairs` runs first
  (155) so downtime elapses before new work.
- **Persisted state + invariants.** `engineHours`, `lastServiceEngineHours`,
  `condition`, `resaleValueCents`, `fullConditionValueCents`, `outOfService`,
  `readyTick` all persist; invariants check non-negative integers and
  `boundMachineIds` uniqueness (`invariants.ts:842`).
- **Observation / alert.** `DUE_SERVICE` alert with enabling tool
  `schedule_maintenance` (`observe-alerts.ts:717-720,1517`);
  `MAINTENANCE_DEFERRED`/`MAINTENANCE_COMPLETED` notices
  (`machinery-system.ts:1175-1231`); breakdown alert names `repair_machine`
  plus `activate_work_order` (`tools.md`, `observe-alerts.ts:1499`).
- **Ledger / NAV settlement.** `repairs` debit / `cash` credit for the service
  (`machinery-system.ts:1196-1213`); NAV follows the recomputed
  `resaleValueCents` (`scoring.ts:461-462`).
- **Exact symbols:** `applyMachineWear`, `MACHINE_SERVICE_INTERVAL_HOURS`,
  `machineHoursUntilService`, `machineMaintenanceCostCents`, `breakdownHazard`,
  `rollBreakdown`, `runScheduledMaintenance`, `schedule_maintenance`,
  `machineServiceOverdue`.
- **Evidence class:** source-verified.

## Gate results

Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL (quote drift
MUL-004) · Observable PASS · Settled PASS · Repeatable PASS.

**Stage verdict: partially functional.** Findings MUL-004, MUL-011.
