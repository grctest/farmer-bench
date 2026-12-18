# Stage 1 — Orientation

Question: does the agent see machine condition, fuel and freezing-season state?

## What works

- **source-verified** `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:638-820`)
  reports, per machine: `condition`, `engineHours`, `outOfService`, `hoursUntilService`,
  `odometerKm`/`dueInKm`, `maintenanceScheduled`, `grounded`, delivery/lease state,
  `fuelTankL`/`fuelCapacityL`, `usableFuelL`/`lowFuelReserve`, `winterDiesel`, `inFuelRegime`,
  `coldExposureApplicable`, `freezing`, `freezingBasis` (`'temperature'` or `'calendar'`),
  `coldStartRiskPct`, `laidUp`/`layUpYearIndex`/`layUpDay`, `sprayerLayUp`, and
  `mudWorkHours`/`weatherWearDeltaPct`.
- **source-verified** `get_observation` publishes an `infrastructure.machines` row per machine
  (`src/farmbench/engine/observe-views.ts:2802-2821`) with `coldStartRiskPct`, `laidUp`, `freezing`,
  `mudWorkHours`, condition, grounded/available state and an `enablingTool` of `repair_machine`
  when grounded.
- **source-verified** the observation alert `machine:cold_start:<id>` fires at
  `coldStartRiskPct >= 25` with `enablingTool: 'refuel'`
  (`src/farmbench/engine/observe-alerts.ts:1668-1677`), and the advisory
  `MACHINE_COLD_EXPOSURE_COMPARATOR` notice is emitted with `enablingTool: 'lay_up_machine'`
  (`src/farmbench/engine/observe-views.ts:5151-5183`).
- **source-verified** `workWindowForDay`/`assessWorkWindow` publish the day's work window, so a
  frozen-ground trafficability block is visible before scheduling (`lat.md/weather.md:76-82`).

## Gaps

- **source-verified** two different cold numbers coexist: `get_machinery_status` computes a live
  `coldStartRiskPct` from today's average air temperature
  (`registry/machinery.ts:646-658,751-759`), while the observation row and the alert read the
  *persisted* `machine.coldStartRiskPct` stamp written only by a worked or exposed Night
  (`machinery-system.ts:498,514,520,2655`). On day 1 of a freeze the status can say 25% while the
  alert/observation says 0, and after mitigation they can say the reverse.
- **source-verified** a laid-up machine keeps its old `coldStartRiskPct` stamp: `applyMachineLayUp`
  (`machinery-system.ts:2442-2565`) and `lay_up_machine`
  (`machinery-logistics.ts:1517-1745`) never clear it, and the alert has no `laidUp` guard. The
  agent can be told a stored machine has 25% cold-start risk for the rest of the winter.
- **source-verified** the persisted cold-soak budget is invisible: `coldExposureCount`,
  `lastColdExposureDay` and `lastColdExposureYearIndex` are written
  (`machinery-system.ts:2639-2659`) but appear in neither `get_machinery_status` nor the
  observation, so the agent cannot see how many of the 6 charged nights remain.
- **source-verified** `appliedWearMultiplier` is stamped on machines during freezing work
  (`machinery-system.ts:499,523`) but is never read or exposed anywhere else.
- **source-verified** the infrastructure row's `freezing` is `todayWeather.tMinC < 0` (or a dead
  cast `(machine as { freezing?: boolean }).freezing`), a third definition that disagrees with the
  2 °C `isFreezingSeason` threshold (`observe-views.ts:2806-2808`).

## Fix

- `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` and
  `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`: clear `coldStartRiskPct`
  when a machine is laid up or drawn out.
- `src/farmbench/tools/registry/machinery.ts#get_machinery_status`: add `coldExposureCount`,
  `coldExposureNightsRemaining` and `daysUntilFreezingSeason`, and publish one `freezing` verdict
  shared with the observation (see stage 2).
- `src/farmbench/engine/observe-views.ts#projectInfrastructureView`: use
  `isFreezingSeason(clock.day, todayWeather…)` instead of `tMinC < 0`, and remove the dead cast.
