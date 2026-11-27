# Stage 4 — Daylight gate

Question: are only operators inside daylight hours considered for binding?

## Source-verified mechanism

Daylight is enforced as **phase capacity**, not a per-operator clock check:

- `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity:284-324` computes `daylightHours` via `daylightHoursForRunDay(clock.day)`, and `fieldHours = overlapWithDaylight(window.startHour, window.endHour, daylightHours)` for interactive phases; night gets `fieldHours = 0` unless `nightLights === true`.
- `capacity.ts#overlapWithDaylight:514-528` builds sunrise/sunset as `12 ± daylightHours/2` and intersects the phase window.
- `src/farmbench/core/calendar.ts#daylightHoursForRunDay:172-188` derives hours from latitude 42° N.
- `src/farmbench/engine/scheduler/index.ts:1031` skips **all** new dispatch when `fieldHours === 0`; `:923-924` charges `hours = fieldHours - switchDebit`, so a binding cannot progress outside the daylight overlap. `:1345` applies the same rule to carry-over handling.
- `observe-views.ts#workOrderGateView:1340-1342` publishes `daylightLegal` as `fieldHours > 0`.

## Runtime probe [runtime-probed]

`bun /tmp/opencode/fb020-probes/pure.ts` printed daylight overlaps:

| Run day | daylight hours | morning overlap (6–12) | evening overlap (17–21) |
|---|---|---|---|
| 1 | 10.99 | 5.50 | 0.50 |
| 80 | 14.51 | 6.00 | 2.25 |
| 240 | 10.34 | 5.17 | 0.17 |
| 320 | 9.24 | 4.62 | **0** |

So a winter evening has no legal field hours at all, and a summer evening has ~2.25 h. Night remains non-interactive (`src/farmbench/engine/clock.ts#PHASE_WINDOWS:20-49`).

## What works / what is missing

The gate is live and real: it changes how many hours an order can progress, and it is wired into binding. It is, however, **phase-level**: the agent cannot request a specific interval, and the status view publishes only `daylightLegal`. `nightLights` is a legitimate documented exception (`lat.md/scheduler.md#Capacity`), not a bypass. The gap is decision-support (F2): an agent scheduling near sunset sees no usable-hour budget.

## Fix

Publish `daylightHours`, `fieldHours`, `sunriseHour`, `sunsetHour` and the `nightLights` flag in `WorkOrderObservation`, and add a `get_daylight_window` read tool backed by `phaseCapacity`. Document that the unit of enforcement is the phase window, not a per-operator clock, in `lat.md/scheduler.md#Scheduling loop`.
