# Stage 1 — Orientation

**Question:** does a tool expose the four report days and the current phase clock
before any sale is decided?

## What the source shows

- `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
  registers `manage_markets` (order 114.0, phase `M/A/E`).
  `action: 'calendar'` returns `{ reports: MARKET_REPORTS, alerts }`, where the
  alerts are `src/farmbench/engine/market-rhythm.ts#marketRhythmAlerts` ids.
- `get_market_prices` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`)
  returns the market state, including `lastClose`, and
  `src/farmbench/engine/observe.ts#buildObservation` carries the clock and the
  market slice every round.
- `src/farmbench/engine/market-rhythm.ts#marketRhythmStatus` reports whether
  rhythm is on, the applied reports and the next report with `daysUntil`; it is
  exposed as `marketStatus.rhythm` on `get_input_market`.

## Verdict

**Works.** The agent can read the calendar, the clock and the current close before
deciding. No gap.

## Evidence

Source-verified: `market-rhythm.ts#marketRhythmToolEntries`,
`engine/market-rhythm.ts#MARKET_REPORTS`, `#marketRhythmStatus`.
