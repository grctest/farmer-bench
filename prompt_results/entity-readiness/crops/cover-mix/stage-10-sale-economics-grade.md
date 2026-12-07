# Stage 10 — Sale economics by quality grade

**Stage question:** With null base price, does every outlet refuse to pay cash for a cover-mix lot, while the 5,000¢/ac service credit plus N/quality/weed carry is the real economics and posts exactly once?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | — |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Null price → unsellable refusal | `src/farmbench/engine/market-sale-paths.ts:596-605` (`unsellableCropRefusal`) | source-verified | confirmed |
| Service credit posted via `postLedgerEntry` | `crop-operations.ts:1473-1495` (cash debit / other_income credit) | source-verified | confirmed |
| Posted once per field-year | `crop-operations.ts:1461-1467`, `:1496-1501` | source-verified | confirmed |
| Watermark written but not read as guard | `crop-operations.ts:1500`; `observability.ts:1117-1121` (display only) | source-verified | **CM-03** |
| `cover_mix_service` market row exists | `src/farmbench/catalog/data/markets/markets.json:179-182` | source-verified | confirmed |
| But hay lot is sellable | `markets.ts:631` + `feed.json:165` | source-verified | **defect (CM-HAY-H1)** |
| Intercrop termination posts no service credit | `intercropping.ts:432-478` | source-verified | **CM-SEAM-H1** |

## Full trace

Service credit: `terminate_crop` → `applyCoverTermination` → `postLedgerEntry(cash/other_income)` → `finance.cashCents` → NAV. No-sale: `sell_*` → `settledLotPriceCents` → null price → refusal + disposal. Defect: hay lot → `sell_forage` → cash.

## Source-verified specifics

- For a cover-mix **cropStand**, the service credit is real cash and posts once per field-year, with the duplicate guard being the field-history row (`hasHistoryRecordForCropYear`).
- `settledLotPriceCents` correctly refuses a null-price crop lot.

## Gaps

- The service-credit guard ignores `serviceCreditPostedYearIndex` (CM-CREDIT-M2 / CM-03): if the field history is pruned, a repeat termination could re-post.
- The intended interseed termination path never posts the credit (CM-SEAM-H1).
- The hay lot bypasses the no-sale rule (CM-HAY-H1).
- Economic effect on the following crop is not verified (no fixed-seed run).
