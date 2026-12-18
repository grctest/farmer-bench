# Stage 1 — Orientation

Question: does status expose the current mode, inside humidity, controller fault and energy rate?

## What works

- **source-verified** the climate seam on a field is read by
  `greenhouseFor(state, fieldId)` (`src/farmbench/engine/greenhouse-climate.ts:65-67`) and
  projected into the field observation by `observe-views` as a `greenhouse` block carrying
  `humidityPct`, `mode`, `setpointC`, `targetHumidityPct`, `degreeHours`, `stickyCount`,
  `beneficialReleases`, `diseaseFactor` and an `enablingTool`
  (`src/farmbench/engine/observe-views.ts:3696-3718`; type in
  `src/farmbench/engine/observe.ts:1355-1365`).
- **source-verified** `manage_greenhouse action=status` returns mode, setpoint, humidity,
  target humidity, degree-hours, sticky count, release count, the raw fault, and a
  `nextTool` hint (`src/farmbench/tools/registry/greenhouse.ts:215-278`).
- **source-verified** protected-structure energy rates are readable: the
  `get_protected_structure_status` action publishes `PROTECTED_STRUCTURES` including
  `energyCentsPerNight` (`src/farmbench/tools/registry/crop-animal-expansion.ts:234-249`;
  profiles `src/farmbench/engine/protected-cultivation.ts:16-53`).
- **source-verified** an active controller fault is surfaced as a high-severity alert with
  `enablingTool: 'manage_greenhouse action=service'`
  (`src/farmbench/engine/greenhouse-climate.ts:731-740`) and is included in the observation
  tail (`src/farmbench/engine/observe-views.ts:5068`).

## Gaps

- **No climate energy rate is exposed anywhere.** `CLIMATE_ENERGY_CENTS`
  (`src/farmbench/engine/greenhouse-climate.ts:21-25`) is read only by
  `advanceGreenhouseNight`; neither the status action nor the field observation publishes
  the per-mode cost, the weather factor, or the effective cost for tonight. The structure
  profile (900¢/night for a greenhouse) is a separate table that is not shown beside the mode
  choice (and, per H2, is charged in addition to it).
- **Three different disease factors for one quantity.** The field observation publishes the
  bare stored-humidity curve (`greenhouseDiseaseFactor`, `observe-views.ts:3708-3711`), the
  status action publishes the weather-blended `greenhouseDiseaseFactorForDay`
  (`greenhouse.ts:238-242`), and settlement uses `greenhouseSettlementDiseaseFactor`
  (weather-blended plus heat carry) (`agronomy.ts:1743-1750`). An agent cannot see the number
  that actually prices its crop.
- **Fault visibility is inconsistent.** The field observation block has no fault field; the
  status action returns `climate.fault` verbatim even after its ordinal has passed
  (`greenhouse.ts:234`) while alerts correctly use `activeFault`
  (`greenhouse-climate.ts:731`). The observation's `enablingTool` ignores an active fault
  and points at `action=climate` (`observe-views.ts:3712-3716`).
- The humidity alert fires on stored humidity alone (`greenhouse-climate.ts:723`), so it can
  miss a humid vented night whose effective humidity is above threshold, or fire when
  venting would bring the effective value below it.

## Fix

- `src/farmbench/engine/greenhouse-climate.ts`: publish `effectiveEnergyCents`
  (`CLIMATE_ENERGY_CENTS[mode] × greenhouseEnergyFactorForDay(...)`) and the mode cost table
  through both `manage_greenhouse action=status` and the field observation.
- Use `greenhouseSettlementDiseaseFactor` for the published `diseaseFactor` and label the
  stored-humidity curve as advisory if it is kept.
- Publish the fault through `activeFault` with its expiry consequence, and point
  `enablingTool` at `manage_greenhouse action=service` while a fault is active.
