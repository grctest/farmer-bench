# 07 — Wear, service and breakdown

Stage verdict: **Fully functional (source-verified)**.
No runtime probe was performed.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Wear formula | `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1 + overloadUplift))` | `src/farmbench/engine/machinery.ts#applyMachineWear` | source-verified |
| Wear persists hours/condition | `machine.condition -= wearPoints`; `machine.engineHours += hours`; `withRecomputedResale` refreshes `resaleValueCents` | same | source-verified |
| Per-tick wear factor | `(freezing ? 4 : 0.5) × fuel-quality × fouling` | `src/farmbench/engine/machinery-system.ts` | source-verified |
| Attachment wears | machinery tick matches both power unit and `workingMachineId` (the bound picker), so the picker itself accrues hours/condition | `createMachinerySystem` machine map; `workingMachineId` | source-verified |
| Service interval | `MACHINE_SERVICE_INTERVAL_HOURS = 100`; `MACHINE_SERVICE_DISTANCE_KM = 500` | `src/farmbench/engine/machinery.ts` | source-verified |
| Service countdown | `machineHoursUntilService = max(0, 100 − (engineHours − lastServiceEngineHours))` | `#machineHoursUntilService` | source-verified |
| Service overdue gate | `machineServiceOverdue` true at 0 h or odometer ≥ 500 km; activation refuses `DUE_SERVICE`; `SERVICE_DUE` notice published | `#machineServiceOverdue`; `runScheduledMaintenance`; `machineCapabilityVerdict` | source-verified |
| Route to service | `schedule_maintenance` (`'E'`) stamps `maintenanceScheduled`; Night completes it | `src/farmbench/tools/registry/machinery.ts`; `#runScheduledMaintenance` | source-verified |
| Service debit | `machineMaintenanceCostCents` = max(dealer repair quote for condition gain, NAV uplift); debits `repairs`, credits `cash`; insufficient cash defers with `MAINTENANCE_DEFERRED` | `#runScheduledMaintenance`; `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` | source-verified |
| Service restores | `repairMachine(machine, 100 − condition, 0)`; resets `lastServiceEngineHours`, `odometerKm`, `maintenanceScheduled`; recomputes resale | same | source-verified |
| Breakdown hazard | `min(0.25, 0.01 + 0.15 × ((100 − condition)/100) × min(1, hours/10))`, 0 at 0 h | `src/farmbench/engine/machinery.ts#breakdownHazard` | source-verified |
| Breakdown cap 0.6 | `machineBreakdownProbability` layers regime neglect and cold risk, capped 0.6 | `#machineBreakdownProbability` | source-verified |
| Breakdown effect | machine `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, workshop job id; seeded `rollBreakdown` on a live tick | `createMachinerySystem`; `src/farmbench/engine/machinery.ts#rollBreakdown` | source-verified |
| Breakdown disclosure | paused order (`machine breakdown`), machine observation row `grounded`/`available`/`readyTick` with `enablingTool: 'repair_machine'` | `createMachinerySystem`; `observe-views.ts` machine view | source-verified |
| Engine hours only on work | `hours = operatingOrder?.lastProgressHours`; no progress → 0 wear | machinery tick | source-verified |
| Stone vibration / condition | picker is not special-cased for stone vibration; its wear uses the shared curve | same | source-verified |

## Trace

- **Engine mutation**: `applyMachineWear(machine, { hours, wearFactor, weather })`;
  machine may additionally get `outOfService` and a spill.
- **Scheduler/Night caller**: `createMachinerySystem` tick (all phases for wear,
  Night for service and lay-up); `runScheduledMaintenance` on Night.
- **Persisted state**: `condition`, `engineHours`, `lastServiceEngineHours`,
  `odometerKm`, `mudWorkHours`, `weatherWearDeltaPct`, `outOfService`, `readyTick`,
  `repairTimeDays`, `partsStatus`, `workshopJobId`, `maintenanceScheduled`.
- **Observation/alert**: machine view row (`condition`, `grounded`, `available`,
  `readyTick`, `enablingTool`); `SERVICE_DUE` and `MAINTENANCE_COMPLETED` notices.
- **Ledger/NAV**: wear cash accrues through `postWorkOrderCosts` (`repairs` debit
  per worked hour); service debits `repairs`/`cash`; resale recomputed.
- **Invariants**: machine seam validation in
  `src/farmbench/engine/state/invariants-foundation.ts`; condition 0..100.

## Notes

- The `dealerRepairQuoteCents` basis for a picker uses `realisticResaleValueCents`;
  a service restore cannot inflate NAV above the quoted debit because
  `machineMaintenanceCostCents` floors the quote at the NAV uplift.
- The picker is not in the `fouledImplement` set (till/plant only), so residue
  fouling never applies to stone-picking.
