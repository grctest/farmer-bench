# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Cash on sale | `markets.ts#sellSpotLot` posts ledger entries; spot quote is the payable price | source-verified |
| Valuation on lots | `advanceStoredCropQuality` shrinks `valueCents` and `quantity` (1576-1577) | source-verified |
| NAV | `market-sale-paths.ts#settledLotPriceCents` values inventory at the engine quote | source-verified |
| Notices | `market-system.ts:586-595` silo-heating notice carries `enablingTool: manage_storage` | source-verified |
| Full-year cash delta | none | no authorized run | not re-probed |

## Trace

The mechanic is not cosmetic: the nightly pass mutates lot quantity, value and grade, and the
sale settles at the quote built from that grade. Losses are also surfaced as notices with an
enabling tool. What cannot be shown without a run is the exact end-of-year cash/NAV delta and
whether a busy storage season stays inside the daily-totals invariant (the writer filters
zero-quantity lots at line 1591, which is the designed guard).

## Verdict: Partial

Value transmission is source-verified; the 365-day magnitude is not re-probed.
