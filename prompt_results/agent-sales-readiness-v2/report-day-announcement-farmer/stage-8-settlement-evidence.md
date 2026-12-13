# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Verdict

**Structurally real, not runtime-proven.** The path from report step to settlement exists in source with live callers at every hop; the realized proceeds on a fixed seed are not claimed because no run was executed.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Report step changes quotes | `market-rhythm.ts:217-237` | source-verified | Pass |
| Step survives the next close | Base prices are bumped, so `stepMarketPrices` mean-reverts from the bumped level (`markets.ts:610-640`) | source-verified | Pass |
| Sale settles the quote | `markets.ts#sellSpotLot` / `spotQuoteForLot` | source-verified | Pass |
| Cash/NAV/standing move | Ledger post + `recordSaleReputation` | source-verified | Pass |
| Not cosmetic | No notice-only hop: the price is consumed by the settlement chain | source-verified | Pass |
| Close history accurate for the report day | `recordMarketClose` replaces the evening record with the post-report price (`markets.ts:79-96`; `market-rhythm.ts:234-237`) | source-verified | **Gap - NEW-01** |
| Fixed-seed realized numbers | Requires a dispatcher run | not re-probed | Not verified |

## Trace

The announcement is applied once per report-year to the market object, and both the quoted and unshocked base prices carry it, so the effect persists into later closes with decay rather than being erased. Any later sale settles at the engine quote through the normal ledger path, and NAV sees the same prices. The one evidence-integrity defect is that the report step rewrites the day's recorded close in `closeHistory`, which is the series forecast calibration reads - so the stored close for a report day is the post-report price, not the close the market printed. That does not break settlement, but it does mean the historical record is not a faithful log of the close.

## Findings

- **NEW-01 (Low)** - report step overwrites the report day's recorded evening close. See [findings-and-fixes.md](./findings-and-fixes.md#new-01).
