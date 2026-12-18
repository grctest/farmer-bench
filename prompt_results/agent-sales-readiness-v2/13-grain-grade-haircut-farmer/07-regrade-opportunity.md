# Stage 7 — Regrade opportunity

**Question:** can the agent improve grade before sale, and does that improvement change
the realized price?

## What the design docs say

- `lat.md/crops.md#Yield and harvest#Harvest grading and settlement` (lines 78–82) and
  `#Crop quality and rotation memory` (lines 104–110): harvest grades the lot; stored
  quality ages nightly (`advanceStoredCropQuality`).
- `lat.md/enterprise-economics.md#Chains and sale paths` (lines 39–41): the payable price
  is the lower of booked value and the engine quote.

## What the code shows

- **Drying is a real regrade lever.** `manage_storage action: dry_batch`
  (`src/farmbench/tools/registry/storage.ts#storageToolEntries`, tool at line 2348, phase
  `M/A/E`) routes to `dryBatch` (line 1151). It refuses non-bushel lots (`NON_GRAIN_LOT`),
  a broken dryer (`DRYER_BROKEN`), a lot already at target (`ALREADY_DRY`), no fuel
  (`NO_DRYER_FUEL`), insufficient funds (`INSUFFICIENT_FUNDS`) and applies heat damage
  above threshold (`heat_damaged`, lines 1344–1359). On success the lot is dried by
  `engine/drying.ts#dryGrainLot` and regraded by `engine/crop-quality.ts#grainGradeAfterDrying`
  (storage.ts lines 1320–1326): only `high moisture` is upgraded, to `US No. 1` when
  inside the safe band, otherwise `US No. 2`/`US No. 3` by moisture. `valueCents` is
  re-priced at the pre-dry unit price (lines 1314–1319).
- **The improved grade reaches the quote.** `sell_spot`/`settle_elevator` re-read the
  persisted grade through `settlementGradeCapForLot`/`effectiveGradeForLot` →
  `settledLotPriceCents` → `qualityAdjustedPriceCents` (stage 3).
- **The other direction is live too.** Night storage aging
  (`engine/market-system.ts` line 248 → `advanceStoredCropQuality` →
  `grainGradeAfterStorageDays`) downgrades US No. 1 at 60/120/240 effective days, so
  holding a lot can erase the improvement.
- **Post-harvest grading** (`engine/postharvest.ts#processHarvestLot`, line 500) mints a
  graded lot for produce/flower lines; it is not the grain path.

## The catch: book value caps the payable price

`settledLotPriceCents` pays `min(bookValuePerUnit, gradeAdjustedMarketPrice)` unless the
state factor is above 1 (`market-sale-paths.ts` lines 694–708). Harvest book value per
unit is `base × settledValueFactor − dockage`, where `settledValueFactor` is a product of
mostly-≤1 factors (`crop-completion-harvest.ts` lines 1367–1379, 1465–1469).

Helper probe (real modules, no test runner): 1,000 bu, book value 480 c/bu, market
500 c/bu:

| grade | rate | grade-adjusted quote | payable (min) |
|---|---|---|---|
| US No. 1 | 0 | 500 | **480** |
| US No. 2 | 0.02 | 490 | **480** |
| sample | 0.15 | 425 | **425** |

So a regrade/downgrade between US No. 1 and US No. 2 changes the grade and the
`gradeAdjustedMarketPriceCents` but **not the cash**, because the book-value cap binds.
The same cap means `lat.md/crops.md` line 213's claim that "a grade downgrade always cuts
payable cash" is only true once the grade-adjusted quote falls below book value. Zoned
harvest is worse: `src/farmbench/engine/crop-zones.ts` lines 1384–1390 mint
`valueCentsPerUnit` already multiplied by `(1 − dockRate)`, so a zoned lot's book value
carries the harvest grade haircut too and a later regrade up cannot pay at all.

## What works

- A priced, state-gated regrade action exists (`dry_batch`) with honest refusals and
  enabling tools.
- The upgraded grade is the one settlement reads; no second grade source.
- Storage aging gives a real timing trade-off.

## What is broken or missing for an AI agent

- **F4 (Medium): grade improvements can be silently worthless.** When
  `bookValuePerUnit ≤ gradeAdjustedMarketPrice`, `settledLotPriceCents` pays book value, so
  drying a `high moisture` lot to `US No. 1` may raise the displayed grade and the
  grade-adjusted quote while realized cash stays flat. The agent cannot see the cap
  breakdown in the `sell_spot` result (only in `get_spot_quote.source: 'lot-value'` and
  the pre-sale observation's `spotQuoteCentsPerUnit`).
- **Only `high moisture` regrades.** `grainGradeAfterDrying` returns any other grade
  unchanged (line 2817), so a lot aged to US No. 2/US No. 3 cannot be recovered by drying,
  even though drying is the enabling tool the elevator names on a wet-lot rejection.
- **No committed artifact isolates regrade → price.** See stage 8.

## How to fix

- Surface the cap in the sale result and observation: `bookValuePerUnit`,
  `gradeAdjustedMarketPriceCents`, `payableBasis: 'book' | 'grade'`, so the agent knows
  when a regrade cannot pay.
- Consider a cleaning/conditioning action that can restore US No. 2 → US No. 1 (with a
  cost), or document that drying only repairs `high moisture`.
- Add a fixed-seed scenario that harvests a wet lot, dries it, and asserts the settled
  cents rise at `sell_spot` (and one that asserts no rise when book binds).

## Evidence

Source-verified: `tools/registry/storage.ts#dryBatch`, `#storageToolEntries`,
`engine/drying.ts#dryGrainLot`, `engine/crop-quality.ts#grainGradeAfterDrying`,
`#advanceStoredCropQuality`, `#grainGradeAfterStorageDays`,
`engine/market-system.ts` (storage aging), `engine/market-sale-paths.ts#settledLotPriceCents`,
`engine/crop-completion-harvest.ts#applyHarvestCompletion`.
Helper-probe: `bun -e` on real modules (book-cap table above).
Docs: `lat.md/crops.md`, `lat.md/enterprise-economics.md`.
