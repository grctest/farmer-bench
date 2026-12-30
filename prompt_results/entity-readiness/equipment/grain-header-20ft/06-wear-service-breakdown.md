# 6. Wear, service and breakdown

## Scope

Condition 60 starting point, wear from real hours, condition-driven breakdown,
grounding, fuel burn, reachable service with cost and time, and pre-failure
observation.

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Wear reduces condition from worked hours | `applyMachineWear` (`machinery.ts:252`) uses `hours × wearFactor × 0.1`, capped 5 points per pass, recomputes resale | source-verified | pass |
| Night wear pass runs | `createMachinerySystem` (`machinery-system.ts:549,570`) applies wear to worked machines | source-verified | pass |
| Condition affects breakdown | `breakdownHazard` (`machinery.ts:288`) `(100-condition)/100`; header uses steeper `headerBreakageHazard` (`machinery.ts:338`) via `isHeaderMachine` | source-verified | pass |
| Neglect and cold uplifts | `machineryNeglectUpliftPct` and `COLD_START_UPSET_PCT`/`COLD_WEAR_MULTIPLIER` feed `machineBreakdownProbability` (cap 0.6) | source-verified | pass |
| Grounded header removes capacity | `machineGrounded` (<40) in `capacityResourcesForState` and `machine-capability.ts` | source-verified | pass |
| Fuel burn reflects machine load | `machineFuelBurnL` (`machinery.ts:1627`) uses `fuelRateLPerHour` + calibration/terrain/quality uplifts; `machineWeightFuelUpliftPct` uses configured implement/ballast weight | source-verified | pass |
| Header mass in fuel uplift | Header publishes no weight; mounting cannot raise weight uplift | source-verified | **fail (GHA-01, Low)** |
| Work-rate degradation by condition | `machineWorkRateFactor` (`machinery.ts:362`) 0.8–0.9 in 40–69, 0 below 40, called by `scheduler/index.ts` and `crop-operations.ts` | source-verified | pass |
| Service reachable with cost and time | `schedule_maintenance` (`machinery.ts:1733`) requires due clock, stamps `maintenanceScheduled`; Night posts `machineMaintenanceCostCents` and resets clock | source-verified | pass |
| Service is a work order | No; it is a Night action on the existing machine | source-verified | **partial (GHA-04, Low)** |
| Observation publishes condition + imminent-service alert | `get_machinery_status` condition/dueInHours; `observe-alerts.ts:1991` `machine:condition_service:<id>` when condition < 70 (high < 50); `SERVICE_DUE` notice for overdue | source-verified | pass |

## Full trace

- **Exposed tools:** `get_machinery_status`, `schedule_maintenance`,
  `refuel`, `lay_up_machine`, `configure_machine`.
- **Handler:** `schedule_maintenance` validates `machineServiceOverdue` and
  stamps `maintenanceScheduled`.
- **Engine mutation:** `applyMachineWear` writes condition, engineHours,
  resale; `headerBreakageHazard` / `breakdownHazard` drive the Night
  breakdown roll in `createMachinerySystem`; `machineGrounded` gates
  activation.
- **Scheduler/Night:** `createMachinerySystem` runs every phase for
  `applyMachineOdometer` (line ~723) and wear/breakdown; the Night maintenance
  pass prices and heals.
- **Persisted state:** `condition`, `engineHours`,
  `lastServiceEngineHours`, `odometerKm`, `maintenanceScheduled`,
  `winterExposureEligible`, `mudWorkHours`, `coldStartRiskPct`.
- **Observation/alert:** `get_machinery_status` and `machine:condition_service`
  plus `SERVICE_DUE`.
- **Ledger/NAV:** service debits `repairs` / credits `cash` via `postLedgerEntry`;
  condition change recomputes `resaleValueCents` for NAV.
- **Evidence class:** source-verified.

## Stage verdict

**Partially functional.** Wear, breakdown, grounding, fuel and observation are
live. Service is priced but is a Night action rather than a work order
(GHA-04), and header mass does not raise fuel burn (GHA-01).
