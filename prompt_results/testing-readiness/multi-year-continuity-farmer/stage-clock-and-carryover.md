# Stage: clock rollover and work-order carry-over

Clock/year rollover and paused/overdue work-order behavior across a year
boundary. Runtime not re-probed; all evidence is source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `absoluteRunDay`, `runScriptedFarmYears` are public/exported |
| Reachable | Yes | `run --years N` reaches `runScriptedFarmYears` |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | absolute day is monotonic across years |
| Observable | Partial | observation reports deadlines/work orders |
| Settled/durable | Source-verified | paused order state is persisted per tick |
| Repeatable | Source-verified | pure arithmetic from clock coordinates |

## Trace

- **Tool/schema:** `runScriptedFarmYears(seed, years, ...)` is exported at
  `src/farmbench/runner/scripted.ts:231`; the CLI `run` command imports it
  (`src/farmbench/cli/commands/run.ts:286`).
- **Registration/availability:** the multi-year loop reads
  `session.run.state.clock.yearIndex` once per crop year
  (`src/farmbench/runner/scripted.ts:405`) and asserts each day starts at a
  morning boundary of that year (`src/farmbench/runner/scripted.ts:421-428`).
- **Handler:** `absoluteRunDay(yearIndex, day)` is the single zero-based
  cross-year coordinate (`src/farmbench/core/calendar.ts:94-102`); it validates
  `day` in 1..365 and returns `yearIndex * 365 + day - 1`.
- **Engine mutation:** `clockAtTick` reconstructs a clock from a tick (doc:
  `lat.md/simulation.md:45`), so persisted ticks stay datable across years.
- **Scheduler/Night caller:** carry-over is re-validated nightly. Paused age is
  computed with absolute days:
  `absoluteRunDay(current) - absoluteRunDay(paused)`
  (`src/farmbench/engine/scheduler/carry-over.ts:390-391`), and overdue age the
  same way (`:532`).
- **Persisted state/invariants:** `MACHINE_HOLD_DAYS = 5`,
  `AUTO_CANCEL_PAUSED_DAYS = 21`, `OVERDUE_AUTO_CANCEL_DAYS = 21`,
  `OVERDUE_BUMP_CAP = 7` (`carry-over.ts:93,96,114,123`).
  `autoResumeDecision` is the re-validation state machine (`:640`).
- **Observation/alert:** observation reads the same constants for remaining hold
  and bump cap (`src/farmbench/engine/observe.ts:2744-2749`).
- **Ledger/NAV:** carry-over itself posts nothing; late cancellation books
  sunk cost per the doc (`lat.md/scheduler.md:63-72`).
- **Evidence class:** source-verified.

## Notes

- Because both the paused cap and overdue cap are 21 days, an order cannot
  "survive" indefinitely across a year boundary by remaining paused. This is by
  design, not a reset bug; the prompt's "survive or auto-cancel at the
  documented day counts" is satisfied.
- `absoluteRunDay` rejects `day < 1 || day > 365`, so there is no day-365
  off-by-one in the coordinate itself: day 365 of year 0 = 364, day 1 of year 1
  = 365.
