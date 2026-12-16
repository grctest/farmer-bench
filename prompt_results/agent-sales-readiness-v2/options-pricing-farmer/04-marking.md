# Stage 4 — Marking

**Question:** does `optionMarkValueCents` mark the position against a live close
each night?

## What the source shows

- `src/farmbench/engine/market-system.ts#markOptionsToMarket` runs in the Night
  pass (after futures maintenance and limit orders) and calls `optionMarkOf`,
  which reads `marketPrice(market, position.underlyingCropId)` and
  `optionMarkValueCents`.
- It persists through `optionNightMark` (`markValueCents`, `markPriceCents`,
  `markYearIndex`, `markDay`), plus `pnlCents` and `marginFloorCents`.
- Marks are state postings: no cash moves here. `nightlyPositionMarks` reports
  one row per open option with pnl, margin and floor.
- `optionMarkOf` nets the mark against entry cash basis: long paid premium,
  short received it.

## Verdict

**Works.** The mark is live, persisted and read by the margin-call check.
No gap.

## Evidence

Source-verified: `engine/market-system.ts#markOptionsToMarket`,
`#optionMarkOf`, `#nightlyPositionMarks`.
