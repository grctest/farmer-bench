# Stage 4 - Bounded step: does `reportStepBps` produce a seeded step within the published band on each report day?

**Verdict: WORKS (bounded and deterministic), with two calibration defects: the draw repeats every year, and on seed 1 every announcement is bearish.**

## What the docs promise

`lat.md/events-markets.md` §Market report rhythm: `reportStepBps` draws a bounded step on the isolated `markets.report` stream and "draws a symmetric step within the band".

## What the code does

`src/farmbench/engine/market-rhythm.ts#reportStepBps(seed, reportId, day, bandBps?)`:

1. band = caller band, else the published band of the named report; an unknown report with no band throws `RangeError`.
2. `draw = uniform(seed, 'markets.report', day, `report:${reportId}`, 0)` - the `markets.report` stream is a registered RNG stream (`src/farmbench/core/rng.ts#RNG_STREAMS`).
3. `step = Math.round((draw - 0.5) * 2 * Math.max(0, band))` - symmetric in `[-band, +band]`.

The only live caller is `advanceMarketRhythmNight` (line 211), which passes `clock.day` and `report.bandBps`.

## Probe (fixed seed, pure function - no simulation, no tests)

`bun -e` importing `MARKET_REPORTS`/`reportStepBps` (seed `'1'`):

| report | day | band | step seed 1 |
|---|---|---|---|
| planting_intentions | 90 | 90 | **-30 bps** |
| crop_progress | 190 | 120 | **-34 bps** |
| livestock_on_feed | 210 | 140 | **-83 bps** |
| supply_demand | 250 | 180 | **-91 bps** |

All four are inside their band, confirming the bound.

## What works

- Range is bounded by the published band; a caller cannot omit the band and get an arbitrary magnitude.
- Deterministic: same seed/report/day gives the same step.
- Isolated stream, so it cannot perturb weather/pest/market-close draws.

## What is broken or missing

- **F4 - the coordinate has no year index, so every year repeats the same step.** `uniform(seed, 'markets.report', day, 'report:<id>', 0)` uses `clock.day` only. In year 1 the day-90 call is again `(90, 'report:planting_intentions')`, so the planting-intentions announcement is identical every year of a multi-year run. (Compare `stepMarketPrices`, which folds `rngPhaseCoordinate(yearIndex, ...)` into its draws.) A one-year season is unaffected, but the "random report" is not random across years.
- **F12 - on the prompt's own example seed, all four announcements are bearish.** There is no favorable announcement to sell after in the first season. Combined with the settlement cap (stage 6) and the zero-drift symmetric draw, holding inventory through a report is a negative-expectation play on seed 1: the best report-day strategy is to sell *before* the report, which is the opposite of the persona's stated edge. That is a calibration/design observation, not a code bug, but it means the persona cannot demonstrate its edge on `--seed 1`.
- The draw is symmetric uniform (mean 0), so report days add variance, not drift. Any "announcement profit" must come from the agent's information advantage *after* the fact, which is exactly what the book-value cap limits (F1).

## How to fix

Include `clock.yearIndex` (and the report id) in the phase coordinate passed to `uniform` (F4). For F12, consider whether the persona should be seeded with a favorable draw, or whether the mechanic should publish the direction to subscribed/informed agents before the step so timing is a skill rather than a coin flip.

## Evidence

- `lat.md/events-markets.md` §Market report rhythm.
- `src/farmbench/engine/market-rhythm.ts#reportStepBps`; caller `#advanceMarketRhythmNight`.
- `src/farmbench/core/rng.ts#RNG_STREAMS` (`markets.report`).
- Fixed-seed probe above (seed `'1'`, no test suite).
