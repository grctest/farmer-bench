# Stage 4 — Bounded step

**Question:** does `reportStepBps` produce a seeded step within the published band
on each report day?

## What the source shows

- `src/farmbench/engine/market-rhythm.ts#reportStepBps(seed, reportId, day, bandBps?)`
  resolves the band from `MARKET_REPORTS` when omitted (throwing `RangeError` for
  an unknown report with no band), draws
  `uniform(seed, 'markets.report', day, 'report:<id>', 0)` and returns
  `round((draw - 0.5) * 2 * max(0, band))`.
- The result is symmetric in `[-band, +band]`, bounded by construction, and
  addressed by seed/day/report id on the dedicated `markets.report` stream, so
  it cannot perturb the `markets` close stream.
- `advanceMarketRhythmNight` applies the bps multiplicatively to both
  `pricesCents` and `basePricesCents` for the report's crops and records the bps
  in `appliedReportBps` for audit.

## Verdict

**Works.** Seeded, bounded, auditable. One nuance: a report can move prices
*down* (negative bps), so the announcement is a volatility event, not a
guaranteed bullish drift; the agent must read the direction after the fact.

## Evidence

Source-verified: `engine/market-rhythm.ts#reportStepBps`,
`#advanceMarketRhythmNight`.
