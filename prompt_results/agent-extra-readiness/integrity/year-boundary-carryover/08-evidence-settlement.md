# Stage 8 - Evidence and settlement

## What this stage is for

Decide, from the traced evidence, whether a fixed-seed 365-day year shows TTL, caps, holds and lifecycle ages intact past the boundary or resetting, and state how each guarantee is settled.

## Guarantee-by-guarantee verdict

| Guarantee | Evidence | Verdict |
| --- | --- | --- |
| Pause TTL is continuous across day 365 | `pausedDays` -> `absoluteRunDay`; Night check `createSchedulerSystem`; all pause writers stamp `pausedYearIndex` | Holds when `pausedYearIndex` is present; F-02 for legacy/restored orders |
| Pause TTL is capped at 21 days | `AUTO_CANCEL_PAUSED_DAYS` and `isPastAutoCancelThreshold` | Holds; Night path duplicates the comparator (F-09) |
| Machine hold survives the boundary | `isStale` -> `pausedDays`; `releaseStaleMachine` each Night | Holds for age; incomplete release (F-03), off-by-one and reassign (F-10) |
| Machine hold ends | `MACHINE_HOLD_DAYS = 5`, `isStale` uses `>` | Ends on day 6, not day 5, and can be re-bound the same pass |
| Overdue bump is capped at 7 | `OVERDUE_BUMP_CAP`; `overdueBumps` persisted | Cap logic holds, but no live due-date producer (F-01) |
| Overdue orders cancel after 21 days | `OVERDUE_AUTO_CANCEL_DAYS`; `overdueCancelDue` | Logic holds, unreachable (F-01); uses `>` rather than `>=` (F-09) |
| Lifecycle records age across the boundary | `financialLifecyclesNight` -> `advanceFinancialLifecycles`; year-pair comparators | Holds when year fields are present; F-06 when absent |
| The boundary is exercised by the default season | `SEASON_HORIZON_DAYS = 365`; attempt loop | Does not hold: no Night runs with year 1 unless `--days >= 366` (F-04) |

## What a fixed-seed run would be expected to show (not executed)

Per the operator brief, no season simulation or test was run. If one were run with `--seed 1 --days 366`:

1. Pause an order on year 0 day 345.
2. Sleep six days from day 360 to reach year 1 day 1.
3. The Night of year 0 day 365 sees `pausedDays` 20 and leaves the order paused; the Night of year 1 day 1 sees 21 and cancels it with `STALE_PAUSED_ORDER`.
4. A second order paused on day 361 shows `machineHoldRemainingDays` 4, 5, then release at day 2 of year 1.
5. A lifecycle record ending on year 0 day 365 settles on that Night; one ending on year 1 day 1 settles on the next.

This follows from `absoluteRunDay(0, 345) = 344`, `absoluteRunDay(1, 1) = 365` and `isPastAutoCancelThreshold(21) = true`. It is a static derivation, not an observed probe.

## What is settled and what is not

- Settled: the clock, calendar conversion and year-pair lifecycle comparators are continuous; pause/hold/overdue helpers consume them correctly when the year fields exist.
- Not settled by the default benchmark: the cross-year Nights themselves, because the default horizon ends at the boundary (F-04).
- Not reachable: overdue priority bumps and overdue auto-cancel through the public surface, because no work order receives a due date (F-01).
- Not correct for legacy state: orders without `pausedYearIndex` (F-02) or lifecycle records without year fields (F-06).

## Harness and scoring notes

- The attempt's terminal score is taken from the final state at the horizon (`src/farmbench/season/attempt.ts` lines 624-654); paused orders still holding machines are not settled at season end, but no further simulation runs, so this does not change the within-season carryover result.
- `clock.ticks` is monotonic across years, so tick-keyed holds (`resumeAfterTick`, `lastProgressTick`) remain correct across the boundary; `clockAtTick` reconstructs the year for yesterday-style alerts.

## Fixes carried from this stage

1. Make a cross-year attempt part of the standard evidence set (F-04).
2. Backfill year fields on restore and assert them (F-02, F-05, F-06).
3. Give the overdue path a due-date producer or remove it (F-01).
4. Complete stale release and stop re-binding before the resume decision (F-03, F-10).

## Cross-references

- `lat.md/scheduler.md#Carry-over and resume`
- `lat.md/finance-night.md#Lifecycle and structure wear`
- `lat.md/core-primitives.md#Calendar`
- `lat.md/scoring.md#Scoring and benchmark#NAV and outcomes`
- All findings: [findings-and-fixes.md](findings-and-fixes.md)
