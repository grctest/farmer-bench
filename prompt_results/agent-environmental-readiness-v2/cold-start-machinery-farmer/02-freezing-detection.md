# Stage 2 — Freezing detection

Question: is the cold season actually detected and signalled in time?

## What works

- **source-verified** `isFreezingSeason(day, temperatureC?)` (`machinery.ts:1520-1525`) is the
  shared predicate: with a finite temperature it returns `temperatureC < FROZEN_WORK_TEMPERATURE_C`
  (2 °C); without one it falls back to the calendar band `day <= 45 || day >= 330`.
- **source-verified** the machinery Night pass resolves the working field's soil temperature (or
  the seeded air average) and passes it in (`machinery-system.ts:360-367`), as do
  `get_machinery_status` (`registry/machinery.ts:646-658`), the cold-exposure Night pass
  (`machinery-system.ts:2578-2590`) and the binding gate (`machine-capability.ts:261-276`).
- **source-verified** `get_machinery_status` publishes today's `freezing` flag and its
  `freezingBasis`, and `weatherOutlook` carries a bounded forecast, so the agent can plan ahead
  from the same seeded weather the settlement uses.

## Gaps

- **source-verified** there is no single freeze authority. The thresholds in the tree include:
  2 °C (soil/air mean) in `isFreezingSeason`; a second hardcoded `< 2` in `inputs.ts:993-997` and in
  `weatherWearMultiplier` (`machinery.ts:179-202`); `tMinC < 0` in the infrastructure observation
  (`observe-views.ts:2806-2808`); the 330/45 calendar band in `isFreezingSeason`, `daysUntilFreezingSeason`
  and `calibration.ts#WINTERISATION_COLD_SNAP_*`; and `day >= 320 || day <= 45` for phenology winter
  dormancy (`phenology.ts:618-619`).
- **source-verified** the crop year runs March 1 → February 28 (`core/calendar.ts:15-18`), so the
  calendar band `day >= 330 || day <= 45` is **Jan 24 – Apr 14**. November and December (roughly days
  245–306) are *outside* the calendar freeze window even though they are cold months. Consequence:
  `applyMachineLayUp` (calendar-only at `machinery-system.ts:2445,2449`) does not lay machines up in
  Nov/Dec, `lay_up_machine`'s `daysUntilFreeze` preview misreports the wait, and the winterisation
  advisory is cold-snap-blind there. The temperature-driven cold-soak pass does charge damage in
  those months, so the farm can be damaged in December while the auto lay-up that would prevent it
  is switched off.
- **source-verified** `applyMachineLayUp` uses `isFreezingSeason(clock.day)` with no temperature,
  while wear, cold soak and status use the temperature-aware form. On the same day one path can
  say "winter" and another "not winter".
- **source-verified** the freeze window is not published anywhere as start/end day. The only
  agent-facing value is `daysUntilFreeze` in a `lay_up_machine` result
  (`machinery-logistics.ts:1637,1740`), and that value is derived from the 330/45 band.

## Fix

- `src/farmbench/engine/machinery.ts`: export `FROZEN_WORK_TEMPERATURE_C` and replace every
  literal 2 / 0 with it (or with `isFreezingSeason`), including `inputs.ts:996`,
  `observe-views.ts:2808` and `weatherWearMultiplier`.
- Align the calendar band to the real cold season (for example `day >= 245 || day <= 45`, i.e.
  Nov 1 – Apr 14) and derive lay-up, winterisation and phenology windows from the same constants.
- Publish the window (`freezingSeasonStartDay`, `freezingSeasonEndDay`, `daysUntilFreeze`) on the
  observation and in `get_machinery_status`.
