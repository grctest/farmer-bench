# Stage 2 - Tick base

Does `TICKS_PER_CROP_YEAR` equal 1460, and is it the value the engine actually steps by?

## What works

- `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY` = `365 * 4` = 1460 (`src/farmbench/core/calendar.ts:12,21,30`). It is derived, not a magic literal, so the clock base cannot drift from the calendar without changing the calendar constants.
- The runtime step is built from the same two constants: `advancePhase` (`src/farmbench/engine/clock.ts:100-131`) increments `ticks` by one per phase, rolls `day` after four phases (`PHASES.length`), and rolls `yearIndex` after day 365 (`DAYS_PER_CROP_YEAR`). `clockAtTick` (`src/farmbench/engine/clock.ts:82-97`) inverts with `Math.floor(tick / PHASES_PER_DAY)` and `% DAYS_PER_CROP_YEAR`.
- `PHASES` has exactly four entries (`src/farmbench/engine/clock.ts:4`), matching `PHASES_PER_DAY = 4`; the `invariants` clock gate reconstructs the clock from `ticks` and rejects any day/phase disagreement (`src/farmbench/engine/state/invariants.ts:1236-1258`).
- The year base has live consumers that would drift if it changed: work-order planning (`src/farmbench/tools/work-order-planning.ts:54,64`), planting-year gates (`src/farmbench/tools/registry-work-order-planting.ts:1420`), split-N staging (`src/farmbench/engine/crop-operations.ts:492,503`), event annualisation (`src/farmbench/engine/events.ts:275,507,784`), input-order due ticks (`src/farmbench/engine/input-market.ts:996,1040`), spatial demand slicing (`src/farmbench/engine/spatial/grid-tick.ts:144`), and the Night snapshot boundary (`src/farmbench/persistence/run-store.ts:1200`).
- The no-op multi-year driver explodes years into ticks with the same horizon: `years * 1460` (`src/farmbench/runner/dispatcher-scripted.ts:45`).

## What is broken or missing

- Nothing at the base-unit level. One caveat: `TICKS_PER_CROP_YEAR` is a *consumer* constant; the clock itself steps by `PHASES_PER_DAY`/`DAYS_PER_CROP_YEAR`. They are the same source constants today, so the equality holds structurally, but there is no assertion `clockAtTick(TICKS_PER_CROP_YEAR)` returns year 1 day 1 morning in production code (only a unit test covers it, `tests/unit/engine/clock.test.ts:57-72`).

## How to fix

No fix required. Optional hardening: an invariant assertion at boot that `clockAtTick(TICKS_PER_CROP_YEAR)` equals `{yearIndex: 1, day: 1, phase: 'morning', ticks: TICKS_PER_CROP_YEAR}` so a future edit to `PHASES` or `DAYS_PER_CROP_YEAR` fails fast instead of silently changing the horizon.

## Evidence

- `src/farmbench/core/calendar.ts:12-30`; `src/farmbench/engine/clock.ts:4,76-97,100-131`.
- `src/farmbench/engine/state/invariants.ts:1236-1258` (live tick/day/phase reconciliation).
- Live-caller chain for the year base: `work-order-planning.ts#splitNStagingNotes` -> `end_phase` tool path; `input-market.ts#deliverDueInputOrders` -> scheduler system in `runTick`.
- Runtime: not re-probed.
