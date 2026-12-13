# Findings and fixes - option position

Fresh source audit. Ids are this run's. Severity per the prompt rubric.

## OP-1 - Medium - Open option positions are marked in state but absent from NAV

- Evidence: `src/farmbench/engine/market-system.ts#markOptionsToMarket` persists
  `pnlCents`/`marginFloorCents`, and `src/farmbench/engine/options.ts#optionMarkValueCents`
  prices the mark, but `src/farmbench/engine/scoring.ts#collectRawSums` adds only
  `futuresMarginAssetCents`; `NAV_BUCKET_PRODUCERS` has a `margin` seam and no
  option-value seam.
- Impact: a long option's remaining value and a short option's liability are
  invisible to NAV, so the score ignores open risk and value (only posted margin
  is counted at par).
- Fix: add a signed `optionPositions` NAV bucket that sums long marks and
  subtracts short liabilities from the same `optionMarkValueCents`/`optionNightMark`
  authority, with a producer entry and a forced-basis haircut.
- Regression (positive): a long option with a positive mark raises NAV by that
  mark (and the forced basis by its haircut).
- Regression (negative): after settlement no option bucket remains and NAV
  equals cash + margin.

## OP-2 - Medium - No sell-to-close; early exercise forfeits time value

- Evidence: the only option tools are `open_option` and `settle_option`
  (`src/farmbench/tools/registry/advanced-systems.ts`). `settle_option` derives
  exercise from `#optionInTheMoney` and calls `#settleOptionPosition`, which pays
  intrinsic only for a long. `#shouldExerciseOption` documents a "rational
  holder" but checks moneyness only.
- Impact: an agent holding an in-the-money long option cannot realise its time
  value; the only exit pays intrinsic, silently destroying the remaining
  premium, while the observation names `settle_option` as the exit.
- Fix: add a `close_option` action that settles at the engine mark
  (`optionMarkValueCents`) and keep exercise as an explicit separate action; or
  refuse early exercise when time value remains and explain the loss.
- Regression (positive): closing a long option credits its full mark.
- Regression (negative): exercising early warns/refuses when the mark exceeds
  intrinsic.

## OP-3 - Low - `shouldExerciseOption`'s documented "rational holder" ignores time value

- Evidence: `src/farmbench/engine/options.ts#shouldExerciseOption` returns true
  whenever a long is in the money.
- Impact: the helper's contract overstates its rationality test; callers that
  trust it destroy time value.
- Fix: require intrinsic to exceed the mark (or add an explicit
  `exerciseRational` check) and update the doc.
- Regression (positive): an ITM option with large time value returns false.
- Regression (negative): an option at expiry with intrinsic > 0 returns true.
