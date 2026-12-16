# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | crop sale, donation, collateral, insurance |
| Engine | `market-sale-paths.ts#settledLotPriceCents`; `water-rights.ts#droughtOutletLotBlock` (clamps grade by persisted drought severity) and `#resolveDroughtOutlets` across seven outlets; caller moisture/grade/right inputs resolved by `#resolveWaterCallerInput` and refused when asserted. |
| Buyer refusal | drought-damaged lot docked at every outlet. |
| Caller labels | refused/echoed. |
| Ledger/NAV | one settlement. |
| Exact source symbol | `water-rights.ts#droughtOutletLotBlock` |
| Evidence class | source-verified |

**Verdict: PASS.** No weaker outlet launders drought damage.
