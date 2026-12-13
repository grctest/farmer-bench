# Stage 10 — Sale economics by quality grade

**Stage question:** With a null base price and unsellable-by-design identity, can any path create a sale from a cover-mix lot, and does the 5,000¢/ac service credit post once through the ledger?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Service credit 5,000¢/ac × acres posts to cash/other_income | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` → `postLedgerEntry` with `SOIL_SERVICE_CREDIT_MEMO` | source-verified | confirmed |
| Memo constant | `src/farmbench/engine/ledger.ts#SOIL_SERVICE_CREDIT_MEMO` | source-verified | confirmed |
| One posting per field-year | `hasHistoryRecordForCropYear(field.fieldHistory, 'cover_mix', completedClock.yearIndex)` guard | source-verified | confirmed |
| Scoring counts the credit from the ledger, deduped by memo | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` (~1187-1207), used at ~1378 | source-verified | confirmed |
| Credit reaches NAV as cash | ledger cash balance is the cash asset in `computeNav` | source-verified | confirmed |
| No `sell_spot` outlet prices a cover lot | `src/farmbench/engine/markets.ts#spotQuoteForLot` requires a market price; `cover_mix` has no base price and `bushelOnlyLotBlock` refuses ornamental/non-bushel lots | source-verified | confirmed |
| `settledLotPriceCents` cannot price a null-price crop | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified | confirmed |
| `buildSettlementTicket` is never reached for cover | no cover lot can be minted through `harvestToInventory` | source-verified | confirmed |
| Contract fallback never applies | `CONTRACT_FALLBACK_FACTOR` is only for `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts`), which excludes cover_mix | source-verified | confirmed |
| **The hay outlet pays cash** | `forage.ts#baleForage` + `markets.ts` `sell_forage` | source-verified | **defect (CM-01, Critical)** |
| Service credit is not reduced by poor biomass | `applyCoverTermination` posts the full acre credit independent of `biomassFraction` | source-verified | **defect (CM-03, High)** |
| Zoned termination never posts it | `crop-zone-commit.ts` `terminate_cover` case | source-verified | **defect (CM-04, High)** |

## Trace

Terminate (whole field, unzoned) → `applyCoverTermination` → `withFieldHistoryOncePerCropYear` writes the history row → service credit posts once → `soilServiceCreditCents` reads it for scoring → cash rises. There is no grade, no price and no buyer for a cover lot, which is correct.

## Gaps

- The no-sale design is correct on the grain lot path, but the forage/hay outlet breaks it (CM-01).
- The service credit is biomass-independent (CM-03) and absent on the zoned path (CM-04).
- No runtime probe.
