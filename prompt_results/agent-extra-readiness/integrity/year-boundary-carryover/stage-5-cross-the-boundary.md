# Stage 5: Cross the boundary

Use a bounded multi-day sleep to move to and past day 365.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | `sleep`/advance tools |
| Reachable | Yes | multi-day sleep is bounded |
| Executed | source-verified (no probe) | |
| Effective | Yes | clock rolls `yearIndex` at the year end |
| Observable | Yes | clock year/day in state |
| Settled/durable | Yes | clock persisted in snapshots |
| Repeatable | Yes | |

## Trace

- `DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`, `TICKS_PER_CROP_YEAR = 1460` (`calendar.ts:12-30`).
- `absoluteRunDay(yearIndex, day) = yearIndex * 365 + day - 1` (`94-102`).
- The clock is the single source of `yearIndex`/`day` passed to every carryover helper (see stage 6).

## What works

The clock provides a monotonic absolute day, so all absolute-day math is continuous across the boundary. This stage is fully functional.

## What is broken or missing

Only callers that omit the year index would reset; none do today (F-08-3).

## Fix

Keep the year index mandatory in the carryover helpers.
