# Stage 5 — Nightly advance

**Question:** does `advanceMarketRhythmNight` have a live caller during the
365-day loop, or is rhythm state optional and off by default?

## What the source shows

- `src/farmbench/engine/finance-system.ts#createFinanceSystem` imports
  `advanceMarketRhythmNight` and calls
  `next = advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` in the Night pass
  (line 187), between manure storage and inventory carry.
- `createFinanceSystem` is part of the standard system set assembled by
  `src/farmbench/engine/systems.ts#createStandardSystems` and ordered by
  `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`.
- `advanceMarketRhythmNight` early-returns unless the seam exists, and only acts
  when `report.day === clock.day` and the report is not already in
  `appliedReports` (keyed `<id>@<yearIndex>`), so each report pays once a year.
- It runs at Night, after the evening close, so the step is applied to the close
  that just happened and the same day's `recordMarketClose` row is replaced with
  the post-report prices.

## Verdict

**Works.** A live caller exists, the once-per-year marker prevents double
application, and the seam's absence is a strict no-op. No gap at this stage.

## Evidence

Source-verified: `engine/finance-system.ts#createFinanceSystem`,
`engine/market-rhythm.ts#advanceMarketRhythmNight`,
`engine/systems.ts#createStandardSystems`.
