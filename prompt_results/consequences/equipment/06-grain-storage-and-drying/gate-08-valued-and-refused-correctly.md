# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | every grain outlet |
| Engine | `elevator.ts#assertLotSaleable`, `#elevatorMoistureDisposition`, `#settlementGradeAfterStorage`, `#binMixingDockageCents`; `market-sale-paths.ts#settledLotPriceCents`; `saleRefusalFor`. |
| Caller labels | ignored/echoed |
| Buyer refusal | wet/contaminated/pest-held lots refused or downgraded at every outlet |
| Ledger/NAV | one ticket |
| Exact source symbol | `elevator.ts#assertLotSaleable` |
| Evidence class | source-verified |

**Verdict: PASS.**
