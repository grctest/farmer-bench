# Tick base

## Scope

Does `TICKS_PER_CROP_YEAR` equal 1460, and is it the value the engine actually steps by?

## Contract

- `src/farmbench/core/calendar.ts:8-14` defines `DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`, and `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY` (1460).
- `lat.md/core-primitives.md#Calendar` freezes the horizon at 1,460 ticks and warns that changing it invalidates golden hashes.
- `lat.md/simulation.md#Phase clock` says the clock owns phase advancement through `advancePhase`, which rolls day 365 into the next `yearIndex`.

## Runtime evidence (seed 1)

Probe: `probes/probe-clock-core.seed1.ts` (`probes/probe-clock-core.seed1.out`).

- Constants read at runtime: `daysPerCropYear: 365`, `phasesPerDay: 4`, `ticksPerCropYear: 1460`.
- A pure loop of 1460 `advancePhase` calls produced `{ yearIndex: 1, day: 1, phase: "morning", ticks: 1460 }`.
- `clockAtTick(1459)` = `{ yearIndex: 0, day: 365, phase: "night", ticks: 1459 }`; `clockAtTick(1460)` = `{ yearIndex: 1, day: 1, phase: "morning", ticks: 1460 }`.
- Phase occurrences across the 1460-tick loop: 365 morning, 365 afternoon, 365 evening, 365 night.
- Dispatcher stepping: each `end_phase` advanced `ticks` by 1, except the evening call which advanced by 2 (evening → night → morning). Eight ticks produced day 3 morning, confirming no tick drift.

Live callers of `TICKS_PER_CROP_YEAR` that bind to time arithmetic and persistence include:

- `src/farmbench/persistence/run-store.ts:1429` (snapshot at tick 1460)
- `src/farmbench/engine/events.ts:272,504,783` (per-tick annual probability conversion)
- `src/farmbench/engine/tax.ts:134`, `src/farmbench/engine/input-market.ts:996,1041`
- `src/farmbench/tools/work-order-planning.ts:61,71` and `src/farmbench/tools/registry-work-order-planting.ts:1532`
- `src/farmbench/engine/spatial/grid-tick.ts:115` (`GRID_TICKS_PER_YEAR`)

The season loop ends at `startAbsoluteDay + days` where the default horizon is 365 days (`src/farmbench/season/attempt.ts:486-490,570-630`), which is tick 1460 from a year-start settlement. The scripted no-op driver requests `years * 1460` steps (`src/farmbench/runner/dispatcher-scripted.ts:42-85`), matching the constant (though it hardcodes the literal 1460).

## Verdict

**Pass.** 1460 is not cosmetic: the engine's phase-advance and the 365-day season horizon use the same four-phase day, and the pure 1460-tick trace rolls the crop year exactly once.

