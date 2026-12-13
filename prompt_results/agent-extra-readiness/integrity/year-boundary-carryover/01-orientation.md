# Stage 1 - Orientation

From the docs, list the TTL, overdue-bump cap, machine-hold days and calendar-keyed lifecycle records to track.

## The documented controls

`lat.md/scheduler.md#Carry-over and resume` publishes:

- `MACHINE_HOLD_DAYS` = 5 - how long a paused order keeps its machine before the binding is released;
- `AUTO_CANCEL_PAUSED_DAYS` = 21 - paused-order TTL, shared by the Night stale-cancel pass and the resume check through `isPastAutoCancelThreshold`;
- `OVERDUE_AUTO_CANCEL_DAYS` = 21 - overdue horizon;
- `OVERDUE_BUMP_CAP` = 7 - one-per-night priority boosts, a visibility cap rather than a runaway;
- `ResumeConditions` - a closed set (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`), with decision order: past-cap or closed window cancels, operator pauses hold, smoke/lightning/trafficability hold, unmet gates hold, then resume.

`lat.md/core-primitives.md#Calendar` publishes the absolute-day coordinate: the horizon is 365 days and 1,460 ticks, `absoluteRunDay` is the single zero-based coordinate for cross-year horizons, and the crop year runs March-February with no leap day.

`lat.md/finance-night.md#Lifecycle and structure wear` places the lifecycle pass first in the Night chain (`financialLifecyclesNight`, then disposal compounding, then structure wear).

## Records to track

- `WorkOrderState.pausedDay`/`pausedYearIndex`, `overdueBumps`, `dueDay`/`dueYearIndex`, `machineId`;
- lifecycle records with year/day pairs: options (`expiresYearIndex`/`expiresDay`), ecosystem records (`endsYearIndex`/`endsDay`, settlement stamps), negotiation sessions, land auctions, rent renegotiations (`decisionDueYearIndex`/`decisionDueDay`), leases and scheduled items.

## Verdict

Functional: every control is documented and every tracked record carries a year index alongside its day.
