# Stage 2 — Tick base

**Agent question:** does `TICKS_PER_CROP_YEAR` equal 1460, and is that the value the engine actually
steps by?

## Documented contract (committed-artifact)

- `lat.md/core-primitives.md#Calendar`: "The horizon is frozen at 365 days and 1,460 ticks
  (365 × `PHASES_PER_DAY` 4); changing either invalidates golden hashes."
- `lat.md/simulation.md#Absolute day and horizons`: 365 days, 4 phases, therefore 1460 ticks per
  crop year — "the horizon and golden no-op run are pinned to those values".
- `lat.md/runner-internals.md#Scripted dispatch`: `runDispatcherNoopYears` "requests years * 1460
  steps (four phases × 365 days)".
- Root `README.md`: "365 days, 4 phases a day, 1,460 ticks".

## Source evidence (source-verified)

- `src/farmbench/core/calendar.ts`: `DAYS_PER_CROP_YEAR = 365` (line 6), `PHASES_PER_DAY = 4`
  (line 10), `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY` (line 14) — i.e. 1460,
  derived, not a literal.
- `src/farmbench/engine/clock.ts#initialClock` starts `{ yearIndex: 0, day: 1, phase: 'morning',
  ticks: 0 }`; `#advancePhase` (lines 99–131) increments `ticks` by exactly one per call and rolls
  `day 365 → next yearIndex, day 1, morning`.
- `src/farmbench/engine/tick.ts#runTick` (lines 98–101) sets
  `clock: advancePhase(state.clock)` exactly once per tick, before running any systems.
- `src/farmbench/engine/clock.ts#clockAtTick` reconstructs a clock from a tick by
  `daysElapsed = floor(tick / PHASES_PER_DAY)`, `phase = PHASES[tick % PHASES.length]`,
  `yearIndex = floor(daysElapsed / DAYS_PER_CROP_YEAR)`, `day = (daysElapsed % DAYS_PER_CROP_YEAR) + 1`
  — the inverse arithmetic to `advancePhase`, so 1460 advances from tick 0 land at year 1, day 1.
- `src/farmbench/engine/run-config.ts#resolveRunConfig` forces one ruleset (`realism_v1`), so the
  step contract is not selectable per run.
- Live consumers of `TICKS_PER_CROP_YEAR` confirm it is the horizon authority:
  `tools/work-order-planning.ts` (lines 56, 66), `persistence/run-store.ts:1296`,
  `engine/tax.ts:134`, `engine/crop-operations.ts:486/497`, `engine/events.ts` (annual probability
  normalization), `engine/input-market.ts:997/1042`, `engine/spatial/grid-tick.ts#GRID_TICKS_PER_YEAR`,
  plus public re-exports `public/core.ts:21` and `runner/limits.ts:29`.

## What works

- 1460 is a single derived constant; the engine's only clock mutation is `advancePhase`, called once
  by `runTick`. Each tick is one phase-end; four phases make a day; 365 days make a crop year.
- The engine never hardcodes a different year length on the tick path.

## What is broken or missing for an AI agent

- **Duplicated literal (F4).** `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`
  (line 45) uses `years * 1460`, not `TICKS_PER_CROP_YEAR`. It is currently numerically equal, but a
  calendar change would leave the golden no-op driver out of sync with the engine constant — a real
  drift risk for the "1460 pinned" contract.
  Fix: import `TICKS_PER_CROP_YEAR` from `../core/calendar.ts` and multiply by it; optionally assert
  the final tick delta equals `requestedSteps`.

## Verdict

**WORKING** — 1460 is the engine's true step unit. One Low drift risk (F4). No runtime probe was run.
