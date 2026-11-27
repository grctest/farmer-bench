# Stage 5: Failed lot

**Auditor question.** Check FAILED_LOT_DISCOUNT_CENTS_PER_BU; does a failed gate actually discount or reject the lot?

## Design claim

A failed gate must not earn the premium and should be discounted or rejected.

## Source-verified evidence

`engine/specialty-contracts.ts#FAILED_LOT_DISCOUNT_CENTS_PER_BU=40` (`:295`) is the default of `failedLotPriceCents` (`:299-310`), consumed by `identityPreservedSettlementCents` (`:341`). `tools/registry/markets-specialty.ts:1181-1258` returns `INVALID_SALE` with `identityGates` and `identityFailures` when gates fail, except for an explicit `diversion:'feed'` canola route that pays `failedLotPriceCents` (`:1215`). `engine/market-system.ts#lotSaleBlock:1167-1175` also returns `IDENTITY_GATES_FAILED`.

## Runtime / artifact evidence

Pure-helper probe: failed-lot price 500c−40c = 460c/bu, 100 bu → 46,000c.

## Verdict

**WORKS — failed lots fail closed; a priced feed diversion exists as the documented exception.**

