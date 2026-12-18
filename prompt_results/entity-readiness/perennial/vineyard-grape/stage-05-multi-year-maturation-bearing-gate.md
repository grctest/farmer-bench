# Stage 5 — Multi-year maturation and the bearing gate

Result: **partially functional** (source-verified impossibility, not a runtime
failure). Technical support passes for the gate and disclosure; in-horizon
monetization is impossible.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_perennial_profiles` publishes `bearingAgeYears`, `yearsToBearing`, `noMonetizationPath` and `inHorizonSaleOutlet`; `get_perennial_status` publishes `yearsToBearing`, `paybackBeyondHorizon`, `warning`; `perennialBlockView` publishes `bearsWithinHorizon`/`horizonYears`. | source-verified |
| Reachable | A bearing-age block can call `harvest_perennial_block` in phase `M/A/E`; the gate is a state predicate, not hidden state. | source-verified |
| Executed | `#harvestBlock` evaluates the gate before minting anything. No dispatcher probe. | source-verified (dispatcher not probed) |
| Effective | `NOT_BEARING` is returned before quantity, grade, lot, history or cash moves. | source-verified |
| Observable | Alerts `perennial:<field>:payback` and `perennialBlock.yearsToBearing`, `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon` are marked `advisory-projection`, `settlementInput: false`. | source-verified |
| Settled/durable | `establishedYearIndex`, `establishedDay` persist on the block; age is derived from the clock each read. | source-verified |
| Repeatable | Age arithmetic is pure and stable across ticks. | source-verified |

## Complete trace

- **Horizon.** `engine/perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS`
  (`:110`) = `Math.ceil(DAYS_PER_CROP_YEAR / 365)` = **1** (source-verified
  arithmetic).
- **Gate.** `harvestBlock` (`:980-987`):
  `age = clock.yearIndex − block.establishedYearIndex + 1`;
  `age < profile.bearingAgeYears` → `NOT_BEARING`; the establishment-day check
  (`yearIndex === establishedYearIndex && day <= establishedDay`) also returns
  `NOT_BEARING`. Grape `bearingAgeYears = 3`, so first bearing is
  `establishedYearIndex + 2`. A 365-day run at one `yearIndex` cannot reach it.
- **Honesty.** `get_perennial_profiles` sets `noMonetizationPath:
  profile.bearingAgeYears > 1` and `inHorizonSaleOutlet: null` for grape
  (`tools/registry/perennial-blocks.ts:589-591`). `get_perennial_status`
  (`:669-689`) sets `paybackBeyondHorizon` and a plain-language warning;
  `#perennialBlockView` (`:1552-1557`) sets `yearsToBearing = 2` at
  establishment and `bearsWithinHorizon = (2 <= 1) = false`.
  `observe-alerts.ts#perennialPaybackAlerts` (`:1112-1143`) emits
  `perennial:<fieldId>:payback` reporting "horizon ends before bearing".
- **No fake harvest.** With no bearing block, no `FRUIT-` lot, no
  `recordBlockYield` real record and no cash sale can be created inside the run.
- **Tool/action.** `harvest_perennial_block` at order 150.5, phase `M/A/E`,
  closed schema with `fieldId`/`field_id`, required alternative, owner-hour 3.
- **Ledger/NAV.** The block still contributes a NAV-bearing structure from day 1;
  this is the capital/NAV play the persona must score (see stage 9).
- **Evidence class of the impossibility:** source-derived arithmetic
  (source-verified), not a runtime-probed dispatcher result.

## Regressions

- Positive (not run, would require a multi-year horizon): a year-2 grape block
  harvests into `FRUIT-<fieldId>-<year>` and sells at book value.
- Negative (not run): a year-0 grape `harvest_perennial_block` returns
  `NOT_BEARING`, mints no lot, posts no ledger entry and leaves yield history
  empty. The bare-code rejection is finding PG-13.
