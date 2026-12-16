# Stage 2 — Tick base

Question: does `TICKS_PER_CROP_YEAR` equal 1460 and is it the value the engine actually steps by?

## What works

- **source-verified** `src/farmbench/core/calendar.ts:6` fixes `DAYS_PER_CROP_YEAR = 365`,
  `:10` fixes `PHASES_PER_DAY = 4`, and `:14` derives
  `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY` (= 1460). There is no second
  literal.
- **source-verified** the engine steps by it indirectly: `engine/clock.ts#advancePhase`
  increments `ticks` by one per phase and rolls the day after `PHASES.length` phases
  (clock.ts:117-130); `engine/events.ts:272,504,783` converts annual probabilities per tick with
  it; `engine/crop-operations.ts:484-495` and `tools/work-order-planning.ts:56-66` use it as the
  year-start offset; `spatial/grid-tick.ts:113` sets `GRID_TICKS_PER_YEAR` from it; and
  `persistence/run-store.ts:1296` compares a stored tick against it.
- **committed-artifact** `tests/unit/engine/clock.test.ts:53-69` asserts `clockAtTick(1460)`
  is day 1, year 1, morning.

## Gaps

None found: no integer literal `1460` is used as a clock step in engine code.

## Fix

None.
