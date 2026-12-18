# Stage 2 - Deadline

Question: is the close-out window tracked and enforced?

## What works

- **source-verified** `WINTERISATION_DEADLINE_DAY = 280`
  (`src/farmbench/engine/water-rights.ts:1031-1032`). `winterisationStatus`
  (`water-rights.ts:1051-1076`) returns `winterised` only when the stamp's year matches the current
  year and `winterisedDay <= day`, `overdue` only when not winterised and `day > 280`, and always
  `dueDay: 280`.
- **source-verified** the deadline is enforced at the Night burst check, not merely displayed:
  `src/farmbench/engine/agronomy-field-weather.ts:250-299` feeds `winterStatus.overdue` into
  `burstPipeOutcome`.
- **source-verified** the status tool publishes `daysUntil` per field and the observation publishes
  `deadlineDay`; the overdue alert names the deadline in its message
  (`src/farmbench/engine/observe-alerts.ts:1285-1292`).
- **source-verified** the deadline is year-scoped: a stamp from a previous crop year does not stand
  the new year's burst check down.

## Gaps

- **F3 (Medium, still present):** the burst is calendar-gated as well as temperature-gated. A hard
  freeze on day 200 cannot burst an unwinterised system because `burstPipeOutcome` requires
  `overdue` and `overdue` requires `day > 280` (`water-rights.ts:1073` and `1093-1112`).
- **W4 (Low, new):** no warning before the deadline. The agent first hears about it when it is
  already overdue (`observe-alerts.ts:1285`), even though the observation already computes a
  freeze forecast.
- The deadline is a fixed run day, not tied to the actual freeze forecast. In Ames-normal weather
  October minimum temperatures are around 6 C (`src/farmbench/engine/weather.ts:240-257`), so the
  deadline is conservative - but an early hard freeze is still ignored.

## Fix

- Treat a hard freeze as sufficient: in `burstPipeOutcome` (or its caller
  `agronomy-field-weather.ts:270`), burst when `!winterised && coldSnap && (overdue || tMinC < -5)`,
  and publish the hard-freeze threshold in `get_winterisation_status`.
- Emit a `WINTERISATION_DUE` alert from day 270 (or when the field-local forecast minimum is below 0)
  with `daysRemaining` and `winterise_irrigation` as the enabling tool; the alert should be medium
  severity until overdue, then high.
