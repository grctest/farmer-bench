# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | `sell_spot`, `settle_elevator`, specialty, direct, donation, collateral |
| Engine | `market-sale-paths#settledLotPriceCents`, `drying.ts#effectiveGradeForLot`, `elevator.ts#assertLotSaleable`, `market-sale-paths.ts#saleRefusalFor`, `community.ts#donationOutletDecision` |
| Caller labels | ignored/echoed |
| Buyer refusal | `CROP_QUALITY_REFUSED_CODE`, `UNSOUND_LOT`, sample grade at mycotoxin threshold |
| Ledger/NAV | one ticket net |
| Exact source symbol | `market-sale-paths.ts#settledLotPriceCents` |
| Evidence class | source-verified |

**Verdict: PASS.** Cracked/wet/contaminated lots cannot be relabelled into a premium; the same grade truth prices every outlet.
