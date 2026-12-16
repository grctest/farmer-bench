# Stage 4 — Daylight gate

Question: are only operators inside daylight hours considered for binding?

## What works

- **source-verified** `capacity.ts#phaseCapacity` computes `fieldHours` as the overlap of the phase window with `daylightHoursForRunDay(day)`; at Night it is 0 unless `nightLights` is set (`capacity.ts:483-500`).
- **source-verified** queued binding in the scheduler is inside `if (fieldHours > 0)` (`scheduler/index.ts:1215-1247`), and per-order hours are
  `Math.min(fieldHours, remainingCrewHours / ...)` (`:845-848`), so no order progresses or binds when there is no field-hour daylight budget.
- **source-verified** weather-paused resume returns early when `fieldHours === 0` (`:1719`), and `availableOperatorIds(state, fieldHours, clock)` applies the Night overtime band only when `fieldHours > 0` (`:1984-2020`).
- **source-verified** the capacity tool reports the same `windowHours`/`crewHours` from `phaseCapacity`.

## Gaps

- The daylight gate is a *hours* gate, not a per-operator window: with night lights, operators are allowed at Night under the overtime band, which is documented as intended.
- `fieldHours` at Night is 0 unless lights, but `crewHours` remains positive, so the report shows large crew hours at Night while nothing can be bound; the report does not label the daylight block.

## Fix

- Add `bindingAllowed: fieldHours > 0 || nightLights` and `daylightHours` to the capacity payload.
