# Stage 1 — Orientation

Question: does the agent see which machines are idle and their lay-up state?

## What works

- **source-verified** `get_machinery_status`
  (`src/farmbench/tools/registry/machinery.ts:638-827`, phase `'*'`) publishes, per machine:
  `laidUp`, `layUpYearIndex`, `layUpDay`, `sprayerLayUp`, `winterDiesel`, `fuelTankL`,
  `coldExposureApplicable`, `freezing`/`freezingBasis`, `coldStartRiskPct`, `grounded`,
  `delivered`, `outOfService`, `condition`, `resaleValueCents` and `fullConditionValueCents`.
- **source-verified** the farm observation republishes a machinery slice
  (`observe-views.ts:2802-2821`): `laidUp`, `layUpStructureId`, `available`, `freezing`,
  `coldStartRiskPct`, `mudWorkHours`, `condition`, `grounded` and a repair hint. `machineSlots`
  in the capacity block (`observe-views.ts:5331`, from `scheduler/capacity.ts:372-379`) counts
  only serviceable, non-laid-up machines.
- **source-verified** `machineColdExposureComparator` (`machinery.ts:1660-1698`) publishes the
  exposed-versus-laid-up loss comparison per machine-night as an advisory notice
  (`observe-views.ts:5151-5183`), labelled `settlementInput: false`.
- **source-verified** `MachineState` carries the full storage seam: `laidUp`,
  `layUpRequested`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`,
  `sprayerLayUp`, `coldExposureCount`, `lastColdExposureYearIndex`/`Day`
  (`engine/machinery.ts:79-124`, `engine/state/land-state.ts:92-105`).

## Gaps

- **source-verified** no readout exposes `layUpThroughYearIndex` (the field that actually
  decides protection), `coldExposureCount` (how close the machine is to the six-night cap),
  shed free slots, or a `layUpEligible` flag. `get_machinery_status` stops at
  `layUpYearIndex`/`layUpDay` (`machinery.ts:774-777`); grep finds `coldExposureCount` and
  `layUpThroughYearIndex` only in internal writes/reads.
- **source-verified** `projectAssetWatch` maps `laidUp === true` to `serviceState: 'degraded'`
  with `enablingTool: 'repair_machine'` (`observe-views.ts:2549-2567`) — a stored machine is
  not degraded and does not need repair; the free draw-out tool is not offered.
- **source-verified** the observation's `freezing` flag is `todayWeather.tMinC < 0`
  (`observe-views.ts:2806-2808`), while the engine's `isFreezingSeason` uses the daily mean
  `< 2 °C` or a calendar band (`machinery.ts:1520-1525`). The desk can read "not freezing"
  while cold soak settles, or the reverse.
- **source-verified** the status reports `laidUp: true` for a machine whose protection lapsed
  in a later year; nothing distinguishes "stored and protected" from "stale storage flag".

## Fix

- `src/farmbench/tools/registry/machinery.ts#get_machinery_status`: add
  `layUpThroughYearIndex`, `coldExposureCount`, `coldExposureNightsRemaining`,
  `layUpEligible`, `coverActive`, `shedFreeSqFt`/`shedFreeSlots` and
  `enablingTool: 'lay_up_machine' | 'draw_machine_from_layup'` per machine.
- `src/farmbench/engine/observe-views.ts#projectAssetWatch`: map a stored machine to `ok` (or a
  dedicated `stored` state) and point at `draw_machine_from_layup`.
- Publish one freeze flag derived from the shared predicate (see 02-deadline).
