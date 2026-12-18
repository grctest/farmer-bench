# Stage 5 — Profit

Question: does the regraded lot settle at the lower grade through every outlet, with a fixed-seed
counterfactual showing the protected lot earns more?

## What works

- **source-verified** The regraded lot carries a lower grade and reduced quantity/value, and the
  shared settlement authority prices that same persisted lot: spot passes
  `settlementGradeCapForLot` → `settledLotPriceCents`
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:608-669`), direct passes
  `directEffectiveGrade` (`src/farmbench/tools/registry/market-channels.ts:1204-1222`), elevator
  passes `effectiveGradeForLot` (`src/farmbench/tools/registry/logistics.ts:1741-1794`) and the
  specialty/processing outlet passes the persisted lot grade
  (`src/farmbench/tools/registry/markets-specialty.ts:1255-1299`). The grade haircuts are the one
  table in `src/farmbench/engine/grade-discounts.ts:15-67` (US No. 1 / 2 / 3 / sample =
  0 / 0.02 / 0.05 / 0.15).
- **source-verified** Protecting the clamp costs a bounded 1,200¢ but keeps grade and quantity,
  and raises storability by 0.1, so on a charged frost night the protected lot plainly earns
  more per lot.
- **source-verified** Root lots are sold through the root-aware redirect
  (`application-constraints.ts:1939-1944` returns `sell_spot`), so the regraded lot has a live
  outlet instead of a dead end.

## Gaps

- **source-verified (F4, still present)** No paired clamp/no-clamp counterfactual exists.
  `COUNTERFACTUAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1613-1624`)
  has no root-storage lens; the only storage lens is grain
  (`ambient-humidity-aeration-farmer`, lines 1114-1120), and the `62-` id in the file is a flower
  contract lens (line 1579). The protection payoff is inferred from per-lot arithmetic, not
  published as a NAV delta.
- **source-verified (N8)** The lower grade is threaded to every outlet but is not guaranteed to
  reach cash: for root lots `settledLotPriceCents` pays
  `min(bookValuePerUnit, gradeAdjustedMarketPriceCents)` whenever the lot carries a positive
  `valueCents` and no state-derived factor above 1
  (`src/farmbench/engine/market-sale-paths.ts:681-708`). Because the frost writer already cuts
  book value, a book value below the grade-adjusted quote masks the US No. 1 → 3/sample haircut;
  the guaranteed cash channel is the value shrink, not the regrade.
- **source-derived** Under F3 the protection is expected-negative: with a 0.18/year, one-day
  event, an assumed ~40-50% chance that day is freezing, and ~4% average loss when it is, the
  avoided loss is roughly 0.3-0.4% of lot value per season versus a 1,200¢ fee. For a 50,000¢ lot
  that is ~150-200¢ expected benefit against 1,200¢ cost. (Static arithmetic from the published
  constants; not a runtime measurement.)
- **source-verified** The observation pushes the lot toward sale before a long hold pays: a
  medium `root-holding` alert fires after the 10-day catalog holding window
  (`rootHoldingDays` → both potato and sugar beet clamp to 10 days,
  `src/farmbench/engine/crop-quality.ts:361-382, 419-466`) and `CLAMP_HOLD_EXCEEDED` at 30 days
  (`observe.ts:503-515`), so a winter-long cellar plan is constantly advised against.

## Fix

- Add a `lotLens` in `lifecycle-drivers-environmental.ts` (mirroring
  `ambient-humidity-aeration-farmer`) with `productId: 'potato'`, arms
  `['protected', 'unprotected']`, `storageQuality.clampCondition` patched per arm, and a NAV
  metric; regenerate the reference artifact. A true forced-cold-night arm needs a weather/event
  patch seam in the lens harness, which does not exist today.
- Either make root lots price from `gradeAdjustedMarketPriceCents` (state-derived grade is the
  authority) or apply the grade haircut to the book-value cap as well, so a regrade cannot be
  silently ignored.
- Retune the frost gate (F3) before claiming the protection pays; otherwise publish the negative
  expected value.
- Make the holding-window alert storage-aware: use `clampHoldDays`/structure intent for root
  cellar lots instead of the 10-day short-term catalog window.
