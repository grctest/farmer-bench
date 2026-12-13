# Gate 8 - Valued and refused correctly

All outlets must consume the same grade, moisture, mycotoxin and IP truth; no
caller label may upgrade a lot or erase the ceiling.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `sell_product`, `sell_spot`, contract/IP delivery, `donate` |
| Registration/availability predicate | Positive inventory lot |
| Handler | `spotQuoteForLot`, `sellSpotLot`, `identityPreservedSettlementCents`, `lotConsumptionBlock` |
| Engine mutation | Consumes lot quantity/value; posts cash/receivable |
| Scheduler/Night caller | Market system |
| Persisted state | Inventory, ledger, receivables |
| Observation/alert | Quote, grade discounts, IP refusal |
| Recovery action | Dry, clean, re-grade |
| Buyer/disposal gate | `settledLotPriceCents` + `cropQualityRefusal`; IP programme identity through `varietyIsCornEarly`/seed-SKU normalization |
| Ledger/NAV settlement | `postLedgerEntry`; elevator ticket |
| Exact source symbol | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (:474); `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#varietyIsCornEarly` (:573-592); `src/farmbench/engine/markets.ts` (:781) |
| Evidence class | source-verified |

## Assessment

**Pass with a caveat.** Sale consumes persisted moisture/grade and IP identity; `markets.ts` maps the hybrid to the corn market quote, and `specialty-contracts.ts` refuses to treat the early variety as `ip_corn` conforming. The caveat is that the 195 bu/ac ceiling is enforced from the catalog row, while every alias site must keep it - the audit found no alias that substitutes corn's 220 ceiling (see verification).
