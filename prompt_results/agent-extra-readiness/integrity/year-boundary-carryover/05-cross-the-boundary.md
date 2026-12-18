# Stage 5 - Cross the boundary

## What this stage is for

Move the clock from year 0 into year 1 with a bounded multi-day sleep, then diff persisted work-order and lifecycle state on the far side.

## Traced path

1. `src/farmbench/engine/clock.ts#advancePhase` rolls the calendar: at the end of year 0 day 365 it returns `{ yearIndex: 1, day: 1, phase: 'morning' }` and keeps incrementing the monotonic `ticks` counter (lines 99-131).
2. The agent requests a multi-day sleep through the `end_phase` tool (`src/farmbench/tools/registry/clock.ts` lines 11-108; `wake_in_days` is validated to 1-30 at lines 36-50).
3. `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` clamps the request to `horizonEndAbsoluteDay - absoluteRunDay(current)` (lines 853-871), and `advanceSleepDays` simulates the skipped days phase by phase (`src/farmbench/runner/phase-advance.ts` lines 281-372). Every skipped Night runs the full system set, including scheduler carryover and finance lifecycles.
4. The attempt's horizon is `startAbsoluteDay + days`, and the provider loop stops once the absolute day reaches it (`src/farmbench/season/attempt.ts` lines 487-491 and 566-571).
5. Persistence: the whole `FarmState` is written as `state_json` per Nightly snapshot (`src/farmbench/persistence/snapshot-storage.ts` lines 301-329), including `pausedDay`, `pausedYearIndex`, `dueDay`, `dueYearIndex` and `overdueBumps` on each work order, plus options/negotiation/ecosystem/auction records. The `tasks` table stores each order's canonical JSON. `parsePersistedState` revalidates only collection shape, so these fields round-trip unchanged (`src/farmbench/persistence/persisted-json.ts` lines 100-188).

## What works

- The clock and tick counter are monotonic across the boundary; `clockAtTick` reconstructs a correct multi-year clock (`src/farmbench/engine/clock.ts#clockAtTick`, lines 81-97).
- The sleep clamp prevents an agent from simulating past the declared horizon, which is exactly the guard that keeps an unbounded sleep from leaking past the season.
- With a year index on the order, every downstream age calculation uses `absoluteRunDay`, so a sleep across the boundary produces continuous ages rather than a reset.
- `resolveDate` and the manifest timestamp both map year 1 back to the correct calendar year (`src/farmbench/engine/observe-alerts.ts` lines 317-340, `src/farmbench/persistence/run-manifest.ts` lines 59-80).

## What is broken or missing for an agent

- **F-04 (Medium)**: `SEASON_HORIZON_DAYS` is exactly `DAYS_PER_CROP_YEAR` (`src/farmbench/season/manager.ts` line 9), the default `--days` (`src/farmbench/season/cli.ts` lines 862-863) is that value, and the attempt loop stops at absolute day 365 - which is year 1 day 1. The Night of year 0 day 365 runs with `yearIndex: 0` (the completed clock), then the attempt ends. Therefore a default 365-day season never executes a Night with `yearIndex === 1`: the first cross-year Night needs `--days >= 366`. Pause-TTL cancellation across the boundary (for example a pause on day 345) needs at least a few days beyond that. The carryover guarantee is only observable in a non-default multi-year run (`--days` accepts up to 3650 at `src/farmbench/season/cli.ts` line 726).
- The horizon clamp uses `Math.max(1, remaining)` (dispatcher line 870), so at `remaining === 0` it would still permit one day. This is defensive-only today because the attempt loop ends first, but it is an off-by-one in the same guard.
- A static diff of the fields is possible, but no fixed-seed probe was run in this audit per the operator constraints; the expected diff is derived from the code paths above.

## Expected persisted diff across one boundary (with year fields present)

| Field | Before (year 0 day 365 Night) | After (year 1 day 1 Night) |
| --- | --- | --- |
| `pausedDay` / `pausedYearIndex` | unchanged stamp | unchanged stamp |
| `pausedDays` (derived) | 20 for a day-345 pause | 21 |
| `machineHoldRemainingDays` (derived) | 1 | 0, machine released at age > 5 |
| `overdueBumps` | persisted count | same count, no reset |
| `dueYearIndex` | anchored year 0 | unchanged |
| Option/negotiation/ecosystem/auction records | open | expired/settled only when their `(yearIndex, day)` is reached |

## Fixes

- Add an explicit multi-year season configuration (for example `--days 400`) to the standard carryover scenario set so the boundary is actually exercised.
- Clamp to `Math.max(0, remaining)` and return a no-op when the horizon is already reached.
- On restore, backfill missing year fields rather than relying on the same-crop-year fallback.

## Cross-references

- `lat.md/core-primitives.md#Calendar`
- `lat.md/simulation.md#Simulation core`
- `lat.md/persistence.md`
- Findings: F-02, F-04, F-05
