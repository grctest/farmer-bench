# Stage 07 — Power and load

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Rated draw = 8 kW from the profile | `automation-profiles.ts#AUTOMATION_POWER_KW['grain_dryer_controller']` (8) | source-verified |
| Fleet load sums serviced assets only | `power-system.ts#installedAutomationLoadKw` (filters `conditionPct > 0`) | source-verified |
| `automationLoadKw` wraps that authority | `automation-assets.ts#automationLoadKw` | source-verified |
| `automationLoadWithinBackup` wraps the single availability gate | `automation-assets.ts#automationLoadWithinBackup` → `powerAvailable` | source-verified |
| Grid-up → available; grid-down needs usable generator and capacity ≥ load | `power-system.ts#powerAvailable` | source-verified |
| Generator usable = switch + kW + fuel + healthy source | `power-system.ts#generatorUsable` | source-verified |
| Outage with insufficient backup → Night `power_unavailable`, no effect | `automation.ts#runNightAutomations` | source-verified |
| Agent can report an outage | `operations.ts#report_grid_outage` (order 79, phase `*`, `REQUIRED_TOOL_ARGS` has `days`) | source-verified |
| Agent can see load, backup capacity and availability | `get_automation_status` (`totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`), `get_power_status` (`available`, `generatorKw`, `generatorFuelL`, `autoTransfer`) | source-verified |
| No power seam = legacy permissive | `power-system.ts#powerAvailable` (`power === undefined → true`) | source-verified |
| Outage night burns generator fuel and wears the transfer switch | `power-system.ts#advancePowerNight` | source-verified |

## Complete trace

1. `get_automation_status` reports `totalLoadKw` = `automationLoadKw(state)` (8 kW
   for one controller), `backupCapacityKw` from `extendedSystems.power`, and
   `loadWithinBackup`/`backupCoversLoad`.
2. `get_power_status` reports `available`, `generatorKw`, `generatorFuelL`,
   `autoTransfer`, `installedSwitchConditionPct`, `lowReserveAlert`,
   `lastNightExecutions` and the enabling tool `settle_power_export`.
3. `report_grid_outage` (tool) → `power-system.ts#reportGridOutage` sets
   `gridUp: false`, `outageDaysRemaining` (1..30), `cause`, and resets the
   receipt counters; `ALREADY_OUT` is mapped to `PRECONDITION_FAILED` unless
   `extend: true`. It returns `powerAvailable: powerAvailable(result.state)`.
4. At Night, `runNightAutomations` checks
   `!powerAvailable(next) || !automationLoadWithinBackup(next)` before running
   the dryer. On failure it pushes an execution with reason
   `'power_unavailable'` and appends one `POWER_UNAVAILABLE` notice per Night
   (`enablingTool: 'refuel_generator'`, message also names `buy_automation`).
5. `advancePowerNight` runs after rule evaluation, burns generator fuel for the
   carried outage night (1 L/night for the 20 kW transfer generator, priced by
   `fuelDeliveryCostCents`), decrements the switch condition via
   `wearGeneratorSwitch`, and restores the grid when `outageDaysRemaining` hits 0.
6. `lowGeneratorReserveAlert` (used by `get_power_status` and the main
   observation alert fan-in at `observe-views.ts` line ~7598) fires when the
   reserve is below `GENERATOR_LOW_RESERVE_NIGHTS` (2). This refutes the prompt
   suspicion that it has test-only callers.

## Notes

- `powerAvailable` is per-farm, not per-asset: an 8 kW controller plus a
  0.5 kW camera and a 3 kW feeder require ≥11.5 kW of backup. A 20 kW
  `generator_auto_transfer` covers it.
- `automationLoadWithinBackup` returns the same boolean as `powerAvailable`;
  the two-part Night gate is redundant but consistent.
- **Economic note (`GDC-F7`, Low):** the 8 kW grid draw has no metered
  electricity cost on the normal grid-up path. Only outage nights price
  generator fuel. The 8 kW is enforced as a load/availability gate, not a
  recurring utility charge.
