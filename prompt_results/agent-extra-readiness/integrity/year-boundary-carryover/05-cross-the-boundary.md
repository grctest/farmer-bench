# 05 — Cross the boundary

Stage goal: use a bounded multi-day sleep (`end_phase { wake_in_days }`) to move past day 365 and diff the persisted work-order/lifecycle state.

## How the clock crosses

- `phase-controller.ts:41` (`parseSleepRequest`) accepts `wake_in_days` 2..30; values `<= 1` are not multi-day sleeps.
- `dispatcher.ts:875` (`clampSleepToHorizon`) clamps the request to `horizonEndAbsoluteDay - currentAbsoluteRunDay`.
- `clock.ts:130` (`advancePhase`) rolls `yearIndex + 1`, `day: 1` when day 365 completes its Night phase.
- `clock.ts:109` (`clockRunDay`) and `calendar.ts:78` (`absoluteRunDay`) are the single absolute coordinate: `yearIndex * 365 + day - 1`.

## Probe result (seed 1)

Starting at the clock fixture year 0 day 360 (absolute day 359):

| Call | Simulated days | Clock after | `WO-001` paused age | `WO-002` overdue age |
|---|---|---|---|---|
| `end_phase { wake_in_days: 7, interrupt: 'none' }` | 7 | year 1 day 2 (`ticks 1464`) | 7 | 9 |
| `end_phase { wake_in_days: 14, interrupt: 'none' }` | 14 | year 1 day 16 (`ticks 1520`) | 21 | 23 |
| `end_phase { wake_in_days: 2, interrupt: 'none' }` | 2 | year 1 day 18 (`ticks 1528`) | cancelled at 21 | cancelled at 22 |

- The sleep outcome reports `requestedDays`, `simulatedDays`, `wakeReason: { reason: 'completed' }`, and (when clamped) `clampedToDays`.
- `WO-001` kept `pausedDay: 360`, `pausedYearIndex: 0` in persisted state across the boundary; `WO-002` kept `dueDay: 358`, `dueYearIndex: 0`.
- No counter reset at `yearIndex 1, day 1` was observed in the observation diff.

## What works

- The multi-day sleep crosses 365 cleanly, runs each intermediate Night, and the observation after the boundary shows the ages continuing from the pre-boundary stamps.

## Key reachability gap (F1, medium)

In the default benchmark path the attempt's horizon is **365 absolute days**:

- `src/farmbench/season/manager.ts:9` — `SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR`.
- `src/farmbench/season/attempt.ts:490` — `targetAbsoluteDay = startAbsoluteDay + days` = 365.
- `attempt.ts:518` — `horizonEndAbsoluteDay: targetAbsoluteDay`, and the loop exits when `absoluteRunDay(...) >= targetAbsoluteDay` (`attempt.ts:565-569`).
- `dispatcher.ts:1441-1512` — `end_phase`/`advance_one_day` return `LIMIT_REACHED` at the horizon and `clampSleepToHorizon` shrinks sleep requests so they cannot step past it.

So a standard 365-day season ends at `yearIndex 1, day 1, morning`; the last Night that runs is year 0 day 365's Night, and **no post-boundary Night** ever executes. Cross-year carry-over past day 365 is therefore only observable when the horizon exceeds 365 days (e.g. the 730-day winter-wheat horizon in `docs/reference/consequence-wheat-730d-baseline.json`, or a CLI `--days > 365` run). This is a benchmark-reachability limitation, not a defect in the carry-over math; see `findings-and-fixes.md#F1`.

## What is broken or missing

- Agents playing the default season cannot experience or verify "survives past day 365" because the attempt ends at the boundary.
- The observation does not display an absolute run day, only `yearIndex`/`day`; an agent reasoning about a countdown across the boundary has to reconstruct `yearIndex * 365 + day`.

